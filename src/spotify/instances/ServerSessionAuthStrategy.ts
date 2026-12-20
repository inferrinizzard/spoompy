import {
	type AccessToken,
	emptyAccessToken,
	type IAuthStrategy,
	type SdkConfiguration,
} from "@spotify/web-api-ts-sdk";
import { getSession } from "next-auth/react";
import type { SpotifySessionToken } from "next-auth";
import { SPOTIFY_TOKEN_REFRESH_BUFFER_MS } from "../constants";

export class ServerSessionAuthStrategy implements IAuthStrategy {
	private accessToken: AccessToken = emptyAccessToken;

	setConfiguration(_configuration: SdkConfiguration): void {}

	setSessionToken(token: SpotifySessionToken): void {
		this.accessToken = {
			...token,
			refresh_token: "",
		};
	}

	async getOrCreateAccessToken(): Promise<AccessToken> {
		if (this.accessToken === emptyAccessToken) {
			return emptyAccessToken;
		}

		if (
			this.accessToken.expires &&
			this.accessToken.expires <= Date.now() + SPOTIFY_TOKEN_REFRESH_BUFFER_MS
		) {
			const session = await getSession();
			if (session?.error) {
				throw new Error(`Spotify session refresh failed: ${session.error}`);
			}
			if (!session?.spotifyAccessToken) {
				throw new Error("No Spotify access token is available in the session");
			}

			this.setSessionToken(session.spotifyAccessToken);
			if (this.accessToken.expires && this.accessToken.expires <= Date.now()) {
				throw new Error("Spotify session returned an expired access token");
			}
		}

		return this.accessToken;
	}

	async getAccessToken(): Promise<AccessToken | null> {
		return this.accessToken === emptyAccessToken ? null : this.accessToken;
	}

	removeAccessToken(): void {
		this.accessToken = emptyAccessToken;
	}
}
