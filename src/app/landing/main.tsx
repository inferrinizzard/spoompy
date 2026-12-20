"use client";

import { useSession } from "next-auth/react";
import type React from "react";
import { useEffect } from "react";
import AuthMain from "@/components/auth/AuthMain";
import HomeLink from "@/components/HomeLink";
import { syncSpotifyLibrary } from "@/redux/actions/client/syncLibrary";
import { useAppDispatch, useAppSelector } from "@/redux/client";
import {
	selectAuthStatus,
	selectUserDetails,
	selectUserPlaylists,
	setUserDetails,
} from "@/redux/slices/userSlice";
import { getClientSpotify } from "@/spotify";
import { Spacer, Text } from "@/styles/primitives";

import styles from "../page.module.css";

const LandingMain: React.FC = () => {
	const { data: session, status: sessionStatus } = useSession();
	const dispatch = useAppDispatch();
	const isAuthed = useAppSelector(selectAuthStatus);
	const userDetails = useAppSelector(selectUserDetails);
	const playlists = useAppSelector(selectUserPlaylists);
	const accessToken = session?.spotifyAccessToken;

	useEffect(() => {
		if (userDetails && !isAuthed) {
			dispatch(setUserDetails(undefined));
		}
	}, [userDetails, isAuthed, dispatch]);

	useEffect(() => {
		if (
			sessionStatus !== "authenticated" ||
			!accessToken ||
			!isAuthed ||
			!userDetails ||
			playlists.length === 0
		) {
			return;
		}

		getClientSpotify().setAccessToken(accessToken);
		void syncSpotifyLibrary(userDetails.id, playlists).catch(
			(error: unknown) => {
				console.error("Failed to sync Spotify library:", error);
			},
		);
	}, [accessToken, isAuthed, playlists, sessionStatus, userDetails]);

	return (
		<main className={styles.main}>
			<Text as="h1" fontSize={48}>
				{"Spotify Data Visualizer"}
			</Text>
			<Spacer height="2rem" />
			<HomeLink disabled={!isAuthed} href="/browse" text="Browse Library" />
			<HomeLink disabled={!isAuthed} href="/analysis" text="Data Analysis" />
			<HomeLink disabled={!isAuthed} href="/archive" text="Archive Playlists" />

			<AuthMain />

			{userDetails && (
				<>
					<h3>{`Logged in as: ${userDetails.display_name}`}</h3>
					<h3>{`With user id: ${userDetails.id}`}</h3>
				</>
			)}
		</main>
	);
};

export default LandingMain;
