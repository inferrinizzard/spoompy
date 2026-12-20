import type { JWT } from "next-auth/jwt";

import { SPOTIFY_CLIENT_ID } from "@/spotify/constants";

interface SpotifyRefreshResponse {
	access_token: string;
	token_type: string;
	expires_in: number;
	refresh_token?: string;
}

export async function refreshAccessToken(token: JWT): Promise<JWT> {
	try {
		if (!token.refresh_token) {
			throw new Error("No Spotify refresh token is available");
		}

		const body = new URLSearchParams({
			client_id: SPOTIFY_CLIENT_ID,
			grant_type: "refresh_token",
			refresh_token: token.refresh_token,
		});
		const response = await fetch("https://accounts.spotify.com/api/token", {
			headers: {
				"Content-Type": "application/x-www-form-urlencoded",
			},
			body,
			method: "POST",
		});

		const refreshedToken = (await response.json()) as SpotifyRefreshResponse;

		if (!response.ok) {
			throw new Error(
				`Spotify token refresh failed (${response.status}): ${JSON.stringify(refreshedToken)}`,
			);
		}

		return {
			...token,
			access_token: refreshedToken.access_token,
			token_type: refreshedToken.token_type,
			expires_at: Date.now() + refreshedToken.expires_in * 1000,
			refresh_token: refreshedToken.refresh_token ?? token.refresh_token,
			error: undefined,
		};
	} catch (error) {
		console.error("Spotify access-token refresh failed:", error);
		return {
			...token,
			error: "RefreshAccessTokenError",
		};
	}
}
