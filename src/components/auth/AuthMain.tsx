"use client";

import { signOut, useSession } from "next-auth/react";
import { useEffect } from "react";
import { useSelector } from "react-redux";
import { useAppDispatch } from "@/redux/client";
import {
	selectAuthStatus,
	selectUserDetails,
	setAuthStatus,
	setUserDetails,
	setUserPlaylists,
} from "@/redux/slices/userSlice";
import { clientSpotifyLogout, getClientSpotify } from "@/spotify";

import LoginButton from "./LoginButton";
import LogoutButton from "./LogoutButton";

export const AuthMain: React.FC = () => {
	const { data: session, status } = useSession();
	const dispatch = useAppDispatch();

	const isAuthed = useSelector(selectAuthStatus);
	const userDetails = useSelector(selectUserDetails);
	const accessToken = session?.spotifyAccessToken;

	useEffect(() => {
		if (status === "loading") {
			return;
		}

		if (session?.error) {
			console.error("Spotify authentication failed:", session.error);
			clientSpotifyLogout();
			dispatch(setAuthStatus(false));
			dispatch(setUserDetails(undefined));
			dispatch(setUserPlaylists([]));
			void signOut({ redirect: false });
			return;
		}

		if (!accessToken) {
			clientSpotifyLogout();
			dispatch(setAuthStatus(false));
			dispatch(setUserDetails(undefined));
			dispatch(setUserPlaylists([]));
			return;
		}

		getClientSpotify().setAccessToken(accessToken);
		dispatch(setAuthStatus(true));
	}, [accessToken, dispatch, session?.error, status]);

	useEffect(() => {
		if (
			status !== "authenticated" ||
			!accessToken ||
			!isAuthed ||
			userDetails
		) {
			return;
		}

		let cancelled = false;
		const loadUserData = async () => {
			try {
				const spotify = getClientSpotify();
				const user = await spotify.getUserDetails();
				const playlists = await spotify.getUserPlaylists(user.id);
				if (cancelled) {
					return;
				}

				dispatch(setUserDetails(user));
				dispatch(setUserPlaylists(playlists));
			} catch (error) {
				console.error("Failed to load Spotify user data:", error);
			}
		};

		void loadUserData();
		return () => {
			cancelled = true;
		};
	}, [accessToken, dispatch, isAuthed, status, userDetails]);

	return (
		<>
			{status !== "loading" && !accessToken && !session?.error && (
				<LoginButton />
			)}
			{status === "authenticated" && accessToken && isAuthed && (
				<LogoutButton />
			)}
		</>
	);
};

export default AuthMain;
