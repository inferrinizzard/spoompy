import {
	createLibraryCache,
	getQueuedPlaylistRefs,
	matchesCachedPlaylistSnapshot,
	readLibraryCache,
	writeLibraryCache,
} from "./libraryCache";

describe("Spotify library cache queue", () => {
	beforeEach(() => {
		localStorage.clear();
	});

	it("resumes queued playlists using current snapshots and adds new playlists", () => {
		const playlists = [
			{ id: "queued", snapshotId: "new-hash" },
			{ id: "new", snapshotId: "hash-c" },
			{ id: "cached", snapshotId: "cached-hash" },
		];

		expect(
			getQueuedPlaylistRefs(
				playlists,
				[
					{ id: "queued", snapshotId: "old-hash" },
					{ id: "removed", snapshotId: "hash-x" },
				],
				{ cached: "cached-hash" },
			),
		).toEqual([
			{ id: "queued", snapshotId: "new-hash" },
			{ id: "new", snapshotId: "hash-c" },
		]);
	});

	it("persists pending queue entries and retry deadlines", () => {
		const cache = createLibraryCache();
		cache.queue = [{ id: "queued", snapshotId: "hash-a" }];
		cache.retryAt = 123456;

		writeLibraryCache("user-a", cache);

		expect(readLibraryCache("user-a")).toEqual(cache);
	});

	it("matches a cached hash only for the same playlist snapshot", () => {
		const playlist = { id: "playlist-id", snapshotId: "snapshot-hash" };

		expect(matchesCachedPlaylistSnapshot(playlist, "snapshot-hash")).toBe(true);
		expect(matchesCachedPlaylistSnapshot(playlist, "older-hash")).toBe(false);
	});
});
