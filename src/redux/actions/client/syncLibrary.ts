"use client";

import { getClientSpotify } from "@/spotify";
import { RateLimitedError } from "@/spotify/handlers";
import {
	getQueuedPlaylistRefs,
	readLibraryCache,
	writeLibraryCache,
} from "@/spotify/utils/libraryCache";
import type { PlaylistRef } from "@/types/api";
import { mergeEntities } from "@/utils/mergeEntities";
import { normalizePlaylists } from "@/utils/normalizr/normalize";
import { updateEntities } from "../../slices/playlistSlice";
import store from "../../store";

const syncs = new Map<string, Promise<void>>();

const delayUntil = async (timestamp: number): Promise<void> => {
	const delay = timestamp - Date.now();
	if (delay > 0) {
		await new Promise<void>((resolve) => setTimeout(resolve, delay));
	}
};

const syncLibrary = async (
	userId: string,
	playlists: PlaylistRef[],
): Promise<void> => {
	const cache = readLibraryCache(userId);
	store.dispatch(updateEntities(structuredClone(cache.entities)));

	cache.queue = getQueuedPlaylistRefs(playlists, cache.queue, cache.hashes);
	if (cache.queue.length === 0) {
		cache.retryAt = null;
		writeLibraryCache(userId, cache);
		return;
	}

	writeLibraryCache(userId, cache);
	const pendingPlaylistCount = cache.queue.length;
	let completedPlaylistCount = 0;

	while (cache.queue.length > 0) {
		if (cache.retryAt !== null) {
			await delayUntil(cache.retryAt);
			cache.retryAt = null;
			writeLibraryCache(userId, cache);
		}

		const playlistRef = cache.queue[0];
		console.info(
			`[Spotify] Processing playlist ${playlistRef.id} (${completedPlaylistCount + 1}/${pendingPlaylistCount})`,
		);
		try {
			const playlist = await getClientSpotify().getPlaylistWithTracks(
				playlistRef,
				cache.hashes[playlistRef.id],
			);
			if (!playlist) {
				cache.queue.shift();
				completedPlaylistCount++;
				writeLibraryCache(userId, cache);
				console.info(`[Spotify] Skipping cached playlist ${playlistRef.id}`);
				continue;
			}

			const normalized = normalizePlaylists([playlist]);

			cache.entities = mergeEntities(
				cache.entities,
				structuredClone(normalized.entities),
			);
			store.dispatch(updateEntities(normalized.entities));
			cache.hashes[playlist.id] = playlist.snapshotId;
			cache.queue.shift();
			completedPlaylistCount++;
			writeLibraryCache(userId, cache);
			console.info(`[Spotify] Finished playlist ${playlist.id}`);
		} catch (error) {
			if (!(error instanceof RateLimitedError)) {
				throw error;
			}

			cache.retryAt = Date.now() + error.retryAfter * 1000;
			writeLibraryCache(userId, cache);
			console.info(
				`[Spotify] Rate limited; resuming playlist sync at ${new Date(cache.retryAt).toISOString()}`,
			);
		}
	}
};

export const syncSpotifyLibrary = (
	userId: string,
	playlists: PlaylistRef[],
): Promise<void> => {
	const existingSync = syncs.get(userId);
	if (existingSync) {
		return existingSync;
	}

	const sync = syncLibrary(userId, playlists).finally(() => {
		syncs.delete(userId);
	});
	syncs.set(userId, sync);
	return sync;
};
