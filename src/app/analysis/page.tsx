"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import Navbar from "@/components/Navbar";
import ReturnButton from "@/components/ReturnButton";
import { useAppSelector } from "@/redux/client";
import { selectAuthStatus } from "@/redux/slices/userSlice";

import AnalysisMain from "./main";

const Analysis: React.FC = () => {
	const router = useRouter();
	const isAuthed = useAppSelector(selectAuthStatus);

	useEffect(() => {
		if (!isAuthed) {
			console.info("[Nav] Redirecting from Analysis back to Home");
			router.replace("/");
		}
	}, [isAuthed, router]);

	return (
		<main>
			<Navbar />
			<AnalysisMain />
			<ReturnButton />
		</main>
	);
};

export default Analysis;
