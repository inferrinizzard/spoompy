"use client";

import { useMemo } from "react";

import { useAppSelector } from "@/redux/client";
import {
	selectPlaylistFilter,
	selectSearch,
	selectSort,
} from "@/redux/slices/browseSlice";
import {
	selectAlbums,
	selectArtists,
	selectTracks,
} from "@/redux/slices/playlistSlice";
import type { PlaylistTrackEntityWithNormalizedArtistsAndAlbums } from "@/types/schema";
import { tableSort } from "@/utils/sort";

import Filter from "./components/Filter";
import PlaylistTable from "./components/PlaylistTable";
import Search from "./components/Search";
import Stepper from "./components/Stepper";

export interface PlaylistTrackEntityWithPlaylist
	extends PlaylistTrackEntityWithNormalizedArtistsAndAlbums {
	playlist: string;
}

export type TabularViewProps = {};

export const TabularView = () => {
	const tracks = useAppSelector(selectTracks);
	const artists = useAppSelector(selectArtists);
	const albums = useAppSelector(selectAlbums);

	const playlistFilter = useAppSelector(selectPlaylistFilter);

	const search = useAppSelector(selectSearch);
	const sort = useAppSelector(selectSort);

	const transformedTracks = useMemo(
		() =>
			Object.values(tracks)
				.reduce((list, track) => {
					const hasSearchKey = [
						track.name,
						...track.artists.map((id) => artists[id].name),
						albums[track.album].name,
					].some((key) => key.toLowerCase().includes(search.toLowerCase()));

					const matchingPlaylists = Object.entries(track.playlists).filter(
						([id]) => (playlistFilter ? id === playlistFilter : true),
					);

					if (hasSearchKey && matchingPlaylists.length) {
						const { playlists, ...rest } = track;

						return list.concat(
							matchingPlaylists.map(([id, values]) => ({
								...rest,
								playlist: id,
								...values,
							})),
						);
					}

					return list;
				}, [] as PlaylistTrackEntityWithPlaylist[])
				.sort((a, b) => {
					if (sort?.column === "name") {
						return tableSort(a.name, b.name, sort.asc);
					}
					if (sort?.column === "artists") {
						return tableSort(
							a.artists.map((id) => artists[id].name).join(", "),
							b.artists.map((id) => artists[id].name).join(", "),
							sort.asc,
						);
					}
					if (sort?.column === "album") {
						return tableSort(
							albums[a.album].name,
							albums[b.album].name,
							sort.asc,
						);
					}
					if (sort?.column === "time") {
						return tableSort(a.added_at, b.added_at, sort.asc);
					}
					return 0;
				}),
		[albums, artists, tracks, playlistFilter, search, sort],
	);

	return (
		<>
			<div>
				<Search />
				<Filter />
				<Stepper totalLength={transformedTracks.length} />
			</div>
			<section>
				<PlaylistTable tracks={transformedTracks} />
			</section>
		</>
	);
};

export default TabularView;
