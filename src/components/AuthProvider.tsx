"use client";

import { SessionProvider } from "next-auth/react";
import type { PropsWithChildren } from "react";

export const AuthProvider = ({ children }: PropsWithChildren<unknown>) => (
	<SessionProvider refetchInterval={240}>{children}</SessionProvider>
);
