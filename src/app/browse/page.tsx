"use client";

import { RedirectType, redirect } from "next/navigation";
import { Suspense } from "react";

import Navbar from "@/components/Navbar";
import ReturnButton from "@/components/ReturnButton";
import { useAppSelector } from "@/redux/client";
import { selectAuthStatus } from "@/redux/slices/userSlice";

import BrowseMain from "./main";

const Browse: React.FC = () => {
	const isAuthed = useAppSelector(selectAuthStatus);
	const isServer = typeof window === "undefined";

	if (!isServer && !isAuthed) {
		console.info("[Nav] Redirecting from Browse back to Home");
		redirect("/", RedirectType.replace);
	}

	return (
		<main>
			<Navbar />
			<Suspense fallback={null}>
				<BrowseMain />
			</Suspense>
			<ReturnButton />
		</main>
	);
};

export default Browse;
