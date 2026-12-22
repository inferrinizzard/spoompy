import {
	ConsoleLoggingErrorHandler,
	type Playlist,
	type SdkOptions,
	SpotifyApi,
	type User,
} from "@spotify/web-api-ts-sdk";
import type { SpotifySessionToken } from "next-auth";
import type {
	PlaylistRef,
	PlaylistTracksRef,
	SpotifyPlaylist,
	SpotifyTrack,
} from "@/types/api";
import type { CacheResult } from "@/types/util";
import { trimPlaylist, trimTrack } from "@/utils/normalizr/trim";
import { EntityCache } from "../utils/entityCache";
import {
	buildPlaylistFields,
	buildTrackItemFields,
} from "../utils/fieldBuilder";
import { matchesCachedPlaylistSnapshot } from "../utils/libraryCache";
import { type RequestBatch, RequestQueue } from "../utils/requestQueue";
import { ServerSessionAuthStrategy } from "./ServerSessionAuthStrategy";

let clientSpotify: ClientSpotifyInstance | null;

export class ClientSpotifyInstance {
	private readonly sdkConfig: SdkOptions;

	public sdk: SpotifyApi;

	public cache: EntityCache;

	private readonly queue: RequestQueue;
	private readonly authStrategy: ServerSessionAuthStrategy;

	public constructor(apiConfig: SdkOptions = {}) {
		this.cache = new EntityCache();
		this.queue = new RequestQueue();

		this.sdkConfig = {
			...apiConfig,
			cachingStrategy: this.cache,
		};
		this.authStrategy = new ServerSessionAuthStrategy();
		this.sdk = new SpotifyApi(this.authStrategy, this.sdkConfig);
	}

	public setAccessToken = (token: SpotifySessionToken): void => {
		this.authStrategy.setSessionToken(token);
	};

	public getUserDetails = async (): Promise<User> => {
		return await this.sdk.currentUser.profile();
	};

	public getUserPlaylists = async (userId: string): Promise<PlaylistRef[]> => {
		const firstSlice = await this.sdk.playlists
			.getUsersPlaylists(userId, 50)
			.then((playlistPage) => ({
				...playlistPage,
				items: playlistPage.items.filter(
					(playlist) => playlist.owner.id === userId,
				), // filter only for playlists that belong to userId
			}));

		const numPlaylists = firstSlice.total;

		let playlists = firstSlice.items.map((playlist) => ({
			id: playlist.id,
			snapshotId: playlist.snapshot_id,
		}));
		for (let i = 50; i < numPlaylists; i += 50) {
			const playlistSlice = await this.sdk.playlists
				.getUsersPlaylists(userId, 50, i)
				.then((playlistPage) =>
					playlistPage.items
						.filter((playlist) => playlist.owner.id === userId) // filter only for playlists that belong to userId
						.map((playlist) => ({
							id: playlist.id,
							snapshotId: playlist.snapshot_id,
						})),
				);

			playlists = playlists.concat(playlistSlice);
		}

		return playlists;
	};

	public getPlaylist = async (playlist: PlaylistRef): Promise<Playlist> => {
		const cacheResult = await this._getPlaylist(playlist);

		if (cacheResult.cache) {
			return cacheResult.data;
		}

		return await cacheResult.promise;
	};

	private readonly _getPlaylist = async (
		playlist: PlaylistRef,
	): Promise<CacheResult<Playlist>> => {
		try {
			const cacheSnapshot = await this.cache.getEntity<string>(playlist.id);

			// remove old cached playlistObj @ old snapshot if current playlist is no longer this snapshot
			if (cacheSnapshot && cacheSnapshot !== playlist.snapshotId) {
				await this.cache.remove(cacheSnapshot);
			}

			const cachePlaylist = await this.cache.getEntity<Playlist>(
				playlist.snapshotId,
			);
			if (cachePlaylist) {
				return { cache: true, data: cachePlaylist };
			}
		} catch {
			console.log(
				"Error in retrieving cache for:",
				playlist.id,
				"@",
				playlist.snapshotId,
			);
		}

		const promise = this.sdk.playlists
			.getPlaylist(playlist.id, undefined, buildPlaylistFields(true))
			.then(async (playlistObject) => {
				if (!playlistObject) {
					throw new Error(
						`Spotify returned no data for playlist ${playlist.id}. Check the access token and playlist availability.`,
					);
				}

				await this.cache.setEntity(playlist.id, playlist.snapshotId); // latest version of playlist @ playlist.id is this snapshot
				await this.cache.setEntity(playlistObject.snapshot_id, playlistObject);
				return playlistObject;
			});

		return { cache: false, promise };
	};

