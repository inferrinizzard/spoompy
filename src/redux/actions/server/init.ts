"use server";

import { getServerSession } from "@/auth/getServerSession";
import { setAuthStatus } from "../../slices/userSlice";
import store from "../../store";

export const readAuthSession = async (): Promise<void> => {
	const authSession = await getServerSession();
	const hasValidAccessToken = !!(
		authSession?.spotifyAccessToken?.access_token &&
		authSession.spotifyAccessToken.expires > Date.now()
	);

	console.info(`[Init] Reading stored auth status: ${hasValidAccessToken}`);
	store.dispatch(setAuthStatus(hasValidAccessToken));
};
