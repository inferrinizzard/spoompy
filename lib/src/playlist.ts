import { writeFile } from "node:fs/promises";

import type SpotifyWebApiNode from "spotify-web-api-node";

import { chunkedArray, runPath, stripTrack } from "./util";

export const formatPlaylistName = (playlistName: string) =>
	playlistName.replace(/ /g, "_").replace(":", ".").replace("?", "Q");

export const getPlaylists = async (
	spotify: SpotifyWebApiNode,
	userId: string,
) => {
	console.log(`[PLAYLIST]: Starting playlist archive for user "${userId}"`);

	const numPlaylists = await spotify
		.getUserPlaylists(userId, { limit: 1 })
		.then(({ body }) => body.total);

	console.log(`[PLAYLIST]: Found ${numPlaylists} playlists`);

	const allPlaylists = await Promise.all(
		chunkedArray(numPlaylists).map((_, i) =>
			spotify
				.getUserPlaylists(userId, { limit: 50, offset: 50 * i })
				.then(({ body }) => body.items),
		),
	).then((lists) => lists.flat());

	return allPlaylists.filter((playlist) => playlist.owner.id === userId);
};

export const downloadPlaylist = async (
	spotify: SpotifyWebApiNode,
	playlist: SpotifyApi.PlaylistObjectSimplified,
	date: string,
) => {
	const outputPlaylistName = formatPlaylistName(playlist.name);

	const numTracks = await spotify
		.getPlaylistTracks(playlist.id, { limit: 1 })
		.then(({ body }) => body.total);

	const playlistTrackChunkPromises = Promise.all(
		chunkedArray(numTracks).map((_, i) =>
			spotify
				.getPlaylistTracks(playlist.id, {
					limit: 50,
					offset: 50 * i,
				})
				.then(({ body }) => body.items),
		),
	);

	const allTracks = (await playlistTrackChunkPromises).flat();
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
