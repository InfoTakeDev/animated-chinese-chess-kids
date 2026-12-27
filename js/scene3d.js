// 3D stage: board, pieces, markers, particles and picking.
// Classic script (not a module) so index.html still works when opened from disk;
// THREE and gsap are handed in by the caller.
window.createStage = function createStage(THREE, gsap, { container, pieceInfo, onCell }) {
  const TEAM = {
    red: { main: 0xd93a32, dark: 0x8f1d1a, ink: '#b91c1c' },
    black: { main: 0x2477b8, dark: 0x144568, ink: '#164e7a' }
  };
  const PICK_Y = 0.35;   // height of the tap plane, about knee level on the models
  const ELEVATION = 47;

  // Two boards: xiangqi plays on the lines of a 9×10 grid, banqi (暗棋) inside the
  // squares of a 4×8 one, always seen from its long side.
  const CELL = 1.3;          // banqi square size
  let variant = 'xiangqi';
  const size = () => (variant === 'xiangqi' ? { rows: 10, cols: 9 } : { rows: 8, cols: 4 });
  const cellPos = (r, c) => {
    if (variant === 'xiangqi') return new THREE.Vector3(c - 4, 0, r - 4.5);
    // The rules' 8 rows run left to right.
    return new THREE.Vector3((r - 3.5) * CELL, 0, (1.5 - c) * CELL);
  };
  const cellAt = pos => {
    if (variant === 'xiangqi') return { r: Math.round(pos.z + 4.5), c: Math.round(pos.x + 4) };
    return { r: Math.round(pos.x / CELL + 3.5), c: Math.round(1.5 - pos.z / CELL) };
  };

  // ---------- renderer / camera / lights ----------
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.cssText = 'display:block;width:100%;height:100%;touch-action:manipulation;cursor:pointer;';
  renderer.domElement.tabIndex = 0;
  renderer.domElement.setAttribute('aria-label', 'Chinese Chess board. Arrow keys move the cursor, Enter selects.');
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);

  scene.add(new THREE.HemisphereLight(0xfff6e0, 0x7a5533, 1.7));
  const rimLight = new THREE.DirectionalLight(0xcfe6ff, 1.1);
  rimLight.position.set(6, 5, -8);
  scene.add(rimLight);
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.1);
  sun.position.set(-4, 11, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7 });
  scene.add(sun);

  // View angle, tweened when the player switches between 3D and top view.
  const view = { elevation: ELEVATION, spin: 0, roll: 0 };
  // viewer: whose side of the board the camera is on.
  const seat = { viewer: 'red' };
  const shakeOffset = { amp: 0 };

  // Capture close-up, driven by the animation timeline: k blends from the board view to the action.
  const cine = { k: 0, x: 0, z: 0, dist: 7, az: 0, follow: null };

  function placeCamera(dist, k = 0) {
    const lerp = THREE.MathUtils.lerp;
    const low = view.elevation > 70 ? 62 : 33;
    const a = THREE.MathUtils.degToRad(lerp(view.elevation, low, k));
    // Pull back a little when the hero jumps so it stays in frame.
    const jump = cine.follow ? Math.max(0, cine.follow.position.y) : 0;
    const d = lerp(dist, Math.min(dist, cine.dist + jump * 1.3), k);
    const az = view.spin + cine.az * k;
    const home = 0.25 * Math.cos(view.spin);
    const tx = lerp(0, cine.x, k), ty = (0.55 + jump * 0.3) * k, tz = lerp(home, cine.z, k);
    camera.position.set(tx + Math.sin(az) * Math.cos(a) * d, ty + Math.sin(a) * d, tz + Math.cos(az) * Math.cos(a) * d);
    camera.lookAt(tx, ty, tz);
    // Face to face, the player opposite reads the screen from the far edge.
    camera.rotateZ(view.roll);
    camera.updateMatrixWorld();
  }

  // Find the closest camera distance that keeps the whole board on screen.
  let cameraDist = 18;
  function boardExtent() {
    if (variant === 'xiangqi') return [4.95, 5.45];
    return [4 * CELL + 0.4, 2 * CELL + 0.4];
  }
  function fitCamera() {
    const [ex, ez] = boardExtent();
    const fitPoints = [];
    [-ex, ex].forEach(x => [-ez, ez].forEach(z => {
      fitPoints.push(new THREE.Vector3(x, -0.3, z), new THREE.Vector3(x * 0.92, 1.15, z * 0.9));
    }));
    let lo = 6, hi = 60;
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2;
      placeCamera(mid);
      const fits = fitPoints.every(p => {
        const v = p.clone().project(camera);
        return Math.abs(v.x) <= 0.99 && Math.abs(v.y) <= 0.99;
      });
      if (fits) hi = mid; else lo = mid;
    }
    cameraDist = hi;
    placeCamera(cameraDist);
  }

  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    fitCamera();
  }
  new ResizeObserver(resize).observe(container);

  // viewer: whose side to look from. opposite: that player sits at the far edge of the screen.
  // A straight cut to the new side, with no camera swing.
  function setView({ viewer, opposite, top }) {
    seat.viewer = viewer;
    pieces.forEach(orient);
    const spin = viewer === 'black' ? Math.PI : 0;
    riverSigns.forEach(sign => { sign.rotation.z = spin; });
    Object.assign(view, {
      elevation: top ? 86 : ELEVATION,
      spin,
      roll: opposite && viewer === 'black' ? Math.PI : 0
    });
    // Keep the key light over the viewer's shoulder.
    const c = Math.cos(spin), s = Math.sin(spin);
    sun.position.set(-4 * c + 6 * s, 11, 4 * s + 6 * c);
    fitCamera();
  }

  // ---------- board ----------
  function canvasTexture(w, h, draw) {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    draw(cv.getContext('2d'), w, h);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return tex;
  }

  // Texture covers x in [-4.7, 4.7] and z in [-5.2, 5.2] at 100px per cell.
  const boardTex = canvasTexture(940, 1040, (g, w, h) => {
    const px = c => 70 + c * 100;
    const py = r => 70 + r * 100;
    const bg = g.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#fbe9c4');
    bg.addColorStop(1, '#eccb8e');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(168,115,56,0.12)';
    g.lineWidth = 2;
    for (let x = 6; x < w; x += 17) {
      g.beginPath();
      g.moveTo(x, 0);
      g.bezierCurveTo(x + 8, h * 0.3, x - 8, h * 0.65, x + 3, h);
      g.stroke();
    }
    const line = (x1, y1, x2, y2, lw = 3) => {
      g.lineWidth = lw;
      g.beginPath();
      g.moveTo(x1, y1);
      g.lineTo(x2, y2);
      g.stroke();
    };
    g.strokeStyle = '#5a3214';
    g.lineWidth = 7;
    g.strokeRect(px(0) - 12, py(0) - 12, 824, 924);
    for (let r = 0; r < 10; r++) line(px(0), py(r), px(8), py(r));
    for (let c = 0; c < 9; c++) {
      if (c === 0 || c === 8) line(px(c), py(0), px(c), py(9));
      else { line(px(c), py(0), px(c), py(4)); line(px(c), py(5), px(c), py(9)); }
    }
    [0, 7].forEach(r => { line(px(3), py(r), px(5), py(r + 2)); line(px(5), py(r), px(3), py(r + 2)); });
    [[2,1],[2,7],[7,1],[7,7],[3,0],[3,2],[3,4],[3,6],[3,8],[6,0],[6,2],[6,4],[6,6],[6,8]].forEach(([r, c]) => {
      [-1, 1].forEach(sx => [-1, 1].forEach(sy => {
        if ((c === 0 && sx < 0) || (c === 8 && sx > 0)) return;
        const x = px(c) + sx * 9, y = py(r) + sy * 9;
        line(x, y, x + sx * 15, y);
        line(x, y, x, y + sy * 15);
      }));
    });
  });

  const frameMat = new THREE.MeshStandardMaterial({ color: 0x9f602a, roughness: 0.65 });
  const xiangqiBoard = new THREE.Group();
  scene.add(xiangqiBoard);
  const slab = new THREE.Mesh(new THREE.BoxGeometry(9.9, 0.5, 10.9), frameMat);
  slab.position.y = -0.27;
  slab.receiveShadow = true;
  xiangqiBoard.add(slab);
  const surface = new THREE.Mesh(
    new THREE.PlaneGeometry(9.4, 10.4),
    new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.85 })
  );
  surface.rotation.x = -Math.PI / 2;
  surface.position.y = -0.015;
  surface.receiveShadow = true;
  xiangqiBoard.add(surface);

  // Raised rim with gold corner caps.
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x6e3c17, roughness: 0.55 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0xf4b831, metalness: 0.55, roughness: 0.3 });
  const deco = (geo, material, x, y, z) => {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    xiangqiBoard.add(m);
  };
  [-1, 1].forEach(s => {
    deco(new THREE.BoxGeometry(10.2, 0.2, 0.24), rimMat, 0, 0.05, s * 5.43);
    deco(new THREE.BoxGeometry(0.24, 0.2, 10.62), rimMat, s * 4.98, 0.05, 0);
    [-1, 1].forEach(q => {
      deco(new THREE.BoxGeometry(0.42, 0.28, 0.42), capMat, s * 4.98, 0.06, q * 5.43);
      deco(new THREE.SphereGeometry(0.13, 20, 14), capMat, s * 4.98, 0.27, q * 5.43);
    });
  });

  // Flowing river between rows 4 and 5.
  const waterTex = canvasTexture(256, 64, (g, w, h) => {
    g.fillStyle = '#9fd3f2';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,0.8)';
    g.lineWidth = 2.5;
    for (let y = 12; y < h; y += 20) {
      for (let x = (y % 40) - 64; x < w + 64; x += 64) {
        g.beginPath();
        g.arc(x, y + 9, 16, Math.PI * 1.22, Math.PI * 1.78);
        g.stroke();
      }
    }
  });
  waterTex.wrapS = THREE.RepeatWrapping;
  waterTex.repeat.x = 3;
  const river = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 0.92),
    new THREE.MeshStandardMaterial({ map: waterTex, roughness: 0.3, transparent: true, opacity: 0.88 })
  );
  river.rotation.x = -Math.PI / 2;
  river.position.y = -0.004;
  river.receiveShadow = true;
  xiangqiBoard.add(river);

  const riverSigns = [];
  const riverText = (text, color, x) => {
    const tex = canvasTexture(256, 96, g => {
      g.font = '900 64px KaiTi, STKaiti, BiauKai, serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.lineWidth = 8;
      g.strokeStyle = 'rgba(255,255,255,0.85)';
      g.strokeText(text, 128, 50);
      g.fillStyle = color;
      g.fillText(text, 128, 50);
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.82), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.004, 0);
    xiangqiBoard.add(m);
    riverSigns.push(m);
  };
  riverText('楚 河', '#1a4a76', -2);
  riverText('漢 界', '#a62424', 2);

  // ---------- banqi board ----------
  function banqiBoard(cols, rows) {
    const group = new THREE.Group();
    const w = cols * CELL, d = rows * CELL;
    const tex = canvasTexture(cols * 130, rows * 130, (g, cw, ch) => {
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          g.fillStyle = (x + y) % 2 ? '#eccb8e' : '#fbe9c4';
          g.fillRect(x * 130, y * 130, 130, 130);
        }
      }
      g.strokeStyle = '#5a3214';
      g.lineWidth = 4;
      for (let x = 0; x <= cols; x++) { g.beginPath(); g.moveTo(x * 130, 0); g.lineTo(x * 130, ch); g.stroke(); }
      for (let y = 0; y <= rows; y++) { g.beginPath(); g.moveTo(0, y * 130); g.lineTo(cw, y * 130); g.stroke(); }
    });
    const add = (geo, material, x, y, z) => {
      const m = new THREE.Mesh(geo, material);
      m.position.set(x, y, z);
      m.receiveShadow = true;
      group.add(m);
      return m;
    };
    add(new THREE.BoxGeometry(w + 0.5, 0.5, d + 0.5), frameMat, 0, -0.27, 0);
    add(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }), 0, -0.015, 0)
      .rotation.x = -Math.PI / 2;
    [-1, 1].forEach(q => {
      add(new THREE.BoxGeometry(w + 0.5, 0.2, 0.24), rimMat, 0, 0.05, q * (d / 2 + 0.14));
      add(new THREE.BoxGeometry(0.24, 0.2, d + 0.5), rimMat, q * (w / 2 + 0.14), 0.05, 0);
      [-1, 1].forEach(t => add(new THREE.SphereGeometry(0.19, 20, 14), capMat, q * (w / 2 + 0.14), 0.2, t * (d / 2 + 0.14)));
    });
    scene.add(group);
    return group;
  }
  const banqiBoardMesh = banqiBoard(8, 4);

  function showBoards() {
    xiangqiBoard.visible = variant === 'xiangqi';
    banqiBoardMesh.visible = variant === 'banqi';
  }
  showBoards();

  function setVariant(name) {
    variant = name;
    showBoards();
    fitCamera();
  }

  // ---------- pieces ----------
  const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, ...extra });
  const SHARED = {
    gold: mat(0xf4b831, { metalness: 0.45, roughness: 0.35 }),
    dark: mat(0x3b2a1e),
    steel: mat(0xaeb9c4, { metalness: 0.5, roughness: 0.35 })
  };
  const teamMat = { red: mat(TEAM.red.main), black: mat(TEAM.black.main) };

  function mesh(geo, material, x = 0, y = 0, z = 0, parent) {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, y, z);
    m.castShadow = true;
    if (parent) parent.add(m);
    return m;
  }

  const models = window.createModels(THREE);

  // Three-quarter profile so every silhouette reads: [red yaw, black yaw]
  const YAW = { G: [-1.15, -1.35], A: [-1.0, -1.15], E: [-0.3, -0.5], H: [-0.15, -0.35], R: [-0.25, -0.45], C: [0.25, -0.55], S: [-1.0, -1.15] };
  const SCALE = { G: 1.02, A: 0.95, E: 0.82, H: 0.86, R: 0.9, C: 0.95, S: 0.92 };

  let showLabels = true;
  const tagCache = new Map();
  // Little name plate at the foot of each model (Kids Labels switch).
  function tagMaterial(type, color) {
    const key = type + color;
    if (!tagCache.has(key)) {
      const info = pieceInfo[type];
      const tex = canvasTexture(128, 128, g => {
        g.fillStyle = TEAM[color].ink;
        g.strokeStyle = '#ffffff';
        g.lineWidth = 7;
        g.beginPath();
        g.roundRect(8, 8, 112, 112, 24);
        g.fill();
        g.stroke();
        g.fillStyle = '#ffffff';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.font = '900 82px KaiTi, STKaiti, BiauKai, "DFKai-SB", "Noto Serif TC", serif';
        g.fillText(color === 'red' ? info.redChar : info.blackChar, 64, 68);
      });
      tagCache.set(key, new THREE.SpriteMaterial({ map: tex, depthTest: false, depthWrite: false }));
    }
    return tagCache.get(key);
  }

  // Soft pool of team colour under each model, so sides are obvious at a glance.
  const glowTex = canvasTexture(128, 128, g => {
    const grad = g.createRadialGradient(64, 64, 8, 64, 64, 62);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.65, 'rgba(255,255,255,0.65)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
  });
  const glowGeo = new THREE.PlaneGeometry(1.02, 1.02);
  const glowMat = {};
  ['red', 'black'].forEach(c => {
    glowMat[c] = new THREE.MeshBasicMaterial({ map: glowTex, color: TEAM[c].main, transparent: true, opacity: 0.6, depthWrite: false });
  });

  // A face-down piece is a closed mystery chest: nothing about it gives the piece away.
  const chestTex = canvasTexture(128, 128, g => {
    g.fillStyle = '#8a5424';
    g.fillRect(0, 0, 128, 128);
    g.strokeStyle = '#f4b831';
    g.lineWidth = 14;
    g.strokeRect(7, 7, 114, 114);
    g.fillStyle = '#ffe9a8';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '900 78px system-ui, sans-serif';
    g.fillText('?', 64, 68);
  });
  const chestMat = new THREE.MeshStandardMaterial({ map: chestTex, roughness: 0.55 });
  const chestGeo = new THREE.BoxGeometry(0.82, 0.55, 0.82);
  const knobGeo = new THREE.SphereGeometry(0.09, 14, 10);
  function chest() {
    const g = new THREE.Group();
    mesh(chestGeo, chestMat, 0, 0.29, 0, g);
    mesh(knobGeo, SHARED.gold, 0, 0.6, 0, g);
    return g;
  }

  // Pieces turn to show their profile to whoever is looking.
  function orient(obj) {
    const { type, color, hero, tag } = obj.userData;
    const sign = seat.viewer === 'black' ? -1 : 1;
    obj.userData.yaw = obj.userData.hidden ? 0 : YAW[type][color === 'red' ? 0 : 1] + (sign < 0 ? Math.PI : 0);
    hero.rotation.y = obj.userData.yaw;
    tag.position.z = sign * 0.45;
  }

  // root: board position / body: squash, spin, tilt / figure: scale punches / hero: the model
  function makePiece(p) {
    const root = new THREE.Group();
    const glow = new THREE.Mesh(glowGeo, glowMat[p.color]);
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = 0.008;
    const body = new THREE.Group();
    const figure = new THREE.Group();
    const hero = new THREE.Group();
    const hidden = !!p.hidden;
    const big = variant === 'banqi' ? 1.2 : 1;
    const model = hidden ? chest() : models.model(p.type, p.color);
    model.scale.setScalar(hidden ? big : SCALE[p.type] * big);
    glow.visible = !hidden;
    hero.add(model);
    figure.add(hero);
    body.add(figure);
    const tag = new THREE.Sprite(tagMaterial(p.type, p.color));
    tag.scale.set(0.36, 0.36, 1);
    tag.position.set(0, 0.08, 0.45);
    tag.renderOrder = 10;
    tag.visible = showLabels && !hidden;
    root.add(glow, body, tag);

    const parts = { wheel: [], leg: [], trunk: [], barrel: [] };
    model.traverse(o => parts[o.name]?.push(o));
    root.userData = { id: p.id, type: p.type, color: p.color, body, figure, hero, tag, parts, hidden, phase: p.id * 0.7 };
    orient(root);
    return root;
  }

  const pieces = new Map(); // id -> root
  const pieceLayer = new THREE.Group();
  scene.add(pieceLayer);

  function resetPose(obj) {
    const { body, figure, hero, parts, yaw } = obj.userData;
    hero.rotation.set(0, yaw, 0);
    hero.scale.set(1, 1, 1);
    [...parts.leg, ...parts.wheel, ...parts.trunk].forEach(o => o.rotation.set(0, 0, 0));
    parts.barrel.forEach(o => o.rotation.set(0, 0, o.userData.tilt));
    obj.scale.set(1, 1, 1);
    obj.rotation.set(0, 0, 0);
    obj.visible = true;
    [body, figure].forEach(o => {
      o.position.set(0, 0, 0);
      o.rotation.set(0, 0, 0);
      o.scale.set(1, 1, 1);
    });
  }

  function sync(board) {
    const alive = new Set();
    board.forEach((row, r) => row.forEach((p, c) => {
      if (!p) return;
      alive.add(p.id);
      let obj = pieces.get(p.id);
      if (obj && obj.userData.hidden !== !!p.hidden) {
        pieceLayer.remove(obj);
        obj = null;
      }
      if (!obj) {
        obj = makePiece(p);
        pieces.set(p.id, obj);
        pieceLayer.add(obj);
      }
      resetPose(obj);
      obj.position.copy(cellPos(r, c));
    }));
    pieces.forEach((obj, id) => {
      if (!alive.has(id)) {
        pieceLayer.remove(obj);
        pieces.delete(id);
      }
    });
  }

  // Drop every piece (new game / undo): they rain down onto their squares.
  function rebuild(board) {
    revealing?.kill();
    revealing = null;
    [...pieceLayer.children].forEach(o => pieceLayer.remove(o));
    pieces.clear();
    sync(board);
    pieces.forEach(obj => {
      gsap.from(obj.position, { y: 2.5, duration: 0.45, delay: Math.random() * 0.25, ease: 'bounce.out' });
    });
  }

  // Turn a chest over: it hops, spins, bursts open and the piece springs out.
  let revealing = null;
  function reveal(p) {
    const old = pieces.get(p.id);
    return new Promise(resolve => {
      const tl = gsap.timeline({ onComplete: () => { revealing = null; resolve(); } });
      revealing = tl;
      tl.to(old.position, { y: 0.9, duration: 0.22, ease: 'power2.out' }, 0)
        .to(old.userData.body.rotation, { y: Math.PI * 2, duration: 0.3, ease: 'power1.in' }, 0)
        .to(old.userData.body.scale, { x: 0.2, y: 0.2, z: 0.2, duration: 0.1 }, 0.2)
        .call(() => {
          const obj = makePiece({ ...p, hidden: false });
          obj.position.copy(old.position);
          pieceLayer.remove(old);
          pieceLayer.add(obj);
          pieces.set(p.id, obj);
          burst(obj.position, { count: 22, spread: 1.2, up: 1, size: 1.5 });
          shockwave(obj.position, TEAM[p.color].main, 1.6, 0.45);
          gsap.from(obj.userData.body.scale, { x: 0.1, y: 0.1, z: 0.1, duration: 0.35, ease: 'back.out(2.5)' });
          gsap.to(obj.position, { y: 0, duration: 0.4, delay: 0.15, ease: 'bounce.out' });
        }, null, 0.3)
        .to({}, { duration: 0.75 });
    });
  }

  function setLabels(on) {
    showLabels = on;
    pieces.forEach(obj => { obj.userData.tag.visible = on && !obj.userData.hidden; });
  }

  // Name plates are hidden during a close-up so they don't cover the action.
  function cineTags(show) {
    pieces.forEach(obj => { obj.userData.tag.visible = show && showLabels && !obj.userData.hidden; });
  }

  function resetCine() {
    cine.k = 0;
    cine.follow = null;
    cineTags(true);
  }

  // ---------- markers ----------
  const markerLayer = new THREE.Group();
  scene.add(markerLayer);
  const flat = (geo, color, opacity, pos, y = 0.02) => {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(pos.x, y, pos.z);
    markerLayer.add(m);
    return m;
  };
  const dotGeo = new THREE.CircleGeometry(0.17, 24);
  const ringGeo = new THREE.RingGeometry(0.5, 0.62, 40);
  const haloGeo = new THREE.CircleGeometry(0.68, 32);
  const dashGeo = new THREE.RingGeometry(0.5, 0.64, 8, 1, 0, Math.PI / 6);

  let animatedMarkers = [];
  let selectedId = null;

  function setMarkers({ moves = [], hint = null, lastMove = null, checks = [], selected = null }) {
    markerLayer.children.forEach(m => m.traverse(o => o.material && o.material.dispose()));
    markerLayer.clear();
    animatedMarkers = [];
    const add = (m, kind) => animatedMarkers.push({ m, kind });

    if (lastMove) {
      flat(dotGeo, 0xf2a900, 0.75, cellPos(lastMove.fromR, lastMove.fromC), 0.012);
      flat(haloGeo, 0xfacc15, 0.45, cellPos(lastMove.toR, lastMove.toC), 0.01);
    }
    checks.forEach(g => add(flat(haloGeo, 0xef4444, 0.7, cellPos(g.r, g.c)), 'check'));
    moves.forEach(mv => {
      const pos = cellPos(mv.r, mv.c);
      if (mv.capture) {
        for (let i = 0; i < 6; i++) {
          const d = flat(dashGeo, 0xef4444, 0.95, pos, 0.04);
          d.userData.base = (i / 6) * Math.PI * 2;
          add(d, 'spin');
        }
        flat(haloGeo, 0xef4444, 0.25, pos);
      } else {
        add(flat(dotGeo, 0x18a84a, 0.92, pos, 0.03), 'dot');
      }
    });
    if (hint) {
      add(flat(ringGeo, 0xffc400, 1, cellPos(hint.fromR, hint.fromC), 0.05), 'hint');
      add(flat(ringGeo, 0xffc400, 1, cellPos(hint.toR, hint.toC), 0.05), 'hint');
    }
    if (selectedId !== null && pieces.has(selectedId) && selectedId !== selected) {
      const prev = pieces.get(selectedId);
      if (!gsap.isTweening(prev.position)) resetPose(prev);
      prev.position.y = 0;
    }
    selectedId = selected;
    if (selected !== null && pieces.has(selected)) {
      add(flat(ringGeo, 0xffd000, 1, pieces.get(selected).position, 0.045), 'hint');
    }
  }

  // ---------- particles / shake / screen position ----------
  const fxLayer = new THREE.Group();
  scene.add(fxLayer);
  const bitGeo = new THREE.BoxGeometry(0.09, 0.09, 0.09);
  const puffGeo = new THREE.SphereGeometry(0.1, 8, 8);

  function addFx(obj) { fxLayer.add(obj); return obj; }
  function removeFx(obj) {
    fxLayer.remove(obj);
    obj.traverse(o => {
      if (o.material && o.userData.own) o.material.dispose();
    });
  }
  function fxMesh(geo, color, opacity = 1) {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide }));
    m.userData.own = true;
    return addFx(m);
  }

  function burst(pos, { colors = [0xfacc15, 0xef4444, 0x38bdf8, 0x4ade80, 0xffffff], count = 16, spread = 1.1, up = 1, puff = false, size = 1 } = {}) {
    for (let i = 0; i < count; i++) {
      const m = fxMesh(puff ? puffGeo : bitGeo, colors[i % colors.length], puff ? 0.75 : 1);
      m.position.set(pos.x, pos.y + 0.15, pos.z);
      m.scale.setScalar(size);
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const d = spread * (0.4 + Math.random() * 0.6);
      const dur = 0.38 + Math.random() * 0.25;
      gsap.to(m.position, { x: pos.x + Math.cos(a) * d, z: pos.z + Math.sin(a) * d, duration: dur, ease: 'power2.out' });
      gsap.to(m.position, { y: pos.y + 0.15 + up * (0.3 + Math.random() * 0.6), duration: dur * 0.5, ease: 'power2.out', yoyo: true, repeat: 1 });
      gsap.to(m.rotation, { x: Math.random() * 6, y: Math.random() * 6, duration: dur });
      gsap.to(m.scale, { x: 0.01, y: 0.01, z: 0.01, duration: dur, ease: 'power1.in', onComplete: () => removeFx(m) });
    }
  }

  function shockwave(pos, color = 0xffffff, radius = 1.6, duration = 0.45) {
    const m = fxMesh(new THREE.RingGeometry(0.42, 0.55, 40), color, 0.95);
    m.rotation.x = -Math.PI / 2;
    m.position.set(pos.x, 0.06, pos.z);
    gsap.to(m.scale, { x: radius * 1.6, y: radius * 1.6, duration, ease: 'power2.out' });
    gsap.to(m.material, { opacity: 0, duration, onComplete: () => { m.geometry.dispose(); removeFx(m); } });
  }

  function shake(strength = 0.14) {
    gsap.killTweensOf(shakeOffset);
    gsap.fromTo(shakeOffset, { amp: strength }, { amp: 0, duration: 0.32, ease: 'power2.out' });
  }

  // Percent position inside the container, for HTML captions.
  function screenPct(pos) {
    const v = pos.clone().project(camera);
    return { x: (v.x + 1) * 50, y: (1 - v.y) * 50 };
  }

  // ---------- input ----------
  const raycaster = new THREE.Raycaster();
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), -PICK_Y);
  const pointer = new THREE.Vector2();

  renderer.domElement.addEventListener('click', e => {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    cursor.visible = false;

    // A tap on a hero's head should pick that piece, not the square behind it.
    const hit = raycaster.intersectObjects(pieceLayer.children, true)[0];
    if (hit) {
      let o = hit.object;
      while (o.parent !== pieceLayer) o = o.parent;
      const at = cellAt(o.position);
      onCell(at.r, at.c);
      return;
    }
    const p = raycaster.ray.intersectPlane(ground, new THREE.Vector3());
    if (!p) return;
    const { r, c } = cellAt(p);
    const { rows, cols } = size();
    if (r >= 0 && r < rows && c >= 0 && c < cols) onCell(r, c);
  });

  const cursor = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.6, 4), new THREE.MeshBasicMaterial({ color: 0x7c3aed, side: THREE.DoubleSide }));
  cursor.rotation.x = -Math.PI / 2;
  cursor.visible = false;
  scene.add(cursor);
  const cur = { r: 6, c: 4 };
  renderer.domElement.addEventListener('keydown', e => {
    const step = (variant === 'banqi'
      ? { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }
      : { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] })[e.key];
    if (step) {
      cur.r = Math.min(size().rows - 1, Math.max(0, cur.r + step[0]));
      cur.c = Math.min(size().cols - 1, Math.max(0, cur.c + step[1]));
    } else if (e.key === 'Enter' || e.key === ' ') {
      onCell(cur.r, cur.c);
    } else return;
    e.preventDefault();
    cursor.visible = true;
    cursor.position.copy(cellPos(cur.r, cur.c)).setY(0.07);
  });

  // ---------- render loop ----------
  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    const t = clock.getElapsedTime();
    waterTex.offset.x = (t * 0.04) % 1;

    animatedMarkers.forEach(({ m, kind }) => {
      const wave = Math.sin(t * 5);
      if (kind === 'spin') m.rotation.z = m.userData.base + t * 1.4;
      else if (kind === 'dot') m.scale.setScalar(1 + wave * 0.14);
      else if (kind === 'check') m.scale.setScalar(1.05 + wave * 0.2);
      else m.scale.setScalar(1 + Math.sin(t * 8) * 0.1);
    });

    // Idle life: heroes breathe, the selected token hovers and wiggles.
    pieces.forEach((obj, id) => {
      const { hero, phase, body } = obj.userData;
      hero.position.y = Math.max(0, Math.sin(t * 2 + phase)) * 0.025;
      if (id === selectedId && !gsap.isTweening(obj.position)) {
        obj.position.y = 0.28 + Math.sin(t * 5) * 0.07;
        body.rotation.z = Math.sin(t * 5) * 0.07;
      }
    });

    const a = shakeOffset.amp;
    placeCamera(cameraDist, cine.k);
    camera.position.x += (Math.random() - 0.5) * a;
    camera.position.y += (Math.random() - 0.5) * a;
    renderer.render(scene, camera);
  });

  resize();

  return {
    THREE, cellPos, pieces, pieceLayer, cine, cineTags, resetCine, sync, rebuild, setLabels, setMarkers, setView, setVariant, reveal, seat,
    burst, shockwave, shake, screenPct, fxMesh, addFx, removeFx, mesh, materials: SHARED, teamMat,
    renderer,
    resetPose,
    clearSelection() { selectedId = null; }
  };
};
