import NextLink, { type LinkProps as NextLinkProps } from "next/link";
import type { ComponentPropsWithoutRef, PropsWithChildren } from "react";
import { classNames } from "../../utils/classNames";
import { disabledLink, link } from "./Link.css";

export interface LinkProps {
	disabled?: boolean;
}

const Link: React.FC<
	PropsWithChildren<LinkProps> & NextLinkProps & ComponentPropsWithoutRef<"a">
> = ({ disabled, children, className, ...props }) => {
	const linkClassName = classNames(
		disabled ? disabledLink : link,
		className ?? "",
	);

	if (disabled) {
		return (
			<button className={linkClassName} disabled type="button">
				{children}
			</button>
		);
	}

	return (
		<NextLink className={linkClassName} {...props}>
			{children}
		</NextLink>
	);
};

export default Link;
