import type { ComponentPropsWithoutRef, CSSProperties } from "react";

import { classNames } from "../../utils/classNames";
import type { CssUnit } from "../types";
import { parseCssUnit } from "../utils";

import { spacer } from "./Spacer.css";

export interface SpacerProps {
	size?: CssUnit;
	height?: CssUnit;
	width?: CssUnit;
	horizontal?: boolean;
}

const Spacer = ({
	size,
	horizontal,
	height,
	width,
	className,
	style,
	...props
}: SpacerProps & ComponentPropsWithoutRef<"div">) => {
	if (!size && !height && !width) {
		throw new Error("Must specify at least one of: size, height, width!");
	}

	let dimensions: CSSProperties;
	if (height) {
		dimensions = {
			height: parseCssUnit(height),
			width: "auto",
			display: "block",
		};
	} else if (width) {
		dimensions = {
			width: parseCssUnit(width),
			height: "auto",
			display: "inline-block",
		};
	} else if (horizontal) {
		dimensions = {
			width: parseCssUnit(size as CssUnit),
			height: "auto",
			display: "inline-block",
		};
	} else {
		dimensions = {
			height: parseCssUnit(size as CssUnit),
			width: "auto",
			display: "block",
		};
	}

	return (
		<div
			className={classNames(spacer, className ?? "")}
			style={{ ...dimensions, ...style }}
			{...props}
		/>
	);
};

export default Spacer;
