import {
	clearLibraryCache,
	createLibraryCache,
	getQueuedPlaylistRefs,
	matchesCachedPlaylistSnapshot,
	readLibraryCache,
	writeLibraryCache,
} from "./libraryCache";

const cacheEntries = vi.hoisted(() => new Map<string, unknown>());

vi.mock("./entityCache", () => ({
	EntityCache: class {
		public readonly getEntity = async <Value>(
			key: string,
		): Promise<Value | null> =>
			(cacheEntries.get(key) as Value | undefined) ?? null;

		public readonly setEntity = async (
			key: string,
			value: unknown,
		): Promise<void> => {
			cacheEntries.set(key, value);
		};

		public readonly remove = async (key: string): Promise<void> => {
			cacheEntries.delete(key);
		};

		public readonly clear = async (): Promise<void> => {
			cacheEntries.clear();
		};
	},
}));

describe("Spotify library cache queue", () => {
	beforeEach(async () => {
		await clearLibraryCache();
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

	it("persists pending queue entries and retry deadlines", async () => {
		const cache = createLibraryCache();
		cache.queue = [{ id: "queued", snapshotId: "hash-a" }];
		cache.retryAt = 123456;

		await writeLibraryCache("user-a", cache);

		await expect(readLibraryCache("user-a")).resolves.toEqual(cache);
	});

	it("matches a cached hash only for the same playlist snapshot", () => {
		const playlist = { id: "playlist-id", snapshotId: "snapshot-hash" };

		expect(matchesCachedPlaylistSnapshot(playlist, "snapshot-hash")).toBe(true);
		expect(matchesCachedPlaylistSnapshot(playlist, "older-hash")).toBe(false);
	});
});
