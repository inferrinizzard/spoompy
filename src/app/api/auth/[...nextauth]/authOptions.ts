import type { NextAuthOptions } from "next-auth";

import { SPOTIFY_TOKEN_REFRESH_BUFFER_MS } from "@/spotify/constants";
import { refreshAccessToken } from "./refreshToken";
import spotifyProvider from "./spotifyProvider";

export const authOptions: NextAuthOptions = {
	debug: process.env.NODE_ENV === "development",
	session: {
		strategy: "jwt",
	},
	providers: [spotifyProvider],
	callbacks: {
		// async redirect({ url, baseUrl }) {
		// 	// Allows relative callback URLs
		// 	if (url.startsWith("/")) return `${baseUrl}${url}`;
		// 	// Allows absolute callback URLs
		//  if (new URL(url).origin === baseUrl) return url;
		// 	return baseUrl;
		// },
		async jwt({ token, account, user }) {
			// Initial sign in
			if (account && user) {
				const expiresAt = Number(account.expires_at);
				const expiresAtMs =
					Number.isFinite(expiresAt) && expiresAt > 0
						? expiresAt * 1000
						: Date.now() + Number(account.expires_in ?? 3600) * 1000;

				return {
					...token,
					access_token: account.access_token,
					token_type: account.token_type ?? "Bearer",
					expires_at: expiresAtMs,
					refresh_token: account.refresh_token,
					error: undefined,
				};
			}

			if (
				token.expires_at &&
				Date.now() < token.expires_at - SPOTIFY_TOKEN_REFRESH_BUFFER_MS
			) {
				return token;
			}

			return refreshAccessToken(token);
		},
		async session({ session, token }) {
			if (token.error) {
				session.error = token.error;
				return session;
			}

			if (token.access_token && token.expires_at) {
				session.spotifyAccessToken = {
					access_token: token.access_token,
					token_type: token.token_type ?? "Bearer",
					expires: token.expires_at,
					expires_in: Math.max(
						0,
						Math.floor((token.expires_at - Date.now()) / 1000),
					),
				};
			}
			return session;
		},
	},
};
