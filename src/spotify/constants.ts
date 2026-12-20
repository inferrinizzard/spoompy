/* eslint-disable @typescript-eslint/no-non-null-assertion */

export const SPOTIFY_CLIENT_ID = process.env.NEXT_PUBLIC_SPOTIFY_ID!;

export const SPOTIFY_SCOPES = [
	"playlist-read-collaborative",
	"playlist-read-private",
	"user-library-read",
	"user-read-recently-played",
	"user-top-read",
];
export const SPOTIFY_TOKEN_REFRESH_BUFFER_MS = 5 * 60 * 1000;
