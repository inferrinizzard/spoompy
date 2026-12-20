import { access, lstat, readdir } from "node:fs/promises";
import { join, resolve } from "node:path";

export const runPath = (...paths: string[]) =>
	resolve(process.env.INIT_CWD || process.cwd(), ...paths);

export const pathExists = async (path: string) => {
	try {
		await access(path);
		return true;
	} catch (error) {
		if (
			typeof error === "object" &&
			error !== null &&
			"code" in error &&
			error.code === "ENOENT"
		) {
			return false;
		}
		console.error(`Error checking path "${path}":`, error);
		throw error;
	}
};

export const chunkedArray = (length: number) =>
	new Array(Math.ceil(length / 50)).fill(0);

export const stripTrack = (track: SpotifyApi.TrackObjectFull) => ({
	name: track.name,
	artists: track.artists.map((artist) => artist.name).join(", "),
	album: track.album.name,
	id: track.id,
});

export const getDirs = async (path: string) => {
	try {
		const files = await readdir(path);
		const dirs: string[] = [];

		await Promise.all(
			files.map(async (name) => {
				if ((await lstat(join(path, name))).isDirectory()) {
					dirs.push(name);
				}
			}),
		);

		return dirs;
	} catch (error) {
		console.error(`Error reading directories in "${path}":`, error);
		throw error;
	}
};
