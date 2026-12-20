import type { ComponentPropsWithoutRef, PropsWithChildren } from "react";

export type ButtonProps = object;

const Button: React.FC<
	PropsWithChildren<ButtonProps> & ComponentPropsWithoutRef<"button">
> = ({ type = "button", children, ...props }) => {
	return (
		<button type={type} {...props}>
			{children}
		</button>
	);
};

export default Button;
