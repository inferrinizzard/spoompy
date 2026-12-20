import { createTheme, createThemeContract } from "@vanilla-extract/css";

export const vars = createThemeContract({
	colours: {
		green: null,
	},
});

export const themeClass = createTheme(vars, {
	colours: {
		green: "#1db954",
	},
});
