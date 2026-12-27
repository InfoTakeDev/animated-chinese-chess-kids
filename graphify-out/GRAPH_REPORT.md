# Graph Report - animated-chinese-chess-kids  (2026-12-24)

## Corpus Check
- 7 files · ~16,782 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 2 file(s) not represented in the graph (top: (none) 1, .webmanifest 1)

## Summary
- 154 nodes · 323 edges · 13 communities (11 shown, 2 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 17 edges (avg confidence: 0.84)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `d97b90cf`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Move execution (executeMove)
- scene3d.js
- animations.js
- hop
- hit
- lean
- play
- '尚方寶劍!'
- models.js
- '噴水大砲!'
- sw.js
- banqi.js
- banqi-rules.js

## God Nodes (most connected - your core abstractions)
1. `hop()` - 31 edges
2. `hit()` - 22 edges
3. `lean()` - 15 edges
4. `Move execution (executeMove)` - 12 edges
5. `Features list` - 11 edges
6. `add()` - 10 edges
7. `rbox()` - 8 edges
8. `roll()` - 7 edges
9. `Pseudo and legal move generation` - 7 edges
10. `play()` - 6 edges

## Surprising Connections (you probably didn't know these)
- `Features list` --implements--> `Victory confetti (launchConfetti)`  [INFERRED]
  README.md → index.html
- `vs Panda Bot mode` --implements--> `Friendly AI (evaluateBoard, pickBestMove)`  [INFERRED]
  README.md → index.html
- `Kids Labels & Icons` --implements--> `PIECE_INFO piece metadata`  [INFERRED]
  README.md → index.html
- `Features list` --implements--> `Web Audio sound engine (sfx)`  [INFERRED]
  README.md → index.html
- `Chess Buddy Tip card` --implements--> `Coach tip panel (setCoach)`  [INFERRED]
  README.md → index.html

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Undo, hint and reset share game state** — index_undo_move, index_show_hint, index_reset_game, index_board_state_engine [INFERRED 0.65]
- **Panda Bot AI turn flow** — index_friendly_ai, index_legal_move_generation, index_is_in_check, index_execute_move [INFERRED 0.75]
- **Move execution pipeline** — index_gameplay_input, index_execute_move, index_legal_move_generation, index_is_in_check, index_render_pieces, index_fx_effects, index_sound_engine, index_update_status_ui [INFERRED 0.75]

## Communities (13 total, 2 thin omitted)

### Community 0 - "Move execution (executeMove)"
Cohesion: 0.14
Nodes (30): Storybook board and piece CSS, Board state and initial setup, Coach tip panel (setCoach), Victory confetti (launchConfetti), SVG board grid drawing (drawBoardGrid), Move execution (executeMove), Friendly AI (evaluateBoard, pickBestMove), Visual FX (bursts, cannon shot, toast) (+22 more)

### Community 1 - "scene3d.js"
Cohesion: 0.12
Nodes (26): addFx(), banqiBoard(), boardExtent(), burst(), canvasTexture(), chest(), cineTags(), fitCamera() (+18 more)

### Community 2 - "animations.js"
Cohesion: 0.15
Nodes (7): drift(), recoilRoll(), roll(), turbo(), wheelie(), '戰車衝撞!'(), '輾壓前進!'()

### Community 3 - "hop"
Cohesion: 0.16
Nodes (14): barrelRoll(), bigLeap(), bouncing(), gallop(), happyHop(), heavyStomps(), hop(), march() (+6 more)

### Community 4 - "hit"
Cohesion: 0.18
Nodes (11): hit(), '人體大砲!'(), '天子重踏!'(), '旋風護衛!'(), '泰山壓頂!'(), '皇冠光柱!'(), '神龍擺尾!'(), '迴旋踢!'() (+3 more)

### Community 5 - "lean"
Cohesion: 0.22
Nodes (9): chargeDash(), lean(), rearAndFly(), royalStride(), shieldGlide(), somersault(), '盾牌衝撞!'(), '跳斬!'() (+1 more)

### Community 6 - "play"
Cohesion: 0.40
Nodes (6): cancel(), cleanup(), closeUp(), pick(), play(), walk()

### Community 7 - "'尚方寶劍!'"
Cohesion: 0.67
Nodes (3): prop(), '尚方寶劍!'(), '長槍突刺!'()

### Community 8 - "models.js"
Cohesion: 0.38
Nodes (13): A(), add(), bake(), C(), E(), face(), G(), H() (+5 more)

### Community 9 - "'噴水大砲!'"
Cohesion: 0.67
Nodes (3): swingTrunk(), '噴水大砲!'(), '長鼻橫掃!'()

### Community 11 - "banqi.js"
Cohesion: 0.58
Nodes (8): endTurn(), flip(), hint(), move(), onCell(), render(), reset(), updateUI()

## Knowledge Gaps
- **1 isolated node(s):** `2 Players pass-and-play mode`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 18 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `hop()` connect `hop` to `animations.js`, `hit`, `lean`, `'尚方寶劍!'`, `'噴水大砲!'`?**
  _High betweenness centrality (0.017) - this node is a cross-community bridge._
- **Are the 6 inferred relationships involving `Features list` (e.g. with `Victory confetti (launchConfetti)` and `Visual FX (bursts, cannon shot, toast)`) actually correct?**
  _`Features list` has 6 INFERRED edges - model-reasoned connections that need verification._
- **What connects `2 Players pass-and-play mode` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Move execution (executeMove)` be split into smaller, more focused modules?**
  _Cohesion score 0.135632183908046 - nodes in this community are weakly interconnected._
- **Should `scene3d.js` be split into smaller, more focused modules?**
  _Cohesion score 0.12043010752688173 - nodes in this community are weakly interconnected._