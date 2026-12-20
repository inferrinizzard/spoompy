import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";

export const useUrlParams = () => {
	const router = useRouter();
	const pathname = usePathname();
	const urlParams = useSearchParams();

	const updateUrlParams = useCallback(
		(key: string, value: string) => {
			const newUrlParams = new URLSearchParams(urlParams.toString());
			newUrlParams.set(key, value);
			router.replace(`${pathname}?${newUrlParams.toString()}`);
		},
		[router, pathname, urlParams],
	);

	return [urlParams, updateUrlParams] as const;
};
