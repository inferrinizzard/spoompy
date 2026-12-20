import type { ComponentPropsWithoutRef, ElementType } from "react";

export type BoxProps<T extends ElementType = "div"> = {
	as?: T;
} & ComponentPropsWithoutRef<T>;

const Box = <T extends ElementType = "div">({ as, ...props }: BoxProps<T>) => {
	const Element = as ?? "div";
	return <Element {...props} />;
};

export default Box;
