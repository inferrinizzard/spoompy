import { mkdir, readdir } from "node:fs/promises";

import type SpotifyWebApiNode from "spotify-web-api-node";

import { authorizeSpotifyWithPkce } from "./auth";
import { organise } from "./organise";
import { downloadPlaylist, formatPlaylistName, getPlaylists } from "./playlist";
import { downloadSavedSongs } from "./saved";
import { pathExists, runPath } from "./util";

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
		await mkdir(archivePath, { recursive: true }).catch((error) => {
			console.error(
				`Error creating archive directory "${archivePath}":`,
				error,
			);
			throw error;
		});

		if (!this.userId) {
			throw new Error("User ID not set");
		}

		await this.authorizeIfNeeded();
	}

	private async authorizeIfNeeded() {
		if (!this.spotify.getAccessToken()) {
			await authorizeSpotifyWithPkce(this.spotify);
		}
	}

	async archivePlaylists(force = false) {
		await this.preRun();

		const playlists = await getPlaylists(this.spotify, this.userId);
		const archivePath = runPath("archive", this.date);
		const existing = await readdir(archivePath).catch((error) => {
			console.error(`Error reading archive directory "${archivePath}":`, error);
			throw error;
		});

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

			try {
				await downloadPlaylist(this.spotify, playlist, this.date);
			} catch (error) {
				console.error(`Failed to archive "${playlist.name}":`, error);
			}
		}
	}

	async archiveSaved(force = false) {
		await this.preRun();

		if (
			(await pathExists(runPath("archive", this.date, "saved.json"))) &&
			!force
		) {
			return;
		}

		await downloadSavedSongs(this.spotify, this.date);
	}

	async organise() {
		if (!this.userId) {
			throw new Error("User ID not set");
		}

		await this.authorizeIfNeeded();
		await organise(this.spotify, this.userId);
	}
}
