import { writeFile } from "node:fs/promises";

import type SpotifyWebApiNode from "spotify-web-api-node";

import { chunkedArray, runPath, stripTrack } from "./util";
import { requestAllWithRetry } from "./rate-limit";

export const formatPlaylistName = (playlistName: string) =>
	playlistName.replace(/ /g, "_").replace(":", ".").replace("?", "Q");

export const getPlaylists = async (
	spotify: SpotifyWebApiNode,
	userId: string,
) => {
	console.log(`[PLAYLIST]: Starting playlist archive for user "${userId}"`);

	const [playlistCount] = await requestAllWithRetry([
		{
			description: "count playlists",
			request: () => spotify.getUserPlaylists(userId, { limit: 1 }),
		},
	]);
	const numPlaylists = playlistCount.body.total;

	console.log(`[PLAYLIST]: Found ${numPlaylists} playlists`);

	const playlistPages = await requestAllWithRetry(
		chunkedArray(numPlaylists).map((_, i) => ({
			description: `get playlist page ${i + 1}`,
			request: () =>
				spotify.getUserPlaylists(userId, { limit: 50, offset: 50 * i }),
		})),
	);
	const allPlaylists = playlistPages.flatMap(({ body }) => body.items);

	return allPlaylists.filter((playlist) => playlist.owner.id === userId);
};

export const downloadPlaylist = async (
	spotify: SpotifyWebApiNode,
	playlist: SpotifyApi.PlaylistObjectSimplified,
	date: string,
) => {
	const outputPlaylistName = formatPlaylistName(playlist.name);

	const [trackCount] = await requestAllWithRetry([
		{
			description: `count tracks in "${playlist.name}"`,
			request: () => spotify.getPlaylistTracks(playlist.id, { limit: 1 }),
		},
	]);
	const numTracks = trackCount.body.total;

	const playlistTrackPages = await requestAllWithRetry(
		chunkedArray(numTracks).map((_, i) => ({
			description: `get track page ${i + 1} for "${playlist.name}"`,
			request: () =>
				spotify.getPlaylistTracks(playlist.id, {
					limit: 50,
					offset: 50 * i,
				}),
		})),
	);

	const allTracks = playlistTrackPages.flatMap(({ body }) => body.items);
	const trackData = allTracks.map((item) => ({
		...stripTrack(item.track as SpotifyApi.TrackObjectFull),
		time: item.added_at,
		addedBy: item.added_by.id,
	}));

	await writeFile(
		runPath("archive", date, `${outputPlaylistName}.json`),
		JSON.stringify(trackData),
	)
		.then(() => {
			console.log(`Archived "${playlist.name}" with ${trackData.length} items`);
		})
		.catch((error) => {
			console.error(`Error archiving "${playlist.name}":`, error);
			throw error;
		});
};
