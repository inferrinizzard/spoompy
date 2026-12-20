import { handleRateLimitedError, type RateLimitedError } from "./handlers";

describe("Spotify rate-limit handling", () => {
	it("uses Retry-After seconds when provided", async () => {
		const response = new Response(null, {
			status: 429,
			headers: { "Retry-After": "17" },
		});

		await expect(handleRateLimitedError(response)).rejects.toEqual(
			expect.objectContaining<Partial<RateLimitedError>>({
				retryAfter: 17,
			}),
		);
	});

	it("uses a short delay when Retry-After is missing or invalid", async () => {
		for (const header of [null, "not-a-time"]) {
			const response = new Response(null, {
				status: 429,
				headers: header ? { "Retry-After": header } : {},
			});

			await expect(handleRateLimitedError(response)).rejects.toEqual(
				expect.objectContaining<Partial<RateLimitedError>>({
					retryAfter: 1,
				}),
			);
		}
	});
});
