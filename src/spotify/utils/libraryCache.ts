import type { PlaylistRef } from "@/types/api";
import type { PlaylistEntities } from "@/types/schema";
import { EntityCache } from "./entityCache";

export interface LibraryCache {
	entities: PlaylistEntities;
	hashes: Record<string, string>;
	queue: PlaylistRef[];
	retryAt: number | null;
}

const CACHE_VERSION = 1;
const cache = new EntityCache();

const getCacheKey = (userId: string): string =>
	`spoompy:spotify-library:${userId}`;

const createEmptyEntities = (): PlaylistEntities => ({
	albums: {},
	artists: {},
	playlists: {},
	tracks: {},
});

export const createLibraryCache = (): LibraryCache => ({
	entities: createEmptyEntities(),
	hashes: {},
	queue: [],
	retryAt: null,
});

export const matchesCachedPlaylistSnapshot = (
	playlist: PlaylistRef,
	cachedSnapshotId: string | undefined,
): boolean => cachedSnapshotId === playlist.snapshotId;

const isLibraryCache = (
	value: unknown,
): value is LibraryCache & {
	version: number;
} => {
	if (!value || typeof value !== "object") {
		return false;
	}

	const candidate = value as Partial<LibraryCache> & { version?: unknown };
	return (
		candidate.version === CACHE_VERSION &&
		!!candidate.entities &&
		typeof candidate.entities === "object" &&
		!!candidate.hashes &&
		typeof candidate.hashes === "object" &&
		Array.isArray(candidate.queue) &&
		(candidate.retryAt === null || typeof candidate.retryAt === "number")
	);
};

export const readLibraryCache = async (
	userId: string,
): Promise<LibraryCache> => {
	try {
		const cached = await cache.getEntity<unknown>(getCacheKey(userId));
		if (!cached) {
			return createLibraryCache();
		}

		if (isLibraryCache(cached)) {
			const { version: _version, ...libraryCache } = cached;
			return libraryCache;
		}

		console.error(`Ignoring invalid Spotify library cache for user ${userId}`);
	} catch (error) {
		console.error(
			`Failed to read Spotify library cache for user ${userId}`,
			error,
		);
	}

	return createLibraryCache();
};

export const writeLibraryCache = async (
	userId: string,
	libraryCache: LibraryCache,
): Promise<void> => {
	await cache.setEntity(getCacheKey(userId), {
		...libraryCache,
		version: CACHE_VERSION,
	});
};

export const clearLibraryCache = async (): Promise<void> => {
	await cache.clear();
};

export const getQueuedPlaylistRefs = (
	playlists: PlaylistRef[],
	queued: PlaylistRef[],
	hashes: Record<string, string>,
): PlaylistRef[] => {
	const currentPlaylists = new Map(
		playlists.map((playlist) => [playlist.id, playlist]),
	);
	const pending = new Map<string, PlaylistRef>();

	for (const playlist of queued) {
		const current = currentPlaylists.get(playlist.id);
		if (current) {
			pending.set(current.id, current);
		}
	}

	for (const playlist of playlists) {
		pending.set(playlist.id, playlist);
	}

	return [...pending.values()].filter(
		(playlist) => hashes[playlist.id] !== playlist.snapshotId,
	);
};
