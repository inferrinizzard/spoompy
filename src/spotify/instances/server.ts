import {
	type AccessToken,
	ConsoleLoggingErrorHandler,
	type SdkOptions,
	SpotifyApi,
	type User,
} from "@spotify/web-api-ts-sdk";

import { getServerSession } from "@/lib/auth/getServerSession";
import type { PlaylistRef } from "@/types/api";

import { SPOTIFY_CLIENT_ID } from "../constants";
import { handleRateLimitedError } from "../handlers";
import type { SpotifySessionToken } from "next-auth";

export class ServerSpotifyInstance {
	public sdk: SpotifyApi;

	public constructor(token: SpotifySessionToken, apiConfig: SdkOptions = {}) {
		const sdkConfig: SdkOptions = {
			...apiConfig,
			responseValidator: { validateResponse: handleRateLimitedError },
		};
		const accessToken: AccessToken = { ...token, refresh_token: "" };
		this.sdk = SpotifyApi.withAccessToken(
			SPOTIFY_CLIENT_ID,
			accessToken,
			sdkConfig,
		);
	}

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
}

const spotifySdkConfig: SdkOptions = {
	errorHandler: new ConsoleLoggingErrorHandler(),
};

export const getServerSpotify = async (): Promise<ServerSpotifyInstance> => {
	const session = await getServerSession();
	if (session?.error) {
		throw new Error(`Spotify session refresh failed: ${session.error}`);
	}
	if (!session?.spotifyAccessToken) {
		throw new Error(
			"No Spotify access token is available in the server session",
		);
	}
	if (session.spotifyAccessToken.expires <= Date.now()) {
		throw new Error(
			"The server session contains an expired Spotify access token",
		);
	}

	return new ServerSpotifyInstance(
		session.spotifyAccessToken,
		spotifySdkConfig,
	);
};
