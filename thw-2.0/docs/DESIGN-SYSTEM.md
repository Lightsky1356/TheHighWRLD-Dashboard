# TheHighWRLD 2.0 — Design System (Phase 2 specification)

## Direction
Premium, dark, Juice WRLD-inspired desktop app. Not a generic admin dashboard.

## Colour tokens
- `thw.bg` `#07060c` — near-black canvas
- `thw.panel` `rgba(18,16,28,.82)` — glass surfaces
- `thw.line` `rgba(255,255,255,.09)` — separators
- `thw.purple` `#a855f7`, `thw.pink` `#ec4899`, `thw.gold` `#fcd34d`, `thw.cyan` `#22d3ee`
- Brand gradient: purple → pink → gold, used sparingly on accents/titles

## Typography
- Sora for UI, system fallback.
- Weight 800–900 for display; 600 for labels; 10–11px uppercase tracking for section eyebrows.
- Track titles/lyrics may use the handwriting face already shipped for LRC karaoke.

## Surfaces & depth
- 16–20px radii, 1px hairline borders, inset top highlight.
- One shadow token: `0 20px 60px rgba(0,0,0,.5)`.
- Glass only where it adds hierarchy; no blur on long lists or scrolling containers.

## Motion
- 160–220ms ease-out for page/section changes.
- Transform/opacity only; never animate width/height or layout-affecting properties.
- Respect `prefers-reduced-motion`; Tauri forces reduced motion on the desktop shell.
- No smooth-scroll animation on lyrics during playback.

## Navigation
- Left rail grouped by Explore / Listen / Community / The Project.
- Book-icon entry for WRLD Log (requirement).
- Active item uses a purple/pink gradient underline, not a solid fill.
- Profile chip and notifications at the bottom.

## Components to build in Phase 2
`Shell`, `Sidebar`, `TitleBar`, `PageHeader`, `Panel`, `StatCard`, `TrackRow`, `Cover`, `Badge`, `Tabs`, `Toggle`, `Dialog`, `Toast`, `PlayerBar`, `LyricsView`, `EmptyState`.

## Accessibility
- Visible focus rings, keyboard reachability for every control, aria labels on icon buttons.
- Contrast checked on muted text; never rely on colour alone for state.
- Native desktop scrollbars.
