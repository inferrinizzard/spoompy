import { globalStyle, style } from "@vanilla-extract/css";

import { vars } from "@/styles/theme.css";

globalStyle("::highlight(playlist-search-match)", {
	backgroundColor: vars.colours.green,
	color: "#000",
});

export const tableCell = style({
	padding: "0.5rem 1rem",
});
