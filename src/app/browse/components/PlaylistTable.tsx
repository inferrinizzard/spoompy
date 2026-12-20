"use client";

import { useEffect, useRef, useState } from "react";

import { useAppDispatch, useAppSelector } from "@/redux/client";
import {
	selectSearch,
	selectSlice,
	selectSort,
	setSort,
} from "@/redux/slices/browseSlice";
import {
	selectAlbums,
	selectArtists,
	selectPlaylists,
} from "@/redux/slices/playlistSlice";
import { formatDate } from "@/utils/dateFormat";
import { tableSort } from "@/utils/sort";
import type { PlaylistTrackEntityWithPlaylist } from "../TabularView";
import { tableCell } from "./PlaylistTable.css";

const searchHighlightName = "playlist-search-match";

const escapeRegExp = (value: string) =>
	value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export interface PlaylistTableProps {
	tracks: PlaylistTrackEntityWithPlaylist[];
}

const PlaylistTable: React.FC<PlaylistTableProps> = ({ tracks }) => {
	const dispatch = useAppDispatch();

	const playlists = useAppSelector(selectPlaylists);
	const artists = useAppSelector(selectArtists);
	const albums = useAppSelector(selectAlbums);

	const sort = useAppSelector(selectSort);
	const slice = useAppSelector(selectSlice);
	const search = useAppSelector(selectSearch);

	const [flags, setFlags] = useState({
		showId: false,
		showUserId: false,
	});
	const tableRef = useRef<HTMLTableElement>(null);

	const handleSort = (column: string) => {
		const nextSort = () => {
			if (sort?.column === column) {
				if (sort.asc) {
					return { column, asc: false };
				}
				return undefined;
			}
			return { column, asc: true };
		};

		dispatch(setSort(nextSort()));
	};

	const getSortIcon = (column: string) =>
		sort?.column === column ? (sort.asc ? "▲" : "▼") : "";

	const playlistSlice = tracks
		.slice(slice.index * slice.size, (slice.index + 1) * slice.size)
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
				return tableSort(albums[a.album].name, albums[b.album].name, sort.asc);
			}
			if (sort?.column === "time") {
				return tableSort(a.added_at, b.added_at, sort.asc);
			}
			return 0;
		});

	// biome-ignore lint/correctness/useExhaustiveDependencies: allow rerun for rerender based on playlist slice mutations
	useEffect(() => {
		const tableBody = tableRef.current?.tBodies.item(0);
		if (!tableBody || !search) {
			CSS.highlights.delete(searchHighlightName);
			return;
		}

		const pattern = new RegExp(escapeRegExp(search), "gi");
		const ranges: Range[] = [];
		const walker = document.createTreeWalker(tableBody, NodeFilter.SHOW_TEXT);

		for (let node = walker.nextNode(); node; node = walker.nextNode()) {
			const text = node.textContent ?? "";
			pattern.lastIndex = 0;

			let match = pattern.exec(text);
			while (match) {
				const range = document.createRange();
				range.setStart(node, match.index);
				range.setEnd(node, match.index + match[0].length);
				ranges.push(range);
				match = pattern.exec(text);
			}
		}

		if (ranges.length) {
			CSS.highlights.set(searchHighlightName, new Highlight(...ranges));
		} else {
			CSS.highlights.delete(searchHighlightName);
		}

		return () => {
			CSS.highlights.delete(searchHighlightName);
		};
	}, [search, tracks, slice.index, slice.size, sort, artists, albums]);

	return (
		<table ref={tableRef} style={{ width: "100%" }}>
			<thead>
				<tr>
					<th>{"Playlist"}</th>
					<th onClick={() => handleSort("name")}>
						{"Name" + getSortIcon("name")}
					</th>
					<th onClick={() => handleSort("artists")}>
						{"Artists" + getSortIcon("artists")}
					</th>
					<th onClick={() => handleSort("album")}>
						{"Album" + getSortIcon("album")}
					</th>
					<th onClick={() => handleSort("time")}>
						{"Date Added" + getSortIcon("time")}
					</th>
					{flags.showId && <th>{"ID"}</th>}
					{flags.showUserId && <th>{"Added by"}</th>}
				</tr>
			</thead>
			<tbody>
				{playlistSlice.map((track) => (
					<tr key={track.playlist + track.id}>
						<td className={tableCell}>{playlists[track.playlist].name}</td>
						<td className={tableCell}>{track.name}</td>
						<td className={tableCell}>
							{track.artists.map((id) => artists[id].name).join(", ")}
						</td>
						<td className={tableCell}>{albums[track.album].name}</td>
						<td className={tableCell} style={{ whiteSpace: "nowrap" }}>
							{formatDate(new Date(track.added_at), "day")}
						</td>
						{flags.showId && <td className={tableCell}>{track.id}</td>}
						{flags.showUserId && (
							<td className={tableCell}>{track.added_by}</td>
						)}
					</tr>
				))}
			</tbody>
		</table>
	);
};

export default PlaylistTable;
