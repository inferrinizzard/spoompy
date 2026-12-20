# Spotify Library Sync Plan

## Goal

When an authenticated user reaches the landing component, fetch their playlists and track data, normalize entities by Spotify ID, and persist the library and sync queue in local storage.

## Implementation

1. Store each user's normalized playlist, track, album, and artist entities with the playlist snapshot IDs used as freshness hashes.
2. Compare current playlist snapshot IDs with cached hashes and enqueue only playlists that are new or changed.
3. Persist pending playlist references and any rate-limit retry deadline so interrupted syncs can resume.
4. On the landing component, start or resume sync when authenticated user and playlist data are available.
5. On successful playlist fetches, normalize and persist entities incrementally; on HTTP 429, wait for `Retry-After` before retrying.
6. Add focused tests for snapshot-based skipping and restoration of queued playlists, then run the relevant tests and type/build checks.

## Verification

- Confirm unchanged playlist hashes do not create fetch work.
- Confirm queued work uses current playlist snapshot IDs and ignores removed playlists.
- Run the focused Vitest tests and TypeScript/build validation.
