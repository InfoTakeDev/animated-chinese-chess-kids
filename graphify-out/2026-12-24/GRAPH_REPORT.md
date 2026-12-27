# Graph Report - animated-chinese-chess-kids  (2026-12-24)

## Corpus Check
- Corpus is ~6,902 words - fits in a single context window. You may not need a graph.

## Summary
- 30 nodes · 59 edges · 4 communities
- Extraction: 76% EXTRACTED · 24% INFERRED · 0% AMBIGUOUS · INFERRED: 14 edges (avg confidence: 0.84)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Game Logic & Move Engine
- Board Rendering & Piece Visuals
- Project Overview, FX & Sound
- Rules & Panda Bot AI

## God Nodes (most connected - your core abstractions)
1. `Move execution (executeMove)` - 12 edges
2. `Features list` - 11 edges
3. `Pseudo and legal move generation` - 7 edges
4. `Little Generals game page (index.html)` - 6 edges
5. `PIECE_INFO piece metadata` - 6 edges
6. `Friendly AI (evaluateBoard, pickBestMove)` - 6 edges
7. `Board state and initial setup` - 5 edges
8. `Check detection (isInCheck)` - 5 edges
9. `Piece rendering (renderPieces)` - 4 edges
10. `Status UI update (updateStatusUI)` - 4 edges

## Surprising Connections (you probably didn't know these)
- `Features list` --implements--> `Victory confetti (launchConfetti)`  [INFERRED]
  README.md → index.html
- `Features list` --implements--> `Visual FX (bursts, cannon shot, toast)`  [INFERRED]
  README.md → index.html
- `Features list` --implements--> `Piece Guide modal (populateGuide)`  [INFERRED]
  README.md → index.html
- `Features list` --implements--> `Hint system (showHint)`  [INFERRED]
  README.md → index.html
- `Features list` --implements--> `Web Audio sound engine (sfx)`  [INFERRED]
  README.md → index.html

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Move execution pipeline** — index_gameplay_input, index_execute_move, index_legal_move_generation, index_is_in_check, index_render_pieces, index_fx_effects, index_sound_engine, index_update_status_ui [INFERRED 0.75]
- **Panda Bot AI turn flow** — index_friendly_ai, index_legal_move_generation, index_is_in_check, index_execute_move [INFERRED 0.75]
- **Undo, hint and reset share game state** — index_undo_move, index_show_hint, index_reset_game, index_board_state_engine [INFERRED 0.65]

## Communities (4 total, 0 thin omitted)

### Community 0 - "Game Logic & Move Engine"
Cohesion: 0.33
Nodes (10): Board state and initial setup, Coach tip panel (setCoach), Move execution (executeMove), Cell click gameplay input (onCellClick), Check detection (isInCheck), Highlights, move dots and hit targets, New game reset (resetGame), Undo via history snapshots (undoMove) (+2 more)

### Community 1 - "Board Rendering & Piece Visuals"
Cohesion: 0.36
Nodes (8): Storybook board and piece CSS, SVG board grid drawing (drawBoardGrid), Visual FX (bursts, cannon shot, toast), Little Generals game page (index.html), PIECE_INFO piece metadata, Piece Guide modal (populateGuide), Piece rendering (renderPieces), Kids Labels & Icons

### Community 2 - "Project Overview, FX & Sound"
Cohesion: 0.33
Nodes (6): Victory confetti (launchConfetti), Web Audio sound engine (sfx), Features list, Getting Started (open index.html), Little Generals (project overview), 2 Players pass-and-play mode

### Community 3 - "Rules & Panda Bot AI"
Cohesion: 0.47
Nodes (6): Friendly AI (evaluateBoard, pickBestMove), Flying generals check (generalsFacing), Pseudo and legal move generation, Hint system (showHint), vs Panda Bot mode, Complete Xiangqi rules

## Knowledge Gaps
- **1 isolated node(s):** `2 Players pass-and-play mode`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Features list` connect `Project Overview, FX & Sound` to `Game Logic & Move Engine`, `Board Rendering & Piece Visuals`, `Rules & Panda Bot AI`?**
  _High betweenness centrality (0.286) - this node is a cross-community bridge._
- **Are the 6 inferred relationships involving `Features list` (e.g. with `Victory confetti (launchConfetti)` and `Visual FX (bursts, cannon shot, toast)`) actually correct?**
  _`Features list` has 6 INFERRED edges - model-reasoned connections that need verification._
- **What connects `2 Players pass-and-play mode` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Why does `Move execution (executeMove)` connect `Game Logic & Move Engine` to `Board Rendering & Piece Visuals`, `Project Overview, FX & Sound`, `Rules & Panda Bot AI`?**
  _High betweenness centrality (0.256) - this node is a cross-community bridge._
- **Why does `Pseudo and legal move generation` connect `Rules & Panda Bot AI` to `Game Logic & Move Engine`?**
  _High betweenness centrality (0.128) - this node is a cross-community bridge._