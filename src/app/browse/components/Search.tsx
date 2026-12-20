"use client";

import { useCallback, useEffect } from "react";

import { useUrlParams } from "@/hooks/useUrlParams";
import { useAppDispatch } from "@/redux/client";
import { setSearch, setSliceIndex } from "@/redux/slices/browseSlice";

export type SearchProps = {};

const Search: React.FC<SearchProps> = () => {
	const dispatch = useAppDispatch();

	const [urlParams, updateUrlParams] = useUrlParams();

	// biome-ignore lint/correctness/useExhaustiveDependencies: only run on startup
	useEffect(() => {
		if (urlParams.has("search")) {
			dispatch(setSearch(urlParams.get("search") || ""));
		}
	}, [dispatch]);

	const updateSearch = useCallback(
		(value: string) => {
			dispatch(setSearch(value));
			dispatch(setSliceIndex(0));
			updateUrlParams("search", value);
		},
		[dispatch, updateUrlParams],
	);

	return (
		<input
			value={urlParams.get("search") ?? undefined}
			onChange={(e) => updateSearch(e.target.value)}
			placeholder="Search"
			type="search"
		/>
	);
};

export default Search;
