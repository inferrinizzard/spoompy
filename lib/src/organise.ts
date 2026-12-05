import { existsSync, mkdirSync, readdirSync, renameSync } from "node:fs";
import { join } from "node:path";
import { getDirs, runPath } from "./util";

export const organise = async () => {
	const archivePath = runPath("archive");
	const [latest, prev, ...dates] = readdirSync(archivePath).sort().reverse();
	const latestPath = join(archivePath, latest);
	const previousPath = join(archivePath, prev);

	const existingDirs = await getDirs(previousPath);

	const files = readdirSync(latestPath);
	const fileMap = files.reduce((acc, file) => ({ ...acc, [file]: 1 }), {});

	for (const dir of existingDirs) {
		if (!existsSync(join(latestPath, dir))) {
			mkdirSync(join(latestPath, dir));
		}
	}

	const dirPaths = [...existingDirs];

	while (dirPaths.length) {
		const currPath = dirPaths.pop()!;

		if (!existsSync(join(latestPath, currPath))) {
			mkdirSync(join(latestPath, currPath));
		}
		const subDirs = await getDirs(join(previousPath, currPath));
		dirPaths.push(...subDirs.map((sub) => join(currPath, sub)));

		const files = readdirSync(join(previousPath, currPath));
		for (const file of files) {
			if (fileMap[file]) {
				try {
					renameSync(
						join(latestPath, file),
						join(latestPath, currPath, file),
					);
				} catch (e) {
					console.error("MISSING", file);
				}
			}
		}
	}

	const prevTopLevel = readdirSync(previousPath);
	const remaining = readdirSync(latestPath).filter(
		(name) => !prevTopLevel.includes(name),
	);

	console.log("REMAINING", remaining);
};
