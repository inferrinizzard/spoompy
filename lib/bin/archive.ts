/// <reference types="@types/spotify-api" />
import SpotifyWebApiNode from "spotify-web-api-node";

import { Command } from "commander";

import * as dotenv from "dotenv";
import { SpotifyArchiver } from "../src/spotify-archiver";
import { runPath } from "../src/util";
dotenv.config({ path: runPath(".env.local") });

const program = new Command();
program
	.name("spotify-archiver")
	.description("Archive Spotify playlists and saved tracks");

const spotify = new SpotifyWebApiNode({
	clientId: process.env.SPOTIFY_ID,
	redirectUri: `http://127.0.0.1:${process.env.DEV_PORT}`,
});
const spotifyArchiver = new SpotifyArchiver(spotify);

// 12121954989

program
	.command("playlists")
	.argument("<userId>", "Spotify user ID to archive")
	.description("Archive the user's playlists")
	.option("--force", "force download", false)
	.action((userId, options) => {
		spotifyArchiver.setUserId(userId);
		return spotifyArchiver.archivePlaylists(options.force);
	});

program
	.command("saved")
	.argument("<userId>", "Spotify user ID to archive")
	.description("Archive the user's saved tracks")
	.option("--force", "force download", false)
	.action((userId, options) => {
		spotifyArchiver.setUserId(userId);
		return spotifyArchiver.archiveSaved(options.force);
	});

program
	.command("organise")
	.argument("<userId>", "Spotify user ID to archive")
	.description("Organise archived playlists using the Spotify folder hierarchy")
	.action((userId) => {
		spotifyArchiver.setUserId(userId);
		return spotifyArchiver.organise();
	});

program
	.command("all")
	.argument("<userId>", "Spotify user ID to archive")
	.description("Archive playlists and saved tracks, then organise the archive")
	.action(async (userId) => {
		spotifyArchiver.setUserId(userId);
		await spotifyArchiver.archivePlaylists();
		await spotifyArchiver.archiveSaved();
		await spotifyArchiver.organise();
	});

program.parse();
