import { execFile } from "node:child_process";
import { mkdir, readdir, rename } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import type SpotifyWebApiNode from "spotify-web-api-node";

import { formatPlaylistName, getPlaylists } from "./playlist";
import { pathExists, runPath } from "./util";

const execFileAsync = promisify(execFile);

interface PlaylistNode {
	type: "playlist";
	uri: string;
}

interface FolderNode {
	type: "folder";
	name?: string;
	children: FolderItem[];
}

type FolderItem = PlaylistNode | FolderNode;

const isRecord = (value: unknown): value is Record<string, unknown> =>
	typeof value === "object" && value !== null;

const isFolderItem = (value: unknown): value is FolderItem => {
	if (!isRecord(value)) {
		return false;
	}
	if (value.type === "playlist") {
		return typeof value.uri === "string";
	}
	return (
		value.type === "folder" &&
		(value.name === undefined || typeof value.name === "string") &&
		Array.isArray(value.children) &&
		value.children.every(isFolderItem)
	);
};

const sanitizeFolderName = (name: string) => {
	const sanitized = Array.from(name.trim())
		.map((character) => {
			const code = character.charCodeAt(0);
			return /[<>:"/\\|?*]/.test(character) || code <= 0x1f || code === 0x7f
				? "_"
				: character;
		})
		.join("")
		.replace(/[. ]+$/g, "");

	if (!sanitized || /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(sanitized)) {
		return `_${sanitized || "folder"}`;
	}
	return sanitized;
};

const getPlaylistId = (uri: string) =>
	/^spotify:playlist:([A-Za-z0-9]+)$/.exec(uri)?.[1];

const collectPlaylistFolders = (
	folder: FolderNode,
	parentPath: string[],
	folderByPlaylistId: Map<string, string[]>,
) => {
	for (const child of folder.children) {
		if (child.type === "playlist") {
			const playlistId = getPlaylistId(child.uri);
			if (playlistId && !folderByPlaylistId.has(playlistId)) {
				folderByPlaylistId.set(playlistId, parentPath);
			}
			continue;
		}

		const childPath =
			child.name === undefined
				? parentPath
				: [...parentPath, sanitizeFolderName(child.name)];
		collectPlaylistFolders(child, childPath, folderByPlaylistId);
	}
};

const readFolderTree = async (userId: string): Promise<FolderNode> => {
	const scriptPath = fileURLToPath(
		new URL("../spotify-folders/folders.py", import.meta.url),
	);
	const python =
		process.env.PYTHON || (process.platform === "win32" ? "python" : "python3");
	const { stdout } = await execFileAsync(
		python,
		[scriptPath, "--account", userId],
		{ maxBuffer: 10 * 1024 * 1024, encoding: "utf8" },
	);
	const data: unknown = JSON.parse(stdout);

	if (!isFolderItem(data) || data.type !== "folder") {
		throw new Error("Spotify folder reader returned an invalid folder tree");
	}
	return data;
};

export const organise = async (spotify: SpotifyWebApiNode, userId: string) => {
	try {
		const archivePath = runPath("archive");
		const archiveDates = (await readdir(archivePath, { withFileTypes: true }))
			.filter(
				(entry) =>
					entry.isDirectory() && /^\d{4}-\d{2}-\d{2}$/.test(entry.name),
			)
			.map((entry) => entry.name)
			.sort();
		const latestDate = archiveDates.pop();
		if (!latestDate) {
			throw new Error(`No dated archive folders found in "${archivePath}"`);
		}

		const latestPath = join(archivePath, latestDate);
		const rootFiles = new Set(await readdir(latestPath));
		const [folderTree, playlists] = await Promise.all([
			readFolderTree(userId),
			getPlaylists(spotify, userId),
		]);
		const folderByPlaylistId = new Map<string, string[]>();
		collectPlaylistFolders(folderTree, [], folderByPlaylistId);

		let moved = 0;
		for (const playlist of playlists) {
			const folderPath = folderByPlaylistId.get(playlist.id);
			if (!folderPath?.length) {
				continue;
			}

			const filename = `${formatPlaylistName(playlist.name)}.json`;
			if (!rootFiles.has(filename)) {
				continue;
			}

			const source = join(latestPath, filename);
			const destinationDirectory = join(latestPath, ...folderPath);
			const destination = join(destinationDirectory, filename);
			if (await pathExists(destination)) {
				console.warn(`Skipping "${filename}": destination already exists`);
				continue;
			}

			await mkdir(destinationDirectory, { recursive: true });
			await rename(source, destination);
			rootFiles.delete(filename);
			moved++;
		}

		console.log(`Organised ${moved} playlist files from archive ${latestDate}`);
	} catch (error) {
		console.error("Error organising archived playlists:", error);
		throw error;
	}
};
