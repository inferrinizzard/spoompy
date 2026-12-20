export const tableSort = (a: string, b: string, asc: boolean) => {
	const aString = a.toLocaleLowerCase().match(/[\w\d]+/)?.[0] ?? a;
	const bString = b.toLocaleLowerCase().match(/[\w\d]+/)?.[0] ?? b;

	return asc ? aString.localeCompare(bString) : bString.localeCompare(aString);
};
