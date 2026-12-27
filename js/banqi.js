// 暗棋 game flow on top of the shared stage, panels and sounds from index.html.
// `turn` is the seat to play ('red' = bottom panel, 'black' = top panel). Which colour
// each seat owns is only decided by the very first piece turned over.
window.createBanqiGame = function createBanqiGame() {
  const OTHER = { red: 'black', black: 'red' };
  const NAME = { red: '紅方 Red', black: '藍方 Blue' };
  const TIPS = {
    G: '最大！可以吃除了「兵卒」以外的棋。 Takes everything except soldiers.',
    A: '可以吃仕、相、車、馬、炮、兵。 Takes guards and anything smaller.',
    E: '可以吃相、車、馬、炮、兵。 Takes elephants and smaller.',
    R: '可以吃車、馬、炮、兵。 Takes chariots and smaller.',
    H: '可以吃馬、炮、兵。 Takes horses and smaller.',
    C: '隔著一顆棋才能吃，誰都能吃！ Jumps exactly one piece to capture anything.',
    S: '最小，但能吃將帥！ Smallest, but takes soldiers and the General.'
  };
  let seatColor = { red: null, black: null };
  let quiet = 0;   // moves in a row with no flip and no capture

  const myColor = () => seatColor[turn];
  const charOf = p => PIECE_INFO[p.type][p.color === 'red' ? 'redChar' : 'blackChar'];

  function render() {
    stage.sync(board);
    stage.setMarkers({
      moves: validMoves,
      hint: hintMove,
      lastMove,
      selected: selectedPos ? board[selectedPos.r][selectedPos.c].id : null
    });
  }

  function updateUI() {
    ['red', 'black'].forEach(seat => {
      const color = seatColor[seat];
      dressPanel(seat, color, color ? NAME[color] : seat === 'red' ? '玩家一 P1' : '玩家二 P2');
      const panel = document.getElementById(`panel-${seat}`);
      panel.querySelector('[data-act="hint"]').disabled = gameOver || animating || turn !== seat;
      const taken = seat === 'red' ? capturedByRed : capturedByBlack;
      document.getElementById(`captured-by-${seat}`).innerHTML = taken.map(p =>
        `<span class="inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-100 border-2 text-[11px] font-black ${p.color === 'red' ? 'border-red-700 text-red-800' : 'border-sky-700 text-sky-900'}">${charOf(p)}</span>`
      ).join('');
    });
    showMoveStory();
  }

  const prompt = () => {
    if (!myColor()) return ['🎁', '先翻一顆棋！ Flip a chest', '第一顆翻出的顏色，就是你的顏色。'];
    return ['👉', `輪到${NAME[myColor()]}`, '翻一顆棋，或走一步自己的棋。 Flip a chest or move your piece.'];
  };

  function reset() {
    board = Banqi.deal();
    seatColor = { red: null, black: null };
    quiet = 0;
    render();
    stage.rebuild(board);
    updateUI();
    setCoach(...prompt());
    applyView();
  }

  function flip(r, c) {
    const piece = board[r][c];
    const gen = generation;
    selectedPos = null;
    validMoves = [];
    hintMove = null;
    animating = true;
    render();
    updateUI();
    sfx.select();
    stage.reveal(piece).then(() => {
      if (gen !== generation) return;
      piece.hidden = false;
      if (!myColor()) seatColor = { [turn]: piece.color, [OTHER[turn]]: OTHER[piece.color] };
      quiet = 0;
      lastMove = { fromR: r, fromC: c, toR: r, toC: c };
      moveStory.push(`${piece.color === 'red' ? '🔴' : '🔵'} 翻出 ${charOf(piece)}`);
      endTurn();
    });
    setTimeout(() => { if (gen === generation) sfx.clack(); }, 320);
  }

  function move(from, to) {
    const piece = board[from.r][from.c];
    const target = board[to.r][to.c];
    const gen = generation;
    selectedPos = null;
    validMoves = [];
    hintMove = null;
    animating = true;
    stage.setMarkers({ lastMove });
    updateUI();
    sfx.depart(piece.type);
    anim.play({
      id: piece.id,
      victimId: target ? target.id : null,
      from,
      to,
      onShot: () => sfx.cannon(),
      onImpact: name => { sfx.capture(); popText(to.r, to.c, name, turn); }
    }).then(() => {
      if (gen !== generation) return;
      board[to.r][to.c] = piece;
      board[from.r][from.c] = null;
      if (target) (turn === 'red' ? capturedByRed : capturedByBlack).push(target);
      else sfx.clack();
      quiet = target ? 0 : quiet + 1;
      lastMove = { fromR: from.r, fromC: from.c, toR: to.r, toC: to.c };
      moveStory.push(`${piece.color === 'red' ? '🔴' : '🔵'} ${charOf(piece)}${target ? ` 吃 ${charOf(target)}` : ' 移動'}`);
      endTurn();
    });
  }

  function endTurn() {
    turn = OTHER[turn];
    animating = false;
    render();

    const color = myColor();
    const lost = Banqi.countOf(board, color) === 0 || !Banqi.hasAction(board, color);
    if (lost || quiet >= Banqi.QUIET_LIMIT) {
      finishGame(
        lost ? `${NAME[OTHER[color]].split(' ')[0]}獲勝! ${NAME[OTHER[color]].split(' ')[1]} Wins!` : '和棋! Draw!',
        lost ? '對方沒有棋可以走了。 What a game!' : `連續 ${Banqi.QUIET_LIMIT} 步沒有翻棋或吃子。`,
        lost ? OTHER[color] : null
      );
    } else {
      setCoach(...prompt());
    }
    updateUI();
    if (!gameOver) applyView();
  }

  function onCell(r, c) {
    if (gameOver || animating) return;
    const piece = board[r][c];
    if (selectedPos && validMoves.some(m => m.r === r && m.c === c)) return move(selectedPos, { r, c });
    if (piece?.hidden) return flip(r, c);
    const same = selectedPos && selectedPos.r === r && selectedPos.c === c;
    if (piece && piece.color === myColor() && !same) {
      selectedPos = { r, c };
      validMoves = Banqi.movesFrom(board, r, c);
      sfx.select();
      setCoach(PIECE_INFO[piece.type].emoji, `${PIECE_INFO[piece.type].name} (${charOf(piece)})`, TIPS[piece.type]);
    } else {
      selectedPos = null;
      validMoves = [];
    }
    hintMove = null;
    render();
  }

  // Suggest the biggest capture on offer, otherwise a chest to open, otherwise any step.
  function hint() {
    if (gameOver || animating) return;
    const moves = Banqi.cells(board)
      .filter(({ p }) => p && !p.hidden && p.color === myColor())
      .flatMap(({ r, c }) => Banqi.movesFrom(board, r, c).map(m => ({ r, c, to: m })));
    const worth = m => Banqi.RANK[board[m.to.r][m.to.c].type];
    const capture = moves.filter(m => m.to.capture).sort((a, b) => worth(b) - worth(a))[0];
    const chests = Banqi.cells(board).filter(({ p }) => p?.hidden);
    const chest = chests[Math.floor(Math.random() * chests.length)];
    const pick = capture || (!chest && moves[0]);
    if (pick) {
      selectedPos = { r: pick.r, c: pick.c };
      validMoves = Banqi.movesFrom(board, pick.r, pick.c);
      hintMove = { fromR: pick.r, fromC: pick.c, toR: pick.to.r, toC: pick.to.c };
      setCoach('💡', capture ? '可以吃棋喔！' : '走走看這一步', '看黃色圈圈。 Follow the yellow rings.');
    } else {
      selectedPos = null;
      validMoves = [];
      hintMove = { fromR: chest.r, fromC: chest.c, toR: chest.r, toC: chest.c };
      setCoach('💡', '翻翻看這一顆', '看黃色圈圈。 Open the glowing chest.');
    }
    sfx.select();
    render();
  }

  return { reset, onCell, hint, render, updateUI };
};
