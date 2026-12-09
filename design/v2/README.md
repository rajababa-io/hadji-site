# hadji.ai v2 — design mockups (not served; reference only)

Branch `design/site-v2-mockups` is never merged. Building sessions read from it with
`git fetch origin design/site-v2-mockups && git checkout origin/design/site-v2-mockups -- design/v2` into a scratch dir (or `git show`).

- `BRIEF.md` — owner's asks and the real product facts (names, states, security model). Invent nothing beyond it.
- `v1-line/`, `v2-demo/`, `v3-control/` — the three mockups (each `index.html` + assets; serve with `python3 -m http.server`).
- `screens/` — real console screenshots, 2x, Hadji dark theme, desktop 1440x900 and phone 390x844, rendered from rajababa-io/hadji apps/hadji-app with stubbed data.
- `rig/` — how the screens were rendered: stub data (`data.ts`), API stubs (`api.ts`), `shot.cjs` (playwright), `serve.sh`, `shots.sh`. The full rig patched a copy of the monorepo (middleware, access.ts, page data loaders); see the session notes in issue #229.

Chosen direction ("the mix"): V2's synced laptop + phone hero, V1's five-stop story with the moving Hairline drawing, V3's key-routing section; in today's brand (Outfit, dark, sparse orange) with today's polish.
