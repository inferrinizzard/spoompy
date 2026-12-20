"use server";

import { getServerSpotify } from "@/spotify";
import {
	setAuthStatus,
	setUserDetails,
	setUserPlaylists,
} from "../../slices/userSlice";
import store from "../../store";

export const getUserDetails = async (): Promise<void> => {
	if (store.getState().user.isAuthed) {
		const spotify = await getServerSpotify();
		await spotify
			.getUserDetails()
			.then((user) => store.dispatch(setUserDetails(user)));
	}
};

export const getUserPlaylists = async (): Promise<void> => {
	const user = store.getState().user;
	if (user.isAuthed && user.userDetails) {
		const spotify = await getServerSpotify();
		await spotify
			.getUserPlaylists(user.userDetails.id)
			.then((userPlaylists) => store.dispatch(setUserPlaylists(userPlaylists)));
	}
};

export const logOut = async (): Promise<void> => {
	store.dispatch(setAuthStatus(false));
	store.dispatch(setUserDetails(undefined));
	store.dispatch(setUserPlaylists([]));
};
