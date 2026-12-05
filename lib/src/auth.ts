import { createHash, randomBytes } from "node:crypto";
import { createServer } from "node:http";

import type SpotifyWebApiNode from "spotify-web-api-node";
import open from "open";

const tokenEndpoint = "https://accounts.spotify.com/api/token";

export const authorizeSpotifyWithPkce = async (spotify: SpotifyWebApiNode) => {
	const clientId = spotify.getClientId();
	const redirectUri = spotify.getRedirectURI();

	if (!clientId) {
		throw new Error("Spotify client ID is required for authorization");
	}
	if (!redirectUri) {
		throw new Error("Spotify redirect URI is required for authorization");
	}

	const redirectUrl = new URL(redirectUri);
	const port = Number(redirectUrl.port);
	if (
		redirectUrl.protocol !== "http:" ||
		!["127.0.0.1", "localhost", "[::1]"].includes(redirectUrl.hostname) ||
		!Number.isInteger(port) ||
		port < 1 ||
		port > 65535
	) {
		throw new Error(
			"Spotify redirect URI must use a loopback address and port",
		);
	}

	const codeVerifier = randomBytes(32).toString("base64url");
	const codeChallenge = createHash("sha256")
		.update(codeVerifier)
		.digest("base64url");
	const state = randomBytes(16).toString("base64url");
	const authorizationUrl = new URL("https://accounts.spotify.com/authorize");
	authorizationUrl.search = new URLSearchParams({
		client_id: clientId,
		response_type: "code",
		redirect_uri: redirectUri,
		scope:
			"user-library-read playlist-read-private playlist-read-collaborative",
		state,
		code_challenge_method: "S256",
		code_challenge: codeChallenge,
	}).toString();

	const server = createServer((request, response) => {
		const callbackUrl = new URL(request.url ?? "/", redirectUri);
		if (callbackUrl.pathname !== redirectUrl.pathname) {
			response.writeHead(404).end();
			return;
		}

		if (callbackUrl.searchParams.get("state") !== state) {
			response.writeHead(400).end("Invalid authorization state");
			return;
		}

		const error = callbackUrl.searchParams.get("error");
		if (error) {
			response.writeHead(400).end("Spotify authorization was denied");
			rejectAuthorization(new Error(`Spotify authorization failed: ${error}`));
			return;
		}

		const code = callbackUrl.searchParams.get("code");
		if (!code) {
			response.writeHead(400).end("Missing authorization code");
			rejectAuthorization(
				new Error("Spotify authorization response had no code"),
			);
			return;
		}

		response
			.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" })
			.end("Authorization complete. You can close this window.");
		resolveAuthorization(code);
	});

	let resolveAuthorization: (code: string) => void = () => {};
	let rejectAuthorization: (error: Error) => void = () => {};
	const authorizationCode = new Promise<string>((resolve, reject) => {
		resolveAuthorization = resolve;
		rejectAuthorization = reject;
	});

	try {
		server.once("error", rejectAuthorization);
		await new Promise<void>((resolve, reject) => {
			server.listen(port, redirectUrl.hostname, resolve);
			server.once("error", reject);
		});
		await open(authorizationUrl.toString());

		const code = await authorizationCode;
		const response = await fetch(tokenEndpoint, {
			method: "POST",
			headers: { "Content-Type": "application/x-www-form-urlencoded" },
			body: new URLSearchParams({
				client_id: clientId,
				grant_type: "authorization_code",
				code,
				redirect_uri: redirectUri,
				code_verifier: codeVerifier,
			}),
		});
		const body: unknown = await response.json();

		if (!response.ok) {
			const description =
				typeof body === "object" &&
				body !== null &&
				"error_description" in body &&
				typeof body.error_description === "string"
					? `: ${body.error_description}`
					: "";
			throw new Error(
				`Spotify token exchange failed (${response.status})${description}`,
			);
		}
		if (
			typeof body !== "object" ||
			body === null ||
			!("access_token" in body) ||
			typeof body.access_token !== "string"
		) {
			throw new Error(
				"Spotify token exchange response did not contain an access token",
			);
		}

		spotify.setAccessToken(body.access_token);
	} finally {
		if (server.listening) {
			server.close();
		}
	}
};
