"use client";

import { useEffect, useRef } from "react";
import { Provider } from "react-redux";

import { readLibraryCache } from "@/spotify/utils/libraryCache";
import { preloadState } from "../actions";
import { useAppDispatch, useAppSelector } from "../client";
import { replaceEntities } from "../slices/playlistSlice";
import { selectUserDetails } from "../slices/userSlice";
import { type AppState, type AppStore, makeStore } from "../store";

export interface ReduxProviderProps {
	state: AppState;
}

const PlaylistCacheHydrator: React.FC = () => {
	const dispatch = useAppDispatch();
	const userId = useAppSelector(selectUserDetails)?.id;
	const hydratedUserId = useRef<string | undefined>(undefined);

	useEffect(() => {
		if (!userId) {
			hydratedUserId.current = undefined;
			return;
		}

		if (hydratedUserId.current === userId) {
			return;
		}

		hydratedUserId.current = userId;
		void readLibraryCache(userId).then(({ entities }) =>
			dispatch(replaceEntities(entities)),
		);
	}, [dispatch, userId]);

	return null;
};

export const ReduxProvider: React.FC<
	React.PropsWithChildren<ReduxProviderProps>
> = ({ children, state }) => {
	const storeRef = useRef<AppStore | undefined>(undefined);
	if (!storeRef.current) {
		// Create the store instance the first time this renders
		storeRef.current = makeStore();
		storeRef.current.dispatch(preloadState(state));
	}
	return (
		<Provider store={storeRef.current}>
			<PlaylistCacheHydrator />
			{children}
		</Provider>
	);
};

export default ReduxProvider;
