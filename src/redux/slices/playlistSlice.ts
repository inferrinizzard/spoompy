/* eslint-disable @typescript-eslint/explicit-function-return-type */
import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

import type { PlaylistEntities, TrackEntities } from "@/types/schema";
import { mergeEntities, mergeWithTracks } from "@/utils/mergeEntities";
import { preloadState } from "../actions/client/preloadState";
import type { AppState } from "../store";

export type PlaylistState = PlaylistEntities;

const initialState: PlaylistState = {
	albums: {},
	artists: {},
	tracks: {},
	playlists: {},
};

export const playlistSlice = createSlice({
	name: "playlist",
	initialState,
	reducers: {
		replaceEntities: (_, action: PayloadAction<PlaylistEntities>) =>
			action.payload,
		updateEntities: (state, action: PayloadAction<PlaylistEntities>) => {
			mergeEntities(state, action.payload);
		},
		updateWithPlaylistTracks: (
			state,
			action: PayloadAction<{ playlistId: string; tracks: TrackEntities }>,
		) => {
			mergeWithTracks(state, action.payload);
		},
	},
	extraReducers: (builder) => {
		builder.addCase(preloadState, (_, action) => {
			return action.payload.playlist;
		});
	},
});

export const { replaceEntities, updateEntities, updateWithPlaylistTracks } =
	playlistSlice.actions;

export const selectTracks = (state: AppState) => state.playlist.tracks;
export const selectPlaylists = (state: AppState) => state.playlist.playlists;
export const selectArtists = (state: AppState) => state.playlist.artists;
export const selectAlbums = (state: AppState) => state.playlist.albums;

export default playlistSlice.reducer;
