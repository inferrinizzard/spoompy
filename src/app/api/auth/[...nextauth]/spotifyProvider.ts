import SpotifyProvider from "next-auth/providers/spotify";

import { SPOTIFY_CLIENT_ID, SPOTIFY_SCOPES } from "@/spotify/constants";

const spotifyProvider = SpotifyProvider({
	clientId: SPOTIFY_CLIENT_ID,
	clientSecret: "",
	checks: ["pkce", "state"],
	client: {
		token_endpoint_auth_method: "none",
	},
	authorization: {
		params: { scope: SPOTIFY_SCOPES.join(" ") },
	},
});

export default spotifyProvider;
