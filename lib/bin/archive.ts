/// <reference types="@types/spotify-api" />
import SpotifyWebApiNode from "spotify-web-api-node";

import { Command } from "commander";

import * as dotenv from "dotenv";
import { SpotifyArchiver } from "..archive/src/archive";
dotenv.config({ path: ".env.local" });

const program = new Command();
program
	.name("spotify-archiver")
	.description("Archive Spotify playlists and saved tracks");

const spotify = new SpotifyWebApiNode({
	clientId: process.env.SPOTIFY_ID,
	redirectUri: `http://127.0.0.1:${process.env.DEV_PORT}`,
});
const spotifyArchiver = new SpotifyArchiver(spotify);

program
	.argument("<userId>", "Spotify user ID to archive")
	.action((userId) => spotifyArchiver.setUserId(userId));

program
	.command("playlists")
	.description("Archive the user's playlists")
	.option("--force", "force download", false)
	.action((options) => spotifyArchiver.archivePlaylists(options.force));

program
	.command("saved")
	.description("Archive the user's saved tracks")
	.option("--force", "force download", false)
	.action((options) => spotifyArchiver.archiveSaved(options.force));

program
	.command("organise")
	.description("Organise the latest archive into the existing folder structure")
	.action(spotifyArchiver.organise);

program
	.command("all")
	.description("Archive playlists and saved tracks, then organise the archive")
	.action(async () => {
		await spotifyArchiver.archivePlaylists();
		await spotifyArchiver.archiveSaved();
		spotifyArchiver.organise();
	});

program.parse();