	public getAllPlaylists = async (
		playlists: PlaylistRef[],
	): Promise<RequestBatch<SpotifyPlaylist>> => {
		const thunkIds: string[] = [];
		const cachedPlaylists: SpotifyPlaylist[] = [];

		for (const playlist of playlists) {
			const playlistCacheResult = await this._getPlaylist(playlist);

			if (playlistCacheResult.cache) {
				cachedPlaylists.push(trimPlaylist(playlistCacheResult.data));
				continue;
			}

			const getPlaylistThunk = async (): Promise<SpotifyPlaylist> =>
				await playlistCacheResult.promise.then(trimPlaylist);
			const getPlaylistId = this.queue.add(getPlaylistThunk);
			thunkIds.push(getPlaylistId);
		}

		console.info(
			`[SDK] Found ${cachedPlaylists.length} of ${playlists.length} playlists in cache`,
		);

		const getFirstAsyncBatch = async () =>
			await this.queue.runBatch<SpotifyPlaylist>(thunkIds);
		return { data: cachedPlaylists, next: getFirstAsyncBatch };
	};

	public getPlaylistTracks = async (
		playlistTrackRequests: Array<{ id: string; offset: number }>,
	): Promise<RequestBatch<PlaylistTracksRef>> => {
		const thunkIds = [];

		for (const trackRequest of playlistTrackRequests) {
			const getPlaylistTracksThunk = async (): Promise<PlaylistTracksRef> =>
				await this.sdk.playlists
					.getPlaylistItems(
						trackRequest.id,
						undefined,
						`items(${buildTrackItemFields()})`,
						50,
						trackRequest.offset,
					)
					.then((res) => ({
						playlistId: /playlists[/](.+)[/]/.exec(res.href)?.[1] ?? "", // TODO: semi-brittle
						tracks: res.items.map(trimTrack),
					}));

			const getPlaylistTracksId = this.queue.add(getPlaylistTracksThunk);
			thunkIds.push(getPlaylistTracksId);
		}

		return await this.queue.runBatch<PlaylistTracksRef>(thunkIds);
	};

	public getPlaylistWithTracks = async (
		playlist: PlaylistRef,
		cachedSnapshotId?: string,
	): Promise<SpotifyPlaylist | null> => {
		if (matchesCachedPlaylistSnapshot(playlist, cachedSnapshotId)) {
			return null;
		}

		const playlistObject = await this.getPlaylist(playlist);

		if (playlistObject.tracks.total <= 100) {
			return trimPlaylist(playlistObject);
		}

		const numTracks = playlistObject.tracks.total;
		let tracks: SpotifyTrack[] = playlistObject.tracks.items.map(trimTrack);

		for (let i = 100; i < numTracks; i += 50) {
			const playlistSlice = await this.sdk.playlists.getPlaylistItems(
				playlist.id,
				undefined,
				`items(${buildTrackItemFields()})`,
				50,
				i,
			);

			tracks = tracks.concat(playlistSlice.items.map(trimTrack));
		}

		return trimPlaylist(playlistObject, tracks);
	};
}

const spotifySdkConfig: SdkOptions = {
	errorHandler: new ConsoleLoggingErrorHandler(),
};

export const getClientSpotify = (): ClientSpotifyInstance => {
	if (!clientSpotify) {
		if (process.env.NODE_ENV === "production") {
			clientSpotify = new ClientSpotifyInstance(spotifySdkConfig);
		} else {
			if (!global.clientSpotify) {
				global.clientSpotify = new ClientSpotifyInstance(spotifySdkConfig);
			}

			clientSpotify = global.clientSpotify;
		}
	}

	return clientSpotify as ClientSpotifyInstance;
};

export const clientSpotifyLogout = (): void => {
	clientSpotify?.sdk.logOut();
	clientSpotify = null;
	if (process.env.NODE_ENV !== "production") {
		global.clientSpotify = null as unknown as ClientSpotifyInstance;
	}
};
