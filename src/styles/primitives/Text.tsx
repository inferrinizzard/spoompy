import type { ComponentPropsWithoutRef, CSSProperties } from "react";

import { classNames } from "../../utils/classNames";
import type { CssUnit } from "../types";
import { parseCssUnit } from "../utils";

import { text } from "./Text.css";

type TextType = "p" | "h1" | "h2" | "h3" | "h4" | "h5" | "h6";

export interface TextProps {
	as?: TextType;

	fontSize?: CssUnit;
}

const Text: React.FC<TextProps & ComponentPropsWithoutRef<TextType>> = ({
	as = "p",
	fontSize,
	className,
	style,
	...props
}) => {
	const Element = as;
	const dynamicStyle: CSSProperties = fontSize
		? { fontSize: parseCssUnit(fontSize), ...style }
		: (style ?? {});

	return (
		<Element
			className={classNames(text, className ?? "")}
			style={dynamicStyle}
			{...props}
		/>
	);
};

export default Text;
