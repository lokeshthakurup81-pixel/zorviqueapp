# Project memory

## Product intent & audience

- ZORVIQUE: mobile-style social app with sections Home, Chat, Profile, Reels, Search.
- Reels = vertical short-video feed; other sections are conventional social surfaces.
- Creator Dashboard: new page for logged-in users to view personal analytics (followers, posts, reels, views, likes, comments, engagement rate, top posts). Not shown on other users' profiles.

## Brand personality & voice

- Production-quality, polished mobile-app feel; not generic/cookie-cutter.

## Visual design & UX direction

- Persistent bottom navigation bar (Home, Chat, Profile, Reels, Search) is part of the app shell and must remain mounted across all routes.
- Mobile-first layout; targeted to work on Android browsers.
- Icons via lucide-react.
- Creator Dashboard button on Profile: dark purple-to-blue neon gradient, glowing chart icon, subtitle "Views, likes and engagement insights"; placed between the statistics row and the Posts/Reels/Reposts/Tagged tabs; visible only on the logged-in user's own profile.
- Dashboard page: stat cards, engagement-rate meter, ranked top-posts-by-views list; top-left back button uses browser history to return to the exact previous profile.

## Decisions, constraints & rationale

- Tech: Vite + React (JSX), Tailwind, React hooks, lucide-react, `@/` path alias to `src/`. No extra UI/icon packages.
- Root cause of Reels blank-screen crash: `AudioProvider` defined but never mounted; `useSyncedVideo` called `useAudio()`, throwing "useAudio must be used inside AudioProvider" and unmounting the tree. Fixed by mounting `AudioProvider` at app root and wrapping Reels in a scoped Error Boundary.
- Creator Dashboard: button is owner-only (shown only on logged-in user's own profile); never on other profiles.
- Back navigation is history-based so it returns to the exact previous Profile (works regardless of entry point or which user's profile was viewed first).
- Dashboard reads from existing posts and follower data via a new stats API; no changes to Home, Chat, Reels, Search, or other existing features.
- Existing Profile layout (photo, cover, username, Edit Profile, statistics, tabs, bottom nav) preserved unchanged.

## Open questions & assumptions

- Manual in-browser verification still pending; user to confirm both Reels render with nav intact and Creator Dashboard button/navigation behavior.
- Whether other sections should later get their own error boundaries (not yet requested).
- Assumption: `useAudio`/`AudioProvider` is the only unmounted-provider dependency in the app tree.
- Assumption: existing data APIs expose enough fields (views, likes, comments) for dashboard stats; if gaps exist, stats may need backend enrichment.