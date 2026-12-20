import { style } from "@vanilla-extract/css";
import { vars } from "../theme.css";

export const link = style({
	selectors: {
		"&:hover": {
			color: vars.colours.green,
			textDecoration: "underline",
		},
	},
});

export const disabledLink = style({
	border: "none",
	backgroundColor: "transparent",
	cursor: "not-allowed",
	textDecoration: "none",
});
