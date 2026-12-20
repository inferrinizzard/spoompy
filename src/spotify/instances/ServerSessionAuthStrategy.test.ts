import { emptyAccessToken } from "@spotify/web-api-ts-sdk";
import type { Session } from "next-auth";
import { getSession } from "next-auth/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ServerSessionAuthStrategy } from "./ServerSessionAuthStrategy";

vi.mock("next-auth/react", () => ({
	getSession: vi.fn(),
}));

describe("ServerSessionAuthStrategy", () => {
	beforeEach(() => {
		vi.mocked(getSession).mockReset();
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("returns the SDK's unauthenticated token before hydration", async () => {
		const strategy = new ServerSessionAuthStrategy();

		await expect(strategy.getOrCreateAccessToken()).resolves.toBe(
			emptyAccessToken,
		);
	});

	it("refreshes a near-expiry client token from the server session", async () => {
		const strategy = new ServerSessionAuthStrategy();
		strategy.setSessionToken({
			access_token: "expired-soon",
			token_type: "Bearer",
			expires_in: 30,
			expires: Date.now() + 30_000,
		});
		vi.mocked(getSession).mockResolvedValue({
			expires: new Date(Date.now() + 60_000).toISOString(),
			spotifyAccessToken: {
				access_token: "refreshed",
				token_type: "Bearer",
				expires_in: 3600,
				expires: Date.now() + 3_600_000,
			},
		} as Session);

		const token = await strategy.getOrCreateAccessToken();

		expect(getSession).toHaveBeenCalledOnce();
		expect(token.access_token).toBe("refreshed");
		expect(token.refresh_token).toBe("");
	});

	it("surfaces server-side refresh failures", async () => {
		const strategy = new ServerSessionAuthStrategy();
		strategy.setSessionToken({
			access_token: "expired-soon",
			token_type: "Bearer",
			expires_in: 30,
			expires: Date.now() + 30_000,
		});
		vi.mocked(getSession).mockResolvedValue({
			expires: new Date(Date.now() + 60_000).toISOString(),
			error: "RefreshAccessTokenError",
		} as Session);

		await expect(strategy.getOrCreateAccessToken()).rejects.toThrow(
			"Spotify session refresh failed: RefreshAccessTokenError",
		);
	});
});
