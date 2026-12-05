import { existsSync, mkdirSync } from "node:fs";
import { readdir } from "node:fs/promises";
import { exit } from "node:process";

import type SpotifyWebApiNode from "spotify-web-api-node";

import { formatPlaylistName, getPlaylists, downloadPlaylist } from "./playlist";
import { authorizeSpotifyWithPkce } from "./auth";
import { downloadSavedSongs } from "./saved";
import { organise } from "./organise";
import { runPath } from "./util";

export class SpotifyArchiver {
	spotify: SpotifyWebApiNode;
	userId: string;
	date: string;

	constructor(spotify: SpotifyWebApiNode) {
		this.spotify = spotify;
		this.userId = "";
		this.date = new Date().toISOString().replace(/T.*/, "");
	}

	setUserId(userId: string) {
		this.userId = userId;
	}

	private async preRun() {
		const archivePath = runPath("archive", this.date);
		if (!existsSync(archivePath)) {
			mkdirSync(archivePath, { recursive: true });
		}

		if (!this.userId) {
			throw new Error("User ID not set");
		}

		if (!this.spotify.getAccessToken()) {
			await authorizeSpotifyWithPkce(this.spotify);
		}
	}

	async archivePlaylists(force = false) {
		await this.preRun();

		const playlists = await getPlaylists(this.spotify, this.userId);
		const existing = await readdir(runPath("archive", this.date));

		for (const playlist of playlists) {
			if (
				existing.some((file) =>
					file.includes(formatPlaylistName(playlist.name)),
				) &&
				!force
			) {
				console.log(`${playlist.name} exists, skipping`);
				continue;
			}

			await new Promise((resolve) => setTimeout(resolve, 5000));

			let tries = 1;
			while (tries <= 3) {
				try {
					await downloadPlaylist(this.spotify, playlist, this.date);
					tries = -1;
					break;
				} catch {
					console.log(`${playlist.name} failed on attempt ${tries}, retrying`);
					tries++;
				}
			}
			if (tries > 0) {
				console.log(`${playlist.name} failed all ${tries} attempts`);
			}
		}
	}

	async archiveSaved(force = false) {
		await this.preRun();

		if (existsSync(runPath("archive", this.date, "saved.json")) && !force) {
			return;
		}

		await downloadSavedSongs(this.spotify, this.date);

		exit(0);
	}

	organise() {
		organise();
	}
}
