// Procedural 3D models, one per piece type. Every model stands on y = 0 and
// faces +x. Static parts are merged per material; parts that move (wheels, legs,
// trunk, barrel) stay as named groups so animations can find them.
window.createModels = function createModels(THREE) {
  const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.45, ...extra });
  const M = {
    gold: std(0xffc53d, { metalness: 0.55, roughness: 0.28 }),
    wood: std(0x9a5b2c, { roughness: 0.7 }),
    woodLight: std(0xd29a5b, { roughness: 0.65 }),
    iron: std(0x3d4652, { metalness: 0.6, roughness: 0.35 }),
    steel: std(0xd5dde6, { metalness: 0.7, roughness: 0.25 }),
    ivory: std(0xfff6e0),
    skin: std(0xffcf9e, { roughness: 0.6 }),
    black: std(0x1d1713),
    white: std(0xffffff)
  };
  const TEAM = {
    red: { main: std(0xe5322b), dark: std(0x8c1512), light: std(0xff7a5c), hide: std(0xc9473c, { roughness: 0.65 }) },
    black: { main: std(0x1f7fe0), dark: std(0x0e3f7a), light: std(0x6fc0ff), hide: std(0x4d7fae, { roughness: 0.65 }) }
  };

  // Cartoon outline: a slightly inflated back-face copy.
  const outlineMat = new THREE.MeshBasicMaterial({ color: 0x2a1608, side: THREE.BackSide });
  outlineMat.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      'vec3 transformed = position + normalize(normal) * 0.014;'
    );
  };

  function add(parent, geo, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
  }
  const group = (parent, name, x = 0, y = 0, z = 0) => {
    const g = new THREE.Group();
    g.name = name;
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  };

  const ball = (r, sx = 1, sy = 1, sz = 1) => new THREE.SphereGeometry(r, 20, 14).scale(sx, sy, sz);
  const cyl = (top, bottom, h, n = 20) => new THREE.CylinderGeometry(top, bottom, h, n);
  const cone = (r, h, n = 16) => new THREE.ConeGeometry(r, h, n);
  const capsule = (r, len) => new THREE.CapsuleGeometry(r, len, 6, 14);
  const torus = (r, t, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, 10, 28, arc);
  const lathe = pts => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 24);
  const tube = (pts, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), 24, r, 10);
  // Box with rounded edges.
  function rbox(w, h, d, r = 0.03) {
    const s = new THREE.Shape();
    const x = w / 2 - r, y = h / 2 - r;
    s.absarc(x, y, r, 0, Math.PI / 2);
    s.absarc(-x, y, r, Math.PI / 2, Math.PI);
    s.absarc(-x, -y, r, Math.PI, Math.PI * 1.5);
    s.absarc(x, -y, r, Math.PI * 1.5, Math.PI * 2);
    const geo = new THREE.ExtrudeGeometry(s, { depth: d - r * 2, bevelEnabled: true, bevelSize: 0.001, bevelThickness: r, bevelSegments: 3, curveSegments: 6 });
    return geo.translate(0, 0, -(d - r * 2) / 2);
  }

  function wheel(parent, x, y, z, r) {
    const w = group(parent, 'wheel', x, y, z);
    add(w, torus(r, r * 0.16), M.wood);
    add(w, torus(r * 1.13, r * 0.06), M.iron);
    for (let i = 0; i < 4; i++) add(w, cyl(r * 0.07, r * 0.07, r * 1.9, 8), M.woodLight, 0, 0, 0, 0, 0, (i * Math.PI) / 4);
    add(w, cyl(r * 0.24, r * 0.24, r * 0.42), M.gold, 0, 0, 0, Math.PI / 2);
    return w;
  }

  function face(g, x, y, r) {
    add(g, ball(r), M.skin, x, y, 0);
    [-1, 1].forEach(s => {
      add(g, ball(r * 0.17), M.black, x + r * 0.92, y + r * 0.1, s * r * 0.36);
      add(g, ball(r * 0.16, 0.4, 0.8, 1), TEAM.red.light, x + r * 0.82, y - r * 0.22, s * r * 0.55);
    });
  }

  const BUILD = {
    // 帥 / 將: a general-king in robe, cape and tall crown
    G(g, t) {
      add(g, lathe([[0, 0], [0.33, 0], [0.34, 0.05], [0.25, 0.3], [0.19, 0.58], [0.16, 0.66], [0, 0.68]]), t.main);
      add(g, torus(0.325, 0.028), M.gold, 0, 0.05, 0, Math.PI / 2);
      add(g, torus(0.205, 0.035), M.gold, 0, 0.46, 0, Math.PI / 2);
      add(g, rbox(0.06, 0.36, 0.13), M.gold, 0.23, 0.24, 0, 0, 0, 0.27);
      add(g, lathe([[0.36, 0.04], [0.3, 0.3], [0.2, 0.64]]).rotateY(Math.PI), t.dark, -0.07, 0, 0).scale.set(0.8, 1, 1.12);
      [-1, 1].forEach(s => {
        add(g, ball(0.115, 1, 0.8, 1), M.gold, 0, 0.64, s * 0.2);
        add(g, capsule(0.055, 0.18), t.main, 0.08, 0.5, s * 0.25, 0, 0, 0.7);
        add(g, ball(0.055), M.skin, 0.17, 0.42, s * 0.25);
      });
      face(g, 0, 0.84, 0.175);
      add(g, cone(0.09, 0.2), M.black, 0.12, 0.69, 0, 0, 0, Math.PI - 0.35);
      add(g, cyl(0.19, 0.16, 0.13), M.gold, 0, 0.99, 0);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        add(g, cone(0.045, 0.16), M.gold, Math.cos(a) * 0.17, 1.12, Math.sin(a) * 0.17);
        add(g, ball(0.028), t.light, Math.cos(a) * 0.17, 1.21, Math.sin(a) * 0.17);
      }
      add(g, ball(0.12, 1, 0.9, 1), t.main, 0, 1.08, 0);
      add(g, ball(0.055), M.gold, 0, 1.22, 0);
      add(g, cyl(0.022, 0.022, 0.62), M.gold, 0.19, 0.52, 0.27);
      add(g, ball(0.06), t.light, 0.19, 0.87, 0.27);
    },
    // 仕 / 士: armoured guard with a big shield and sword
    A(g, t) {
      [-1, 1].forEach(s => {
        const leg = group(g, 'leg', 0, 0.26, s * 0.1);
        add(leg, capsule(0.07, 0.14), t.dark, 0, -0.12, 0);
        add(leg, rbox(0.18, 0.08, 0.12), M.black, 0.04, -0.22, 0);
      });
      add(g, lathe([[0, 0.22], [0.24, 0.22], [0.19, 0.42], [0.2, 0.58], [0.1, 0.66], [0, 0.66]]), t.main);
      add(g, torus(0.195, 0.028), M.gold, 0, 0.39, 0, Math.PI / 2);
      face(g, 0, 0.8, 0.15);
      add(g, new THREE.SphereGeometry(0.175, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.steel, 0, 0.84, 0);
      add(g, torus(0.175, 0.022), M.gold, 0, 0.845, 0, Math.PI / 2);
      add(g, cone(0.05, 0.14), M.gold, 0, 1.06, 0);
      add(g, ball(0.075, 1.5, 1, 0.6), t.light, -0.05, 1.14, 0);
      // shield on the left arm
      const s = new THREE.Shape();
      s.moveTo(-0.2, 0.22);
      s.lineTo(0.2, 0.22);
      s.lineTo(0.2, 0);
      s.quadraticCurveTo(0.16, -0.18, 0, -0.26);
      s.quadraticCurveTo(-0.16, -0.18, -0.2, 0);
      s.closePath();
      const shield = group(g, 'shield', 0.2, 0.5, -0.24);
      shield.rotation.y = 0.9;
      add(shield, new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }), t.light, 0, 0, -0.025, 0, 0, 0);
      add(shield, rbox(0.07, 0.38, 0.03, 0.01), M.gold, 0, -0.01, 0.055);
      add(shield, rbox(0.28, 0.07, 0.03, 0.01), M.gold, 0, 0.06, 0.055);
      // sword
      add(g, capsule(0.05, 0.14), t.main, 0.08, 0.52, 0.22, 0, 0, 1);
      add(g, ball(0.055), M.skin, 0.18, 0.47, 0.24);
      add(g, rbox(0.06, 0.5, 0.025, 0.01), M.steel, 0.24, 0.75, 0.24, 0, 0, -0.2);
      add(g, rbox(0.17, 0.045, 0.06, 0.01), M.gold, 0.2, 0.52, 0.24, 0, 0, -0.2);
    },
    // 相 / 象: elephant
    E(g, t) {
      [[0.17, 0.17], [0.17, -0.17], [-0.23, 0.17], [-0.23, -0.17]].forEach(([x, z]) => {
        const leg = group(g, 'leg', x, 0.34, z);
        add(leg, cyl(0.095, 0.11, 0.34), t.hide, 0, -0.17, 0);
        add(leg, cyl(0.115, 0.12, 0.06), M.ivory, 0, -0.31, 0);
      });
      add(g, ball(0.33, 1.2, 0.95, 0.95), t.hide, -0.05, 0.55, 0);
      add(g, ball(0.335, 0.72, 0.96, 0.97), M.gold, -0.1, 0.56, 0);
      add(g, ball(0.345, 0.6, 0.97, 0.99), t.main, -0.1, 0.565, 0);
      add(g, rbox(0.28, 0.1, 0.28, 0.04), M.gold, -0.1, 0.9, 0);
      add(g, ball(0.075), t.light, -0.1, 1.0, 0);
      add(g, tube([[-0.42, 0.62, 0], [-0.52, 0.5, 0], [-0.5, 0.32, 0]], 0.025), t.hide);
      add(g, ball(0.045), M.black, -0.5, 0.31, 0);
      add(g, ball(0.23), t.hide, 0.35, 0.74, 0);
      [-1, 1].forEach(s => {
        const ear = group(g, 'ear', 0.28, 0.77, s * 0.19);
        ear.rotation.y = s * 0.5;
        add(ear, ball(0.2, 0.28, 1.1, 1), t.hide, 0, 0, s * 0.09);
        add(ear, ball(0.15, 0.3, 1.05, 0.95), t.light, 0.03, 0, s * 0.09);
        add(g, ball(0.055), M.white, 0.53, 0.8, s * 0.11);
        add(g, ball(0.034), M.black, 0.575, 0.805, s * 0.115);
        add(g, tube([[0.46, 0.62, s * 0.12], [0.62, 0.5, s * 0.16], [0.74, 0.6, s * 0.17]], 0.035), M.ivory);
        add(g, ball(0.035), M.ivory, 0.74, 0.6, s * 0.17);
      });
      const trunk = group(g, 'trunk', 0.52, 0.72, 0);
      add(trunk, tube([[-0.04, 0, 0], [0.13, -0.16, 0], [0.14, -0.4, 0], [0.27, -0.46, 0], [0.33, -0.34, 0]], 0.075), t.hide);
      add(trunk, ball(0.08), t.hide, 0.33, -0.34, 0);
    },
    // 傌 / 馬: horse
    H(g, t) {
      [[0.2, 0.12], [0.2, -0.12], [-0.24, 0.12], [-0.24, -0.12]].forEach(([x, z]) => {
        const leg = group(g, 'leg', x, 0.45, z);
        add(leg, capsule(0.058, 0.3), t.main, 0, -0.2, 0);
        add(leg, cyl(0.065, 0.085, 0.09), M.black, 0, -0.405, 0);
      });
      add(g, capsule(0.19, 0.34), t.main, -0.03, 0.55, 0, 0, 0, Math.PI / 2);
      add(g, rbox(0.25, 0.05, 0.4, 0.02), M.gold, -0.05, 0.735, 0);
      add(g, rbox(0.18, 0.08, 0.3, 0.03), M.wood, -0.05, 0.775, 0);
      add(g, capsule(0.11, 0.32), t.main, 0.28, 0.79, 0, 0, 0, -0.55);
      add(g, capsule(0.11, 0.17), t.main, 0.46, 0.99, 0, 0, 0, Math.PI / 2 - 0.45);
      add(g, ball(0.105, 1.05, 1, 1), M.ivory, 0.59, 0.925, 0);
      [-1, 1].forEach(s => {
        add(g, ball(0.02), M.black, 0.68, 0.94, s * 0.055);
        add(g, cone(0.05, 0.17), t.main, 0.37, 1.17, s * 0.07, 0, 0, 0.1);
        add(g, ball(0.045), M.white, 0.48, 1.05, s * 0.095);
        add(g, ball(0.028), M.black, 0.5, 1.055, s * 0.122);
      });
      for (let i = 0; i < 6; i++) add(g, ball(0.08, 1, 1, 0.55), M.gold, 0.32 - i * 0.047, 1.11 - i * 0.075, 0);
      add(g, tube([[-0.37, 0.64, 0], [-0.55, 0.66, 0], [-0.6, 0.46, 0], [-0.55, 0.28, 0]], 0.06), M.gold);
      add(g, ball(0.075, 1, 1.3, 1), M.gold, -0.55, 0.28, 0);
    },
    // 俥 / 車: war chariot with a canopy
    R(g, t) {
      add(g, rbox(0.62, 0.09, 0.44), M.wood, -0.03, 0.31, 0);
      add(g, rbox(0.09, 0.34, 0.46, 0.035), t.main, 0.27, 0.5, 0);
      add(g, rbox(0.1, 0.07, 0.5, 0.025), M.gold, 0.27, 0.69, 0);
      [-1, 1].forEach(s => {
        add(g, rbox(0.54, 0.22, 0.06, 0.025), t.main, -0.03, 0.45, s * 0.21);
        add(g, rbox(0.56, 0.05, 0.08, 0.02), M.gold, -0.03, 0.575, s * 0.21);
        add(g, cone(0.055, 0.17), M.steel, 0.4, 0.5, s * 0.14, 0, 0, -Math.PI / 2);
        wheel(g, -0.05, 0.28, s * 0.31, 0.24);
      });
      add(g, ball(0.08, 0.6, 1, 1), M.gold, 0.32, 0.5, 0);
      add(g, rbox(0.34, 0.06, 0.07, 0.02), M.wood, 0.47, 0.29, 0, 0, 0, -0.12);
      add(g, cyl(0.022, 0.022, 0.8), M.wood, -0.18, 0.75, 0);
      add(g, cone(0.25, 0.15, 8), t.main, -0.18, 1.2, 0);
      add(g, torus(0.24, 0.022), M.gold, -0.18, 1.125, 0, Math.PI / 2);
      add(g, ball(0.05), M.gold, -0.18, 1.3, 0);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        add(g, ball(0.033), M.gold, -0.18 + Math.cos(a) * 0.235, 1.09, Math.sin(a) * 0.235);
      }
    },
    // 炮 / 砲: cannon on a wooden carriage, with spare cannonballs
    C(g, t) {
      [-1, 1].forEach(s => {
        wheel(g, 0, 0.23, s * 0.27, 0.2);
        add(g, rbox(0.5, 0.11, 0.07), M.wood, -0.14, 0.24, s * 0.15, 0, 0, 0.3);
      });
      add(g, rbox(0.14, 0.1, 0.38), M.wood, -0.34, 0.13, 0);
      const barrel = group(g, 'barrel', 0, 0.43, 0);
      barrel.rotation.z = 0.32;
      barrel.userData.tilt = 0.32;
      add(barrel, cyl(0.11, 0.17, 0.72), t.main, 0.12, 0, 0, 0, 0, -Math.PI / 2);
      add(barrel, ball(0.17), t.main, -0.24, 0, 0);
      add(barrel, ball(0.065), M.gold, -0.43, 0, 0);
      [[-0.2, 0.172], [0.08, 0.148], [0.46, 0.125]].forEach(([x, r]) => add(barrel, torus(r, 0.032), M.gold, x, 0, 0, 0, Math.PI / 2));
      add(barrel, new THREE.CircleGeometry(0.075, 20), M.black, 0.482, 0, 0, 0, Math.PI / 2);
      add(barrel, tube([[-0.25, 0.16, 0], [-0.3, 0.27, 0], [-0.22, 0.32, 0]], 0.014), M.woodLight);
      add(barrel, ball(0.042), TEAM.red.light, -0.22, 0.32, 0);
      [[0.36, 0.3], [0.22, 0.34], [0.3, 0.4]].forEach(([x, z]) => add(g, ball(0.078), M.iron, x, 0.078, z));
    },
    // 兵 / 卒: foot soldier with helmet, spear and buckler
    S(g, t) {
      [-1, 1].forEach(s => {
        const leg = group(g, 'leg', 0, 0.23, s * 0.085);
        add(leg, capsule(0.058, 0.11), t.dark, 0, -0.1, 0);
        add(leg, rbox(0.16, 0.07, 0.1, 0.025), M.black, 0.035, -0.195, 0);
      });
      add(g, lathe([[0, 0.19], [0.2, 0.19], [0.15, 0.4], [0.14, 0.48], [0.07, 0.54], [0, 0.54]]), t.main);
      add(g, torus(0.165, 0.025), M.woodLight, 0, 0.33, 0, Math.PI / 2);
      face(g, 0, 0.67, 0.14);
      add(g, lathe([[0.19, 0], [0.13, 0.04], [0.06, 0.13], [0, 0.16]]), t.dark, 0, 0.765, 0);
      add(g, ball(0.045), M.gold, 0, 0.91, 0);
      add(g, capsule(0.045, 0.12), t.main, 0.06, 0.41, -0.19, 0, 0, 1);
      add(g, ball(0.05), M.skin, 0.16, 0.37, -0.22);
      add(g, cyl(0.022, 0.022, 0.96), M.wood, 0.14, 0.54, -0.24);
      add(g, cone(0.065, 0.2, 8), M.steel, 0.14, 1.11, -0.24);
      add(g, ball(0.055), t.light, 0.14, 0.99, -0.24);
      add(g, cyl(0.12, 0.12, 0.05), M.woodLight, 0.08, 0.34, 0.2, Math.PI / 2, 0, 0);
      add(g, torus(0.12, 0.02), M.gold, 0.08, 0.34, 0.228);
      add(g, ball(0.04), M.gold, 0.08, 0.34, 0.235);
    }
  };

  // Merge a group's own meshes by material and give each merged mesh an outline.
  function bake(g) {
    const byMat = new Map();
    [...g.children].forEach(child => {
      if (!child.isMesh) { bake(child); return; }
      child.updateMatrix();
      let geo = child.geometry.clone().applyMatrix4(child.matrix);
      if (geo.index) geo = geo.toNonIndexed();
      if (!byMat.has(child.material)) byMat.set(child.material, []);
      byMat.get(child.material).push(geo);
      g.remove(child);
    });
    byMat.forEach((geos, material) => {
      const merged = new THREE.BufferGeometry();
      ['position', 'normal'].forEach(key => {
        const size = geos.reduce((n, geo) => n + geo.attributes[key].array.length, 0);
        const data = new Float32Array(size);
        let offset = 0;
        geos.forEach(geo => { data.set(geo.attributes[key].array, offset); offset += geo.attributes[key].array.length; });
        merged.setAttribute(key, new THREE.BufferAttribute(data, 3));
      });
      const mesh = new THREE.Mesh(merged, material);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      g.add(mesh, new THREE.Mesh(merged, outlineMat));
    });
  }

  const cache = new Map();
  function model(type, color) {
    const key = type + color;
    if (!cache.has(key)) {
      const g = new THREE.Group();
      BUILD[type](g, TEAM[color]);
      bake(g);
      cache.set(key, g);
    }
    return cache.get(key).clone(true);
  }

  return { model };
};
