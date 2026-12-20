import type { AccessToken } from "@spotify/web-api-ts-sdk";

declare module "next-auth" {
	type SpotifySessionToken = Required<Omit<AccessToken, "refresh_token">>;

	interface Session {
		spotifyAccessToken?: SpotifySessionToken;
		error?: string;
	}
}

declare module "next-auth/jwt" {
	interface JWT {
		access_token?: string;
		expires_at?: number;
		refresh_token?: string;
		token_type?: string;
		error?: string;
	}
}
