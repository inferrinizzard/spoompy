import { mkdir, readdir, rename } from "node:fs/promises";
import { join } from "node:path";
import { getDirs, runPath } from "./util";

export const organise = async () => {
	try {
		const archivePath = runPath("archive");
		const [latest, prev] = (await readdir(archivePath)).sort().reverse();
		const latestPath = join(archivePath, latest);
		const previousPath = join(archivePath, prev);

		const existingDirs = await getDirs(previousPath);

		const files = await readdir(latestPath);
		const fileMap = files.reduce((acc, file) => ({ ...acc, [file]: 1 }), {});

		for (const dir of existingDirs) {
			await mkdir(join(latestPath, dir), { recursive: true });
		}

		const dirPaths = [...existingDirs];

		while (dirPaths.length) {
			const currPath = dirPaths.pop()!;

			await mkdir(join(latestPath, currPath), { recursive: true });
			const subDirs = await getDirs(join(previousPath, currPath));
			dirPaths.push(...subDirs.map((sub) => join(currPath, sub)));

			const previousFiles = await readdir(join(previousPath, currPath));
			for (const file of previousFiles) {
				if (fileMap[file]) {
					await rename(
						join(latestPath, file),
						join(latestPath, currPath, file),
					);
				}
			}
		}

		const prevTopLevel = await readdir(previousPath);
		const remaining = (await readdir(latestPath)).filter(
			(name) => !prevTopLevel.includes(name),
		);

		console.log("REMAINING", remaining);
	} catch (error) {
		console.error("Error organising archive:", error);
		throw error;
	}
};
