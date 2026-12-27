# Little Generals — Animated Chinese Chess for Kids (象棋)

An animated, kid-friendly Chinese Chess (Xiangqi) web game built for learning and playing together with children.

## Features

- **3D Board (Three.js)**: Wooden board with a flowing river (`楚河` / `漢界`), full 3D models for every piece (king, guard, elephant, horse, war chariot, cannon, soldier) with optional name plates, and a 3D / top-down view switch.
- **Animations & Sound (GSAP + Web Audio)**:
  - Every piece type has 3 ways to move and 3 ways to capture, never repeating the previous one. Moves take about a second; captures about two, with the camera zooming in and a short slow motion on impact.
  - Captured pieces fly away, flatten, shatter, float off, whirl or poof; checked Generals tremble and winners jump for joy.
  - Synthesized sound effects (toggleable).
- **Kid-Friendly Learning Tools**:
  - Toggleable **Kids Labels & Icons** showing English names and mini-icons alongside the real Chinese characters.
  - **Chess Buddy Tip** card explaining how the selected piece moves.
  - Green dots for safe moves and pulsing red rings for captures.
  - **Two players on one tablet**, no computer opponent. The 3D view moves to the current player's side. **Face to face**: each player sits at one end of the tablet and the picture turns the right way up for them. **Take turns**: players share one seat or pass the tablet; the board keeps one fixed angle for both sides.
  - **Hint** (there is no undo) and an illustrated **Piece Guide**.
- **Two games**, chosen on the start screen: Chinese Chess, or **暗棋 Dark Chess** (Taiwanese rules on a 4×8 board; face-down pieces are mystery chests that pop open). Dark Chess uses one fixed angle from the board's long side; landscape suits it best.
- **Complete Xiangqi Rules**: Palace bounds, elephant eye, horse leg, cannon jump screen, river crossing for soldiers, flying-general rule, check, checkmate, and stalemate.

## Getting Started

No build step and no internet connection needed: the libraries are in `vendor/`. On a computer, open `index.html`.

### Installing on a tablet

1. Put this folder on any HTTPS web host.
2. On the tablet, open the page once while online.
3. Use **Add to Home Screen** (iPad Safari: Share button; Android Chrome: menu).
4. Open it from the icon. It now works offline.

After changing files, open the game twice while online: the first visit fetches the update, the second shows it.

- `index.html` — page, rules, hints and game flow
- `js/models.js` — the 3D piece models
- `js/scene3d.js` — 3D board, pieces, markers and input
- `js/animations.js` — move and capture choreography
- `js/banqi-rules.js`, `js/banqi.js` — dark chess rules and game flow
- `vendor/` — Three.js 0.160.0, GSAP 3.12.5 and Tailwind, saved locally
- `sw.js`, `manifest.webmanifest`, `icons/` — offline cache and home-screen install
