import { compress as compressLZ, decompress as decompressLZ } from "lz-string";
import { parse, stringify } from "zipson";

const DATABASE_NAME = "spoompy-cache";
const DATABASE_VERSION = 1;
const STORE_NAME = "cache";

interface Cacheable {
	expires?: number;
	expiresOnAccess?: boolean;
}

type CacheItem<T> = T & Cacheable;

const requestToPromise = <Result>(
	request: IDBRequest<Result>,
): Promise<Result> =>
	new Promise((resolve, reject) => {
		request.addEventListener("success", () => resolve(request.result));
		request.addEventListener("error", () =>
			reject(request.error ?? new Error("IndexedDB request failed")),
		);
	});

const transactionToPromise = (transaction: IDBTransaction): Promise<void> =>
	new Promise((resolve, reject) => {
		transaction.addEventListener("complete", () => resolve());
		transaction.addEventListener("abort", () =>
			reject(transaction.error ?? new Error("IndexedDB transaction aborted")),
		);
		transaction.addEventListener("error", () =>
			reject(transaction.error ?? new Error("IndexedDB transaction failed")),
		);
	});

export class EntityCache {
	private databasePromise: Promise<IDBDatabase> | null = null;
	private pendingWrite = Promise.resolve();

	public readonly get = async <T>(
		key: string,
	): Promise<CacheItem<T> | null> => {
		const item = await this.getRaw<CacheItem<T>>(key);
		if (!item) {
			return null;
		}

		if (
			item.expires !== undefined &&
			(item.expires === -1 || item.expires <= Date.now())
		) {
			await this.remove(key);
			return null;
		}

		if (item.expiresOnAccess) {
			await this.remove(key);
		}

		return item;
	};

	public readonly getEntity = async <Return>(
		id: string,
	): Promise<Return | null> => {
		const value = await this.getRaw<string>(id);
		if (value) {
			return this.decompress(value);
		}

		return null;
	};

	public readonly setEntity = async <Value>(
		id: string,
		value: Value,
	): Promise<void> => {
		await this.setRaw(id, this.compress(value));
	};

	public readonly setCacheItem = <T>(
		cacheKey: string,
		item: CacheItem<T>,
	): void => {
		void this.setRaw(cacheKey, item).catch((error: unknown) => {
			console.error(
				`Failed to write Spotify SDK cache item ${cacheKey}`,
				error,
			);
		});
	};

	public readonly getOrCreate = async <T>(
		cacheKey: string,
		createFunction: () => Promise<CacheItem<T> & object>,
		updateFunction?: (item: T) => Promise<CacheItem<T> & object>,
	): Promise<CacheItem<T>> => {
		const item = await this.get<T>(cacheKey);
		if (item) {
			if (
				updateFunction &&
				item.expires !== undefined &&
				item.expires - Date.now() < 2 * 60 * 1000
			) {
				try {
					const updated = await updateFunction(item);
					this.setCacheItem(cacheKey, updated);
					return updated;
				} catch (error) {
					console.error(
						`Failed to update Spotify SDK cache item ${cacheKey}`,
						error,
					);
				}
			}
			return item;
		}

		const newItem = await createFunction();
		this.setCacheItem(cacheKey, newItem);
		return newItem;
	};

	public readonly remove = async (key: string): Promise<void> => {
		const write = this.pendingWrite.then(() =>
			this.runWrite((store) => store.delete(key)),
		);
		this.pendingWrite = write.catch(() => undefined);
		await write;
	};

	public readonly clear = async (): Promise<void> => {
		const write = this.pendingWrite.then(() =>
			this.runWrite((store) => store.clear()),
		);
		this.pendingWrite = write.catch(() => undefined);
		await write;
	};

	private readonly openDatabase = (): Promise<IDBDatabase> => {
		if (!this.databasePromise) {
			this.databasePromise = new Promise((resolve, reject) => {
				const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
				request.addEventListener("upgradeneeded", () => {
					if (!request.result.objectStoreNames.contains(STORE_NAME)) {
						request.result.createObjectStore(STORE_NAME);
					}
				});
				request.addEventListener("success", () => resolve(request.result));
				request.addEventListener("error", () =>
					reject(request.error ?? new Error("Failed to open IndexedDB")),
				);
			});
		}

		return this.databasePromise;
	};

	private readonly runWrite = async (
		action: (store: IDBObjectStore) => IDBRequest,
	): Promise<void> => {
		const database = await this.openDatabase();
		const transaction = database.transaction(STORE_NAME, "readwrite");
		action(transaction.objectStore(STORE_NAME));
		await transactionToPromise(transaction);
	};

	private readonly getRaw = async <Value>(
		key: string,
	): Promise<Value | null> => {
		await this.pendingWrite;
		const database = await this.openDatabase();
		const transaction = database.transaction(STORE_NAME, "readonly");
		const value = await requestToPromise(
			transaction.objectStore(STORE_NAME).get(key),
		);
		await transactionToPromise(transaction);
		return (value as Value | undefined) ?? null;
	};

	private readonly setRaw = async (
		key: string,
		value: unknown,
	): Promise<void> => {
		const write = this.pendingWrite.then(() =>
			this.runWrite((store) => store.put(value, key)),
		);
		this.pendingWrite = write.catch(() => undefined);
		await write;
	};

	private readonly compress = (obj: unknown): string => {
		return compressLZ(stringify(obj));
	};

	private readonly decompress = <Return>(str: string): Return => {
		return parse(decompressLZ(str));
	};
}
