"use client";

import type React from "react";
import { useCallback, useState } from "react";

import { useUrlParams } from "@/hooks/useUrlParams";
import { Button } from "@/styles/primitives";

import PlaylistView from "./PlaylistView";
import TabularView from "./TabularView";

export type BrowseProps = {};

type BrowseView = "tabular" | "playlist";

const BrowseMain: React.FC<BrowseProps> = () => {
	const [urlParams, updateUrlParams] = useUrlParams();

	const [view, _setView] = useState<BrowseView>(
		(urlParams.get("view") as BrowseView) ?? "tabular",
	);

	const setView = useCallback(
		(newView: BrowseView) => {
			_setView(newView);
			updateUrlParams("view", newView);
		},
		[updateUrlParams],
	);

	return (
		<>
			<Button
				onClick={() => {
					view === "playlist" ? setView("tabular") : setView("playlist");
				}}
			>
				{"Switch View"}
			</Button>
			{view === "playlist" && <PlaylistView />}
			{view === "tabular" && <TabularView />}
		</>
	);
};

export default BrowseMain;
