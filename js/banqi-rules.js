// 暗棋 (Banqi / Half Chess), the common Taiwanese rules on a 4×8 board.
// Pure logic: a board is 8 rows × 4 columns of null or { id, type, color, hidden }.
(function (root) {
  const ROWS = 8, COLS = 4, QUIET_LIMIT = 50;
  const RANK = { G: 7, A: 6, E: 5, R: 4, H: 3, C: 2, S: 1 };
  const SET = { G: 1, A: 2, E: 2, R: 2, H: 2, C: 2, S: 5 };
  const STEPS = [[-1, 0], [1, 0], [0, -1], [0, 1]];

  const inside = (r, c) => r >= 0 && r < ROWS && c >= 0 && c < COLS;

  function deal(random = Math.random) {
    const deck = [];
    let id = 1;
    ['red', 'black'].forEach(color => Object.entries(SET).forEach(([type, n]) => {
      for (let i = 0; i < n; i++) deck.push({ id: id++, type, color, hidden: true });
    }));
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return Array.from({ length: ROWS }, (_, r) => deck.slice(r * COLS, (r + 1) * COLS));
  }

  // Can `a` take `d` by stepping onto it? (Cannons never do; they jump.)
  function beats(a, d) {
    if (a === 'C') return false;
    if (a === 'S') return d === 'G' || d === 'S';
    if (a === 'G') return d !== 'S';
    return RANK[a] >= RANK[d];
  }

  function movesFrom(board, r, c) {
    const p = board[r][c];
    if (!p || p.hidden) return [];
    const moves = [];
    STEPS.forEach(([dr, dc]) => {
      let nr = r + dr, nc = c + dc;
      if (!inside(nr, nc)) return;
      const t = board[nr][nc];
      if (!t) moves.push({ r: nr, c: nc, capture: false });
      else if (!t.hidden && t.color !== p.color && beats(p.type, t.type)) moves.push({ r: nr, c: nc, capture: true });
      if (p.type !== 'C') return;
      // Cannon: jump exactly one piece (face up or down), then take the next one.
      let screened = false;
      for (; inside(nr, nc); nr += dr, nc += dc) {
        const q = board[nr][nc];
        if (!q) continue;
        if (!screened) { screened = true; continue; }
        if (!q.hidden && q.color !== p.color) moves.push({ r: nr, c: nc, capture: true });
        break;
      }
    });
    return moves;
  }

  const cells = board => board.flatMap((row, r) => row.map((p, c) => ({ p, r, c })));

  const hasAction = (board, color) => cells(board).some(({ p, r, c }) =>
    p && (p.hidden || (p.color === color && movesFrom(board, r, c).length > 0)));

  const countOf = (board, color) => cells(board).filter(({ p }) => p && p.color === color).length;

  const api = { ROWS, COLS, QUIET_LIMIT, RANK, deal, beats, movesFrom, cells, hasAction, countOf };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Banqi = api;
})(this);
