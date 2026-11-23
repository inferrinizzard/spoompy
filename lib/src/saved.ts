import type SpotifyWebApiNode from "spotify-web-api-node";

import { writeFile } from "node:fs";

export const downloadSavedSongs = async (
	spotify: SpotifyWebApiNode,
	date: string,
) => {
	const numTracks = await spotify
		.getMySavedTracks({ limit: 1 })
		.then(({ body }) => body.total);

	const baseTracks = await Promise.all(
		new Array(Math.ceil(numTracks / 50))
			.fill(0)
			.map((_, i) =>
				spotify
					.getMySavedTracks({ limit: 50, offset: i * 50 })
					.then(({ body }) => body.items),
			),
	).then((lists) => lists.reduce((arr, list) => [...arr, ...list], []));

	const tracks = baseTracks.map((item) => ({
		name: item.track.name,
		artists: item.track.artists.map((artist) => artist.name).join(", "),
		album: item.track.album.name,
		id: item.track.id,
		time: item.added_at,
	}));

	writeFile(`archive/${date}/saved.json`, JSON.stringify(tracks), () => {
		console.log(`Archived saved songs with ${numTracks} tracks`);
	});
};
