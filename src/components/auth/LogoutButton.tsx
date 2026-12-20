"use client";

import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { useAppDispatch } from "@/redux/client";
import {
	setAuthStatus,
	setUserDetails,
	setUserPlaylists,
} from "@/redux/slices/userSlice";
import { clientSpotifyLogout } from "@/spotify";
import { Button, Text } from "@/styles/primitives";

export type LogoutButtonProps = {};

export const LogoutButton: React.FC<LogoutButtonProps> = () => {
	const router = useRouter();
	const dispatch = useAppDispatch();

	return (
		<Button
			onClick={async () => {
				clientSpotifyLogout();
				dispatch(setAuthStatus(false));
				dispatch(setUserDetails(undefined));
				dispatch(setUserPlaylists([]));
				await signOut({ redirect: false });

				router.replace("/");
			}}
		>
			<Text fontSize={24}>{"Log Out"}</Text>
		</Button>
	);
};

export default LogoutButton;
