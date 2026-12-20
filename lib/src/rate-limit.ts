const isRecord = (value: unknown): value is Record<string, unknown> =>
	typeof value === "object" && value !== null;

const getStatusCode = (error: unknown) => {
	if (!isRecord(error)) {
		return undefined;
	}

	const statusCode = error.statusCode ?? error.status;
	return typeof statusCode === "number" ? statusCode : undefined;
};

const getRetryAfterMs = (error: unknown) => {
	if (!isRecord(error) || !isRecord(error.headers)) {
		return undefined;
	}

	const header = Object.entries(error.headers).find(
		([name]) => name.toLowerCase() === "retry-after",
	)?.[1];
	if (typeof header !== "string" && typeof header !== "number") {
		return undefined;
	}

	const value = String(header).trim();
	if (!value) {
		return undefined;
	}

	const seconds = Number(value);
	if (Number.isFinite(seconds) && seconds >= 0) {
		return seconds * 1000;
	}

	const retryAt = Date.parse(value);
	return Number.isNaN(retryAt) ? undefined : Math.max(0, retryAt - Date.now());
};

export interface RetryRequest<T> {
	description: string;
	request: () => Promise<T>;
}

interface QueuedRequest<T> extends RetryRequest<T> {
	index: number;
	retries: number;
}

const maxRetries = 3;

export const requestAllWithRetry = async <T>(
	requests: RetryRequest<T>[],
): Promise<T[]> => {
	let queue: QueuedRequest<T>[] = requests.map((request, index) => ({
		...request,
		index,
		retries: 0,
	}));
	const results = new Map<number, T>();
	const failures: unknown[] = [];

	while (queue.length > 0) {
		const settled = await Promise.allSettled(
			queue.map(({ request }) => request()),
		);
		const retryQueue: QueuedRequest<T>[] = [];
		const delays: Promise<void>[] = [];

		for (const [index, result] of settled.entries()) {
			const queuedRequest = queue[index];
			if (result.status === "fulfilled") {
				results.set(queuedRequest.index, result.value);
				continue;
			}

			if (queuedRequest.retries >= maxRetries) {
				console.error(
					`[SPOTIFY]: ${queuedRequest.description} failed after ${maxRetries} retries; leaving it for later`,
					result.reason,
				);
				failures.push(result.reason);
				continue;
			}

			const retryAfterMs = getRetryAfterMs(result.reason);
			const backoffMs =
				retryAfterMs ?? Math.min(1000 * 2 ** queuedRequest.retries, 30_000);
			const delayMs = backoffMs + Math.floor(Math.random() * 1000);
			console.warn(
				`[SPOTIFY]: ${queuedRequest.description} failed; retry ${queuedRequest.retries + 1}/${maxRetries} in ${delayMs}ms`,
				result.reason,
			);
			retryQueue.push({ ...queuedRequest, retries: queuedRequest.retries + 1 });
			delays.push(new Promise((resolve) => setTimeout(resolve, delayMs)));
		}

		await Promise.all(delays);
		queue = retryQueue;
	}

	if (failures.length > 0) {
		throw new AggregateError(
			failures,
			`${failures.length} Spotify request(s) failed after retries`,
		);
	}

	return requests.map((_, index) => results.get(index)!);
};
