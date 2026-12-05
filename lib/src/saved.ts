import type SpotifyWebApiNode from "spotify-web-api-node";

import { writeFile } from "node:fs";
import { runPath } from "./util";

export const downloadSavedSongs = async (
	spotify: SpotifyWebApiNode,
	date: string,
) => {
	const numTracks = await spotify
		.getMySavedTracks({ limit: 1 })
		.then(({ body }) => body.total);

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

	writeFile(runPath("archive", date, "saved.json"), JSON.stringify(tracks), () => {
		console.log(`Archived saved songs with ${numTracks} tracks`);
	});
};
