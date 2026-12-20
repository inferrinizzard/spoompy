import { redirect } from "next/navigation";
import { getUserDetails, getUserPlaylists, logOut } from "@/redux/actions";
import { readAuthSession } from "@/redux/actions/server/init";
import store from "@/redux/store";

import LandingMain from "./landing/main";

const Home: Next.RSC = async ({ searchParams }) => {
	const { error } = await searchParams;

	await readAuthSession();

	const isAuthed = store.getState().user.isAuthed;
	const userDetails = store.getState().user.userDetails;

	if (isAuthed && !userDetails) {
		await getUserDetails();
		await getUserPlaylists();
	}

	// Reset auth state if Spotify authorization was denied.
	if (error === "access_denied") {
		await logOut();
		redirect("/");
	}

	return <LandingMain />;
};

export default Home;
