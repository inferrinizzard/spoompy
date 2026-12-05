import type SpotifyWebApiNode from "spotify-web-api-node";

import { writeFile } from "node:fs/promises";
import { runPath } from "./util";
import { requestAllWithRetry } from "./rate-limit";

export const downloadSavedSongs = async (
	spotify: SpotifyWebApiNode,
	date: string,
) => {
	console.log("[SAVED]: Starting saved song archive");

	const [trackCount] = await requestAllWithRetry([
		{
			description: "count saved tracks",
			request: () => spotify.getMySavedTracks({ limit: 1 }),
		},
	]);
	const numTracks = trackCount.body.total;

	console.log(`[SAVED]: Found ${numTracks} saved tracks`);

	const savedTrackPages = await requestAllWithRetry(
		Array.from({
			length: Math.ceil(numTracks / 50),
		}).map((_, i) => ({
			description: `get saved-track page ${i + 1}`,
			request: () =>
				spotify.getMySavedTracks({ limit: 50, offset: i * 50 }),
		})),
	);
	const baseTracks = savedTrackPages.flatMap(({ body }) => body.items);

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
