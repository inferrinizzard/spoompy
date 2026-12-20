"use client";

import { useAppDispatch } from "@/redux/client";
import { setSearch, setSliceIndex } from "@/redux/slices/browseSlice";

export interface SearchProps {}

const Search: React.FC<SearchProps> = () => {
	const dispatch = useAppDispatch();

	return (
		<input
			onChange={(e) => {
				dispatch(setSearch(e.target.value));
				dispatch(setSliceIndex(0));
			}}
			placeholder="Search"
			type="search"
		/>
	);
};

export default Search;
