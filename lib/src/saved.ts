import type SpotifyWebApiNode from "spotify-web-api-node";

import { writeFile } from "node:fs/promises";
import { runPath } from "./util";

export const downloadSavedSongs = async (
	spotify: SpotifyWebApiNode,
	date: string,
) => {
	console.log("[SAVED]: Starting saved song archive");

	const numTracks = await spotify
		.getMySavedTracks({ limit: 1 })
		.then(({ body }) => body.total);

	console.log(`[SAVED]: Found ${numTracks} saved tracks`);

	const savedTrackPromises = Array.from({
		length: Math.ceil(numTracks / 50),
	}).map((_, i) =>
		spotify
			.getMySavedTracks({ limit: 50, offset: i * 50 })
			.then(({ body }) => body.items),
	);

	const baseTracks = await Promise.allSettled(savedTrackPromises)
		.then((results) =>
			results.filter((r) => r.status === "fulfilled").map((r) => r.value),
		)
		.then((tracks) => tracks.flat());

	const tracks = baseTracks.map((item) => ({
		name: item.track.name,
		artists: item.track.artists.map((artist) => artist.name).join(", "),
		album: item.track.album.name,
		id: item.track.id,
		time: item.added_at,
	}));

	await writeFile(
		runPath("archive", date, "saved.json"),
		JSON.stringify(tracks),
	)
		.then(() => {
			console.log(`[SAVED]: Archived saved songs with ${numTracks} tracks`);
		})
		.catch((error) => {
			console.error("[SAVED]: Error archiving saved songs:", error);
			throw error;
		});
};
