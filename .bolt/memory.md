# Project memory

## Product intent & audience

- ZORVIQUE: mobile-style social app with sections Home, Chat, Profile, Reels, Search.
- Reels = vertical short-video feed; other sections are conventional social surfaces.
- Creator Dashboard: owner-only analytics page (followers, posts, reels, views, likes, comments, engagement rate, top posts).
- Sharing: users share Posts and Reels into existing Chat conversations with rich previews.

## Brand personality & voice

- Production-quality, polished mobile-app feel; not generic/cookie-cutter.

## Visual design & UX direction

- Persistent bottom navigation bar (Home, Chat, Profile, Reels, Search) must remain mounted across all routes.
- Mobile-first layout; targeted to Android browsers.
- Icons via lucide-react.
- Creator Dashboard button on Profile: dark purple-to-blue neon gradient, glowing chart icon, subtitle "Views, likes and engagement insights"; between stats row and Posts/Reels/Reposts/Tagged tabs; owner-only.
- Dashboard page: stat cards, engagement-rate meter, ranked top-posts-by-views list; history-based back button to exact previous profile.
- Share bottom sheet (Posts + Reels): original thumbnail (or gradient badge for text posts), creator name, caption; user list (existing chats first) with real-time search by name/username; multi-select with checkmarks; single "Send" button; Copy Link with "Copied!" confirmation; "More options" for native share where available (fallback: copy link); loading, success (with recipient count) and error feedback.

## Decisions, constraints & rationale

- Tech: Vite + React (JSX), Tailwind, React hooks, lucide-react, `@/` path alias to `src/`. No extra UI/icon packages.
- Reels crash root cause (fixed): `AudioProvider` defined but never mounted; mounted at app root; Reels wrapped in scoped Error Boundary.
- Share root cause: handlers only called `navigator.share`, blocked/unavailable in the preview iframe → dead taps. Replaced with in-app share sheet wired into both Reels and Home feed.
- Project rollback wiped the share fix once; share sheet + search helper + wiring in ReelItem/HomeFeedCard were rebuilt. Rollback risk noted — verify wiring survives version restores.
- Rollback also desynced `ReelItem` sound props vs `ReelsPage` (would crash Reels); reconciled.
- Sharing sends posts/reels as normal chat messages in the existing messages table (no new tables, no dummy data); auto-creates new chats for never-messaged friends.
- Guards: duplicate sends blocked after success; unauthenticated users prompted to sign in but can still copy link.
- Creator Dashboard design/calculations untouched; Home, Reels, Profile, Search, navigation preserved.

## Open questions & assumptions

- User verification pending: Reels render with nav intact, Creator Dashboard behavior, and end-to-end share (send to a friend, message arrival) in-app and on a real Android device (native share path).
- Whether other sections need their own error boundaries (not yet requested).
- Assumption: `useAudio`/`AudioProvider` was the only unmounted-provider dependency.
- Assumption: existing APIs expose enough fields (views, likes, comments) for dashboard stats; backend enrichment if gaps exist.
- Deep-link handling of shared post/reel links (opening the link directly) not yet confirmed.