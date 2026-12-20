"use client";

import { signIn } from "next-auth/react";
import { Button, Text } from "@/styles/primitives";

export type LoginButtonProps = {};

export const LoginButton: React.FC<LoginButtonProps> = () => {
	return (
		<Button onClick={() => signIn("spotify")}>
			<Text fontSize={24}>{"Login"}</Text>
		</Button>
	);
};

export default LoginButton;
