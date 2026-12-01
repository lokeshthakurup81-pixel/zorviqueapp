# Project memory

## Product intent & audience

- ZORVIQUE: mobile-style social app with sections Home, Chat, Profile, Reels, Search.
- Reels = vertical short-video feed; other sections are conventional social surfaces.

## Brand personality & voice

- Production-quality, polished mobile-app feel; not generic/cookie-cutter.

## Visual design & UX direction

- Persistent bottom navigation bar (Home, Chat, Profile, Reels, Search) is part of the app shell and must remain mounted across all routes.
- Mobile-first layout; targeted to work on Android browsers.
- Icons via lucide-react.

## Decisions, constraints & rationale

- Tech: Vite + React (JSX), Tailwind, React hooks, lucide-react, `@/` path alias to `src/`. No extra UI/icon packages.
- Root cause of Reels blank-screen crash: `AudioProvider` was defined but never mounted in the app tree. Reels' video hook (`useSyncedVideo`) calls `useAudio()`, which threw "useAudio must be used inside AudioProvider" — uncaught render error unmounted the entire React tree, blanking the screen and removing the bottom nav. No other section used that context, so only Reels crashed.
- Fixes applied:
  - `AudioProvider` mounted at app root so Reels gets shared audio context.
  - React Error Boundary wraps only the Reels page; on error shows "Something went wrong" + Try again inside the page area while the shell/nav stays visible.
- Preserved: existing UI, code, features, videos, database, and Bunny Stream integration. Home/Chat/Profile/Search untouched.
- Rationale: boundary is scoped to Reels so a Reels-only failure can never take down the shell; root cause (missing provider) was fixed rather than masked.

## Open questions & assumptions

- Manual in-browser verification still pending (couldn't click through in environment); user to confirm Reels renders with nav intact.
- Whether other sections should later get their own error boundaries for resilience (not yet requested).
- Assumption: `useAudio`/`AudioProvider` is the only unmounted-provider dependency in the app tree.