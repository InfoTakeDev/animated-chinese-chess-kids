// Move and capture choreography. Every piece type has 3 ways to travel and 3 ways
// to capture; the same one is never used twice in a row for a type.
window.createAnimations = function createAnimations(stage, gsap) {
  const { THREE, mesh, materials, teamMat } = stage;
  const UP = new THREE.Vector3(0, 1, 0);
  const TAU = Math.PI * 2;
  const TEMPO = 0.85;                          // playback speed: a touch slower reads better
  const BIG = { squash: 1.6, lean: 1.5 };      // how much the body language is exaggerated

  // ---------- building blocks (all take the context `a` and a timeline time) ----------
  const glide = (a, p, dur, at, ease = 'power2.inOut') =>
    a.tl.to(a.obj.position, { x: p.x, z: p.z, duration: dur, ease }, at);

  function hop(a, p, height, dur, at, obj = a.obj) {
    // Jumps are exaggerated; cannon shells keep their true arc.
    if (obj === a.obj) height *= a.victim ? 1.15 : 1.6;
    a.tl.to(obj.position, { x: p.x, z: p.z, duration: dur, ease: 'none' }, at);
    a.tl.to(obj.position, { y: height, duration: dur / 2, ease: 'power2.out' }, at);
    a.tl.to(obj.position, { y: 0, duration: dur / 2, ease: 'power2.in' }, at + dur / 2);
  }

  // Squash/stretch the token, then spring back.
  const squash = (a, sx, sy, at, dur = 0.09, obj = a.obj) =>
    a.tl.to(obj.userData.body.scale, {
      x: 1 + (sx - 1) * BIG.squash, y: Math.max(0.3, 1 + (sy - 1) * BIG.squash), z: 1 + (sx - 1) * BIG.squash,
      duration: dur * 1.4, yoyo: true, repeat: 1, ease: 'power1.out'
    }, at);

  // Tip the token toward `dir` (negative angle leans back).
  function lean(a, angle, dur, at, dir = a.dir) {
    const axis = new THREE.Vector3().crossVectors(UP, dir).normalize();
    const state = a.leanState;
    if (Math.abs(angle) < 3) angle *= BIG.lean;   // leave full somersaults alone
    a.tl.to(state, {
      v: angle, duration: dur, ease: 'power2.out',
      onUpdate: () => a.body.quaternion.setFromAxisAngle(axis, state.v)
    }, at);
  }

  const spin = (a, turns, dur, at, ease = 'power2.inOut') =>
    a.tl.fromTo(a.body.rotation, { y: 0 }, { y: TAU * turns, duration: dur, ease, immediateRender: false }, at);

  const call = (a, at, fn) => a.tl.call(fn, null, at);
  const dust = (p, extra = {}) => stage.burst(p, { colors: [0xd9b98a, 0xc9a06a, 0xeee0c4], puff: true, count: 12, spread: 1, up: 0.5, size: 1.4, ...extra });
  const sparkle = (p, colors = [0xfff3a0, 0xfacc15, 0xffffff]) => stage.burst(p, { colors, count: 22, spread: 1.2, size: 1.3 });
  const ring = (a, at, p, color, radius, dur) => call(a, at, () => stage.shockwave(p, color, radius, dur));
  const trail = (a, at, dur, make, n = 8) => {
    for (let i = 0; i < n; i++) call(a, at + (dur * i) / n, () => make(a.obj.position.clone()));
  };

  // A spot `d` units before (positive) or past (negative) the destination.
  const short = (a, d) => a.to.clone().addScaledVector(a.dir, -d);
  const side = a => new THREE.Vector3(-a.dir.z, 0, a.dir.x);

  // Temporary weapon; removed when the animation ends.
  function prop(a, build, at, life) {
    const g = new THREE.Group();
    build(g);
    g.visible = false;
    stage.addFx(g);
    a.props.push(g);
    call(a, at, () => { g.visible = true; });
    call(a, at + life, () => { g.visible = false; });
    return g;
  }

  // ---------- how the loser leaves ----------
  const DEATHS = {
    fly(tl, v, dir, at) {
      tl.to(v.position, { x: v.position.x + dir.x * 4.5, z: v.position.z + dir.z * 4.5, duration: 0.6, ease: 'power1.out' }, at);
      tl.to(v.position, { y: 2.6, duration: 0.6, ease: 'power2.out' }, at);
      tl.to(v.rotation, { x: 9, z: 7, duration: 0.55, ease: 'none' }, at);
      tl.to(v.scale, { x: 0.01, y: 0.01, z: 0.01, duration: 0.2 }, at + 0.45);
    },
    flatten(tl, v, dir, at) {
      tl.to(v.scale, { x: 1.5, y: 0.08, z: 1.5, duration: 0.08 }, at);
      tl.to(v.scale, { x: 0.01, y: 0.01, z: 0.01, duration: 0.22, ease: 'back.in(2)' }, at + 0.28);
    },
    shatter(tl, v, dir, at) {
      const p = v.position.clone();
      tl.call(() => {
        v.visible = false;
        stage.burst(p, { colors: [0xffd36b, 0xffffff, teamMat[v.userData.color].color.getHex()], count: 44, spread: 2.2, up: 1.9, size: 2.4 });
      }, null, at);
    },
    balloon(tl, v, dir, at) {
      tl.to(v.position, { y: 3.6, duration: 0.55, ease: 'power1.in' }, at);
      tl.to(v.rotation, { y: 8, z: 0.6, duration: 0.55 }, at);
      tl.to(v.scale, { x: 0.01, y: 0.01, z: 0.01, duration: 0.2 }, at + 0.36);
    },
    whirl(tl, v, dir, at) {
      tl.to(v.rotation, { y: 18, duration: 0.5, ease: 'power2.in' }, at);
      tl.to(v.scale, { x: 0.01, y: 0.01, z: 0.01, duration: 0.5, ease: 'power2.in' }, at);
      tl.to(v.position, { y: 0.8, duration: 0.25, yoyo: true, repeat: 1 }, at);
    },
    poof(tl, v, dir, at) {
      const p = v.position.clone();
      tl.to(v.scale, { x: 1.35, y: 1.35, z: 1.35, duration: 0.12 }, at);
      tl.call(() => {
        v.visible = false;
        stage.burst(p, { colors: [0xffffff, 0xe2e8f0, 0xcbd5e1], puff: true, count: 14, spread: 0.9, up: 0.9, size: 2 });
      }, null, at + 0.12);
    }
  };

  // The moment of contact: callback, sparks, shake, then the victim's exit.
  function hit(a, at, death, { strength = 0.18, color = 0xffffff } = {}) {
    a.hitAt = at;
    const flash = stage.fxMesh(new THREE.SphereGeometry(0.4, 20, 14), color, 0);
    flash.position.copy(a.to).setY(0.6);
    a.props.push(flash);
    a.tl.set(flash.material, { opacity: 0.85 }, at);
    a.tl.to(flash.scale, { x: 3, y: 3, z: 3, duration: 0.18, ease: 'power2.out' }, at);
    a.tl.to(flash.material, { opacity: 0, duration: 0.18 }, at + 0.01);
    call(a, at, () => {
      a.onImpact();
      stage.shake(strength * 1.5);
      stage.shockwave(a.to, color, 2.2, 0.55);
      stage.shockwave(a.to, 0xffffff, 1.3, 0.35);
      stage.burst(a.to, { count: 26, spread: 1.6, up: 1.4, size: 1.6 });
      // Brief slow motion so the blow lands.
      a.tl.timeScale(TEMPO * 0.35);
      a.run.slow = gsap.delayedCall(0.3, () => a.tl.timeScale(TEMPO));
    });
    DEATHS[death](a.tl, a.victim, a.dir.clone(), at);
  }

  // ---------- choreography ----------
  // move: must end on a.to. capture: must call hit() and end on a.to.
  const SHOWS = {
    // 帥 / 將
    G: {
      move: {
        royalStride(a) {
          const mid = a.from.clone().lerp(a.to, 0.5);
          hop(a, mid, 0.35, 0.24, 0);
          hop(a, a.to, 0.35, 0.24, 0.26);
          lean(a, 0.18, 0.24, 0); lean(a, -0.12, 0.24, 0.25); lean(a, 0, 0.12, 0.5);
        },
        levitate(a) {
          a.tl.to(a.obj.position, { y: 0.9, duration: 0.2, ease: 'power2.out' }, 0);
          glide(a, a.to, 0.3, 0.16);
          spin(a, 1, 0.6, 0);
          a.tl.to(a.obj.position, { y: 0, duration: 0.18, ease: 'power3.in' }, 0.46);
          ring(a, 0.64, a.to, 0xfacc15, 1.2);
        },
        teleport(a) {
          call(a, 0, () => sparkle(a.from));
          a.tl.to(a.obj.scale, { x: 0.02, y: 1.8, z: 0.02, duration: 0.2, ease: 'power2.in' }, 0);
          a.tl.set(a.obj.position, { x: a.to.x, z: a.to.z }, 0.22);
          a.tl.to(a.obj.scale, { x: 1, y: 1, z: 1, duration: 0.28, ease: 'back.out(2)' }, 0.24);
          call(a, 0.24, () => sparkle(a.to));
        }
      },
      capture: {
        '天子重踏!'(a) {
          hop(a, a.to, 2.4, 0.6, 0);
          a.tl.to(a.body.scale, { x: 1.3, y: 1.3, z: 1.3, duration: 0.3 }, 0);
          a.tl.to(a.body.scale, { x: 1, y: 1, z: 1, duration: 0.25 }, 0.35);
          hit(a, 0.6, 'flatten', { strength: 0.35, color: 0xfacc15 });
          squash(a, 1.3, 0.7, 0.6);
        },
        '尚方寶劍!'(a) {
          glide(a, short(a, 0.85), 0.25, 0);
          const sword = prop(a, g => {
            mesh(new THREE.BoxGeometry(0.1, 1.1, 0.04), materials.gold, 0, 0.7, 0, g);
            mesh(new THREE.BoxGeometry(0.34, 0.07, 0.08), materials.gold, 0, 0.16, 0, g);
            mesh(new THREE.ConeGeometry(0.07, 0.2, 4), materials.gold, 0, 1.34, 0, g);
          }, 0.2, 0.55);
          sword.position.copy(short(a, 0.7)).setY(0.3);
          const axis = new THREE.Vector3().crossVectors(UP, a.dir).normalize();
          const s = { v: -1 };
          const swing = () => sword.quaternion.setFromAxisAngle(axis, s.v);
          swing();
          a.tl.to(s, { v: 1.9, duration: 0.22, ease: 'power3.in', onUpdate: swing }, 0.3);
          lean(a, -0.25, 0.18, 0.25); lean(a, 0.3, 0.1, 0.43);
          hit(a, 0.5, 'fly', { color: 0xfacc15 });
          lean(a, 0, 0.15, 0.6);
          glide(a, a.to, 0.25, 0.72);
        },
        '皇冠光柱!'(a) {
          spin(a, 3, 0.65, 0, 'power1.in');
          a.tl.to(a.obj.position, { y: 0.7, duration: 0.4 }, 0);
          const beam = stage.fxMesh(new THREE.CylinderGeometry(0.55, 0.55, 5, 24, 1, true), 0xffe27a, 0);
          beam.position.copy(a.to).setY(2.5);
          a.props.push(beam);
          a.tl.to(beam.material, { opacity: 0.7, duration: 0.15 }, 0.3);
          a.tl.to(beam.material, { opacity: 0, duration: 0.3 }, 0.75);
          hit(a, 0.45, 'balloon', { strength: 0.12, color: 0xffe27a });
          hop(a, a.to, 1.1, 0.35, 0.65);
        }
      }
    },

    // 仕 / 士
    A: {
      move: {
        barrelRoll(a) {
          hop(a, a.to, 0.9, 0.55, 0);
          a.tl.fromTo(a.body.rotation, { z: 0 }, { z: -TAU, duration: 0.55, ease: 'power1.inOut', immediateRender: false }, 0);
          squash(a, 1.2, 0.8, 0.55);
        },
        shieldGlide(a) {
          lean(a, 0.35, 0.15, 0);
          glide(a, a.to, 0.4, 0.1, 'power3.inOut');
          trail(a, 0.1, 0.4, p => stage.burst(p, { colors: [0x93c5fd, 0xffffff], count: 3, spread: 0.25, up: 0.3 }));
          lean(a, 0, 0.2, 0.48);
        },
        spinHop(a) {
          hop(a, a.to, 0.7, 0.5, 0);
          spin(a, 2, 0.5, 0);
          call(a, 0.5, () => dust(a.to));
        }
      },
      capture: {
        '盾牌衝撞!'(a) {
          glide(a, a.from.clone().addScaledVector(a.dir, -0.35), 0.2, 0);
          lean(a, -0.3, 0.2, 0);
          lean(a, 0.4, 0.08, 0.25);
          glide(a, short(a, 0.45), 0.18, 0.27, 'power4.in');
          hit(a, 0.45, 'fly', { strength: 0.25, color: 0x60a5fa });
          lean(a, 0, 0.2, 0.55);
          glide(a, a.to, 0.25, 0.6);
        },
        '雙刀十字斬!'(a) {
          glide(a, short(a, 0.8), 0.25, 0);
          [1, -1].forEach((s, i) => {
            const blade = stage.fxMesh(new THREE.BoxGeometry(1.5, 0.06, 0.14), 0xffffff, 1);
            blade.position.copy(a.to).setY(0.75);
            blade.rotation.set(0, 0, s * 0.75);
            blade.scale.x = 0.01;
            a.props.push(blade);
            a.tl.to(blade.scale, { x: 1.3, duration: 0.09 }, 0.3 + i * 0.16);
            a.tl.to(blade.material, { opacity: 0, duration: 0.25 }, 0.45 + i * 0.16);
            call(a, 0.3 + i * 0.16, () => stage.shake(0.08));
          });
          spin(a, 2, 0.4, 0.25);
          hit(a, 0.62, 'shatter');
          hop(a, a.to, 0.5, 0.28, 0.75);
        },
        '旋風護衛!'(a) {
          const s = { v: 0 };
          const start = Math.atan2(-a.dir.z, -a.dir.x);
          glide(a, short(a, 0.8), 0.18, 0);
          a.tl.to(s, {
            v: TAU * 2, duration: 0.6, ease: 'power1.in',
            onUpdate: () => a.obj.position.set(a.to.x + Math.cos(start + s.v) * 0.8, 0.15, a.to.z + Math.sin(start + s.v) * 0.8)
          }, 0.18);
          trail(a, 0.2, 0.55, p => stage.burst(p, { colors: [0xbae6fd, 0xffffff], count: 3, spread: 0.3, up: 0.5 }), 12);
          hit(a, 0.65, 'whirl', { color: 0xbae6fd });
          hop(a, a.to, 0.5, 0.25, 0.8);
        }
      }
    },

    // 相 / 象
    E: {
      move: {
        bigLeap(a) {
          squash(a, 1.2, 0.75, 0);
          hop(a, a.to, 1.6, 0.5, 0.12);
          call(a, 0.62, () => { stage.shake(0.1); dust(a.to, { count: 12 }); });
          squash(a, 1.3, 0.7, 0.62);
        },
        heavyStomps(a) {
          for (let i = 1; i <= 3; i++) {
            const p = a.from.clone().lerp(a.to, i / 3);
            const t = (i - 1) * 0.22;
            hop(a, p, 0.3, 0.2, t);
            call(a, t + 0.2, () => { stage.shake(0.06); dust(p, { count: 5 }); });
            a.tl.to(a.body.rotation, { z: i % 2 ? 0.18 : -0.18, duration: 0.11, yoyo: true, repeat: 1 }, t);
          }
        },
        somersault(a) {
          hop(a, a.to, 1.3, 0.55, 0);
          lean(a, TAU, 0.55, 0);
          call(a, 0.55, () => dust(a.to));
        }
      },
      capture: {
        '泰山壓頂!'(a) {
          squash(a, 1.3, 0.65, 0, 0.11);
          hop(a, a.to, 2.8, 0.65, 0.16);
          a.tl.to(a.body.scale, { x: 1.35, y: 1.35, z: 1.35, duration: 0.3 }, 0.25);
          a.tl.to(a.body.scale, { x: 1, y: 1, z: 1, duration: 0.2 }, 0.82);
          hit(a, 0.81, 'flatten', { strength: 0.4, color: 0xd9b98a });
          call(a, 0.81, () => dust(a.to, { count: 18, spread: 1.5 }));
        },
        '長鼻橫掃!'(a) {
          glide(a, short(a, 0.8), 0.25, 0);
          a.tl.to(a.body.rotation, { y: -1.3, duration: 0.18 }, 0.22);
          a.tl.to(a.body.rotation, { y: 2.2, duration: 0.14, ease: 'power3.in' }, 0.42);
          a.tl.to(a.figure.scale, { x: 1.3, y: 1.3, z: 1.3, duration: 0.2, ease: 'back.out(2)' }, 0.2);
          swingTrunk(a, 1.1, 0.4);
          hit(a, 0.52, 'fly', { strength: 0.25 });
          a.tl.to(a.body.rotation, { y: 0, duration: 0.25 }, 0.65);
          a.tl.to(a.figure.scale, { x: 1, y: 1, z: 1, duration: 0.2 }, 0.65);
          glide(a, a.to, 0.25, 0.75);
        },
        '噴水大砲!'(a) {
          glide(a, short(a, 1.3), 0.25, 0);
          lean(a, -0.25, 0.15, 0.2);
          swingTrunk(a, 1.3, 0.2, 0.4);
          a.tl.to(a.figure.scale, { x: 1.2, y: 1.2, z: 1.2, duration: 0.15, yoyo: true, repeat: 1, repeatDelay: 0.4 }, 0.2);
          for (let i = 0; i < 26; i++) {
            const t = 0.32 + i * 0.014;
            const drop = stage.fxMesh(new THREE.SphereGeometry(0.075, 8, 8), i % 3 ? 0x38bdf8 : 0xbae6fd, 0.9);
            drop.visible = false;
            a.props.push(drop);
            const start = short(a, 1.1).setY(0.55);
            drop.position.copy(start);
            const jitter = (Math.random() - 0.5) * 0.35;
            call(a, t, () => { drop.visible = true; });
            a.tl.to(drop.position, { x: a.to.x + jitter, z: a.to.z + jitter, duration: 0.22, ease: 'none' }, t);
            a.tl.to(drop.position, { y: 1.1, duration: 0.11, yoyo: true, repeat: 1 }, t);
            call(a, t + 0.22, () => { drop.visible = false; });
          }
          hit(a, 0.62, 'balloon', { strength: 0.1, color: 0x38bdf8 });
          lean(a, 0, 0.15, 0.75);
          hop(a, a.to, 0.6, 0.3, 0.82);
        }
      }
    },

    // 傌 / 馬 — follows the L shape
    H: {
      move: {
        gallop(a) {
          const pts = [a.from.clone().lerp(a.corner, 0.5), a.corner, a.corner.clone().lerp(a.to, 0.5), a.to];
          pts.forEach((p, i) => {
            hop(a, p, 0.45, 0.17, i * 0.17);
            a.tl.to(a.body.rotation, { x: -0.25, duration: 0.085, yoyo: true, repeat: 1 }, i * 0.17);
            call(a, (i + 1) * 0.17, () => dust(p, { count: 3, spread: 0.35 }));
          });
        },
        twoLeaps(a) {
          hop(a, a.corner, 0.9, 0.3, 0);
          squash(a, 1.2, 0.8, 0.3, 0.05);
          hop(a, a.to, 1.2, 0.32, 0.38);
          call(a, 0.7, () => dust(a.to));
        },
        rearAndFly(a) {
          lean(a, -0.55, 0.18, 0);
          lean(a, 0.25, 0.3, 0.24);
          hop(a, a.to, 1.9, 0.48, 0.22);
          lean(a, 0, 0.12, 0.66);
          call(a, 0.7, () => { stage.shake(0.07); dust(a.to); });
        }
      },
      capture: {
        '連環踏蹄!'(a) {
          hop(a, a.corner, 0.6, 0.22, 0);
          hop(a, a.to, 1.6, 0.35, 0.24);
          call(a, 0.59, () => stage.shake(0.15));
          squash(a, 1.1, 0.5, 0.59, 0.07, a.victim);
          a.tl.to(a.obj.position, { y: 1.1, duration: 0.14, yoyo: true, repeat: 1, ease: 'power2.out' }, 0.62);
          hit(a, 0.9, 'flatten', { strength: 0.3 });
        },
        '神龍擺尾!'(a) {
          hop(a, short(a, 0.8), 0.8, 0.35, 0);
          a.tl.to(a.body.rotation, { y: Math.PI, duration: 0.18 }, 0.36); // turn its back
          const kick = { x: a.dir.x * 0.45, y: 0.25, z: a.dir.z * 0.45 };
          a.tl.to(a.body.position, { ...kick, duration: 0.1, yoyo: true, repeat: 1, ease: 'power3.in' }, 0.6);
          hit(a, 0.7, 'fly', { strength: 0.28 });
          a.tl.to(a.body.rotation, { y: TAU, duration: 0.22 }, 0.82);
          hop(a, a.to, 0.6, 0.3, 0.84);
        },
        '飛馬衝鋒!'(a) {
          glide(a, a.from.clone().addScaledVector(a.dir, -0.4), 0.2, 0);
          lean(a, -0.4, 0.2, 0);
          hop(a, a.to, 2, 0.55, 0.24);
          lean(a, TAU, 0.55, 0.24);
          trail(a, 0.24, 0.5, p => sparkle(p, [0xfde68a, 0xffffff]), 7);
          hit(a, 0.77, 'whirl', { strength: 0.25 });
          squash(a, 1.25, 0.75, 0.79);
        }
      }
    },

    // 俥 / 車
    R: {
      move: {
        drift(a) {
          roll(a, 0, 0.55);
          a.tl.to(a.body.rotation, { y: 0.45, duration: 0.2, yoyo: true, repeat: 1 }, 0.25);
          glide(a, short(a, -0.18), 0.45, 0, 'power3.inOut');
          glide(a, a.to, 0.14, 0.45);
          trail(a, 0.05, 0.45, p => dust(p, { count: 3, spread: 0.3 }));
        },
        wheelie(a) {
          lean(a, -0.5, 0.15, 0);
          roll(a, 0.1, 0.45);
          glide(a, a.to, 0.45, 0.1, 'power1.inOut');
          lean(a, 0, 0.15, 0.55);
          squash(a, 1.15, 0.85, 0.68);
        },
        turbo(a) {
          roll(a, 0, 0.3);
          a.tl.to(a.body.position, { x: 0.05, duration: 0.03, yoyo: true, repeat: 7 }, 0);
          call(a, 0.05, () => dust(a.from, { colors: [0x94a3b8, 0xe2e8f0] }));
          lean(a, 0.3, 0.08, 0.24);
          glide(a, a.to, 0.2, 0.26, 'expo.in');
          trail(a, 0.3, 0.16, p => stage.burst(p, { colors: [0xf97316, 0xfacc15], count: 4, spread: 0.3, up: 0.3 }), 6);
          lean(a, 0, 0.2, 0.46);
          call(a, 0.46, () => stage.shake(0.08));
        }
      },
      capture: {
        '戰車衝撞!'(a) {
          glide(a, a.from.clone().addScaledVector(a.dir, -0.5), 0.25, 0);
          roll(a, 0, 0.8);
          call(a, 0.25, () => dust(a.obj.position));
          lean(a, 0.25, 0.1, 0.28);
          glide(a, short(a, 0.5), 0.28, 0.3, 'power4.in');
          hit(a, 0.58, 'fly', { strength: 0.35, color: 0xf97316 });
          lean(a, -0.25, 0.1, 0.58); lean(a, 0, 0.2, 0.7);
          glide(a, a.to, 0.25, 0.7);
        },
        '陀螺鑽!'(a) {
          spin(a, 7, 0.85, 0, 'power2.inOut');
          glide(a, a.to, 0.45, 0.25, 'power3.in');
          trail(a, 0.15, 0.6, p => stage.burst(p, { colors: [0xfacc15, 0xf97316], count: 3, spread: 0.5, up: 0.3 }), 10);
          hit(a, 0.68, 'shatter', { strength: 0.3 });
        },
        '輾壓前進!'(a) {
          roll(a, 0, 0.95);
          a.tl.to(a.body.scale, { x: 1.25, y: 1.25, z: 1.25, duration: 0.25, ease: 'back.out(2)' }, 0);
          glide(a, short(a, 0.9), 0.3, 0);
          hop(a, a.to, 0.45, 0.45, 0.35);
          hit(a, 0.62, 'flatten', { strength: 0.3 });
          a.tl.to(a.body.scale, { x: 1, y: 1, z: 1, duration: 0.2 }, 0.85);
        }
      }
    },

    // 炮 / 砲
    C: {
      move: {
        recoilRoll(a) {
          lean(a, -0.3, 0.1, 0);
          call(a, 0.05, () => dust(a.from, { colors: [0x94a3b8, 0xcbd5e1] }));
          roll(a, 0.1, 0.45);
          glide(a, a.to, 0.45, 0.1, 'back.out(1.4)');
          lean(a, 0, 0.2, 0.3);
        },
        bouncing(a) {
          [0.7, 0.45, 0.25].forEach((h, i) => {
            const p = a.from.clone().lerp(a.to, (i + 1) / 3);
            const t = [0, 0.3, 0.55][i];
            hop(a, p, h, [0.28, 0.23, 0.18][i], t);
            squash(a, 1.15, 0.82, t + [0.27, 0.22, 0.17][i], 0.03);
          });
        },
        rocket(a) {
          squash(a, 1.2, 0.7, 0, 0.1);
          hop(a, a.to, 1.8, 0.5, 0.18);
          trail(a, 0.18, 0.5, p => stage.burst(p, { colors: [0xf97316, 0xfacc15, 0x94a3b8], puff: true, count: 3, spread: 0.2, up: 0.1 }), 9);
          call(a, 0.68, () => dust(a.to));
        }
      },
      capture: {
        '烈焰炮彈!'(a) {
          shoot(a, 0.25, 0.42, 0.2, 2.2);
          hit(a, 0.67, 'fly', { strength: 0.35, color: 0xf97316 });
          hop(a, a.to, 1.4, 0.4, 0.8);
        },
        '三連發!'(a) {
          [0, 1, 2].forEach(i => {
            shoot(a, 0.15 + i * 0.16, 0.34, 0.13, 1.1 + i * 0.5);
            if (i < 2) call(a, 0.49 + i * 0.16, () => { stage.shake(0.12); sparkle(a.to, [0xf97316, 0xfacc15]); });
          });
          hit(a, 0.81, 'shatter', { strength: 0.35, color: 0xf97316 });
          hop(a, a.to, 0.8, 0.35, 0.9);
        },
        '人體大砲!'(a) {
          squash(a, 1.35, 0.55, 0, 0.18);
          call(a, 0.34, () => { dust(a.from, { count: 14, size: 1.5 }); stage.shake(0.15); });
          hop(a, a.to, 2.4, 0.55, 0.34);
          spin(a, 3, 0.55, 0.34, 'none');
          trail(a, 0.34, 0.55, p => stage.burst(p, { colors: [0xf97316, 0xfacc15, 0xef4444], count: 4, spread: 0.3, up: 0.1 }), 10);
          hit(a, 0.89, 'poof', { strength: 0.4, color: 0xef4444 });
          squash(a, 1.3, 0.7, 0.89);
        }
      }
    },

    // 兵 / 卒
    S: {
      move: {
        march(a) {
          for (let i = 0; i < 4; i++) {
            const p = a.from.clone().lerp(a.to, (i + 1) / 4);
            hop(a, p, 0.16, 0.15, i * 0.15);
            a.tl.to(a.body.rotation, { z: i % 2 ? 0.22 : -0.22, duration: 0.075, yoyo: true, repeat: 1 }, i * 0.15);
          }
        },
        happyHop(a) {
          hop(a, a.to, 0.85, 0.45, 0);
          spin(a, 1, 0.45, 0);
          squash(a, 1.25, 0.75, 0.45);
        },
        chargeDash(a) {
          glide(a, a.from.clone().addScaledVector(a.dir, -0.15), 0.15, 0);
          lean(a, 0.45, 0.15, 0.05);
          glide(a, a.to, 0.28, 0.2, 'back.out(2)');
          trail(a, 0.2, 0.2, p => dust(p, { count: 3, spread: 0.25 }), 4);
          lean(a, 0, 0.18, 0.45);
        }
      },
      capture: {
        '長槍突刺!'(a) {
          glide(a, short(a, 1.05), 0.2, 0);
          const spear = prop(a, g => {
            const shaft = mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.1), materials.dark, 0, 0, 0, g);
            shaft.rotation.x = Math.PI / 2;
            const tip = mesh(new THREE.ConeGeometry(0.11, 0.3, 8), materials.steel, 0, 0, 0.68, g);
            tip.rotation.x = Math.PI / 2;
          }, 0.2, 0.6);
          spear.position.copy(short(a, 1.1)).setY(0.45);
          spear.lookAt(a.to.clone().setY(0.45));
          const poke = short(a, 0.6);
          a.tl.to(spear.position, { x: poke.x, z: poke.z, duration: 0.09, yoyo: true, repeat: 3, ease: 'power2.in' }, 0.28);
          call(a, 0.37, () => stage.shake(0.08));
          hit(a, 0.55, 'fly');
          hop(a, a.to, 0.6, 0.3, 0.75);
        },
        '跳斬!'(a) {
          lean(a, -0.25, 0.12, 0);
          hop(a, a.to, 1.7, 0.55, 0.12);
          lean(a, 0.6, 0.15, 0.45);
          hit(a, 0.66, 'shatter', { strength: 0.22 });
          lean(a, 0, 0.18, 0.7);
        },
        '迴旋踢!'(a) {
          glide(a, short(a, 0.75), 0.28, 0, 'power3.in');
          a.tl.to(a.obj.position, { y: 0.45, duration: 0.18, yoyo: true, repeat: 1 }, 0.26);
          spin(a, 2, 0.36, 0.26);
          hit(a, 0.46, 'whirl');
          hop(a, a.to, 0.4, 0.25, 0.72);
        }
      }
    }
  };

  // Moving parts of the model.
  function swingTrunk(a, angle, at, hold = 0) {
    a.parts.trunk.forEach(tr => a.tl.to(tr.rotation, { z: angle, duration: 0.12, yoyo: true, repeat: 1, repeatDelay: hold }, at));
  }

  // Legs trot while the piece travels.
  function walk(a, dur) {
    const step = 0.09;
    const repeat = Math.max(1, Math.round(dur / step / 2) * 2 - 1);
    a.parts.leg.forEach((leg, i) => {
      const dir = i === 0 || i === 3 ? 1 : -1;
      a.tl.fromTo(leg.rotation, { z: -0.8 * dir }, { z: 0.8 * dir, duration: step, ease: 'sine.inOut', yoyo: true, repeat, immediateRender: false }, 0);
      a.tl.to(leg.rotation, { z: 0, duration: 0.08 }, step * (repeat + 1));
    });
  }

  function roll(a, at, dur) {
    a.parts.wheel.forEach(w => {
      a.tl.fromTo(w.rotation, { z: 0 }, { z: -TAU * 3, duration: dur, ease: 'power1.inOut', immediateRender: false }, at);
    });
  }

  // Cannon fires a glowing ball in an arc; it lands at `at + dur`.
  function shoot(a, at, dur, size, height) {
    const shell = stage.fxMesh(new THREE.SphereGeometry(size, 12, 12), 0xf97316, 1);
    shell.position.copy(a.from).setY(0.5);
    shell.visible = false;
    a.props.push(shell);
    squash(a, 1.2, 0.8, at, 0.05);
    call(a, at, () => { shell.visible = true; a.onShot(); });
    hop(a, a.to, height, dur, at, shell);
    for (let i = 1; i < 7; i++) {
      call(a, at + (dur * i) / 7, () => stage.burst(shell.position.clone(), { colors: [0xfacc15, 0xef4444], count: 2, spread: 0.15, up: 0.1, size: 0.8 }));
    }
    call(a, at + dur, () => { shell.visible = false; });
  }

  // Close-up for captures: frame both fighters, push in on the blow, then pull back.
  function closeUp(a, length) {
    const cine = stage.cine;
    const span = a.from.distanceTo(a.to);
    const mid = a.from.clone().lerp(a.to, 0.5);
    const hitAt = a.hitAt;
    Object.assign(cine, {
      k: 0, x: mid.x, z: mid.z, follow: a.obj,
      dist: Math.min(15, 7 + span * 1.2),
      // swing round to see it side-on
      az: Math.abs(a.dir.z) * (a.to.x > 0 ? -0.6 : 0.6) * (stage.seat.viewer === 'black' ? -1 : 1)
    });
    stage.cineTags(false);
    const zoomIn = Math.min(0.3, hitAt * 0.7);
    a.tl.to(cine, { k: 1, duration: zoomIn, ease: 'power2.inOut' }, 0);
    a.tl.to(cine, { x: a.to.x, z: a.to.z, dist: 6.6, duration: Math.max(0.12, hitAt - zoomIn * 0.5), ease: 'power2.inOut' }, zoomIn * 0.5);
    a.tl.to(cine, { k: 0, duration: 0.35, ease: 'power2.inOut' }, Math.max(length, hitAt + 0.45));
  }

  // ---------- player ----------
  const lastPick = {};
  function pick(type, kind) {
    const names = Object.keys(SHOWS[type][kind]);
    const options = names.filter(n => n !== lastPick[type + kind]);
    const name = options[Math.floor(Math.random() * options.length)];
    lastPick[type + kind] = name;
    return name;
  }

  let current = null;

  function cleanup(run) {
    run.props.forEach(p => {
      p.traverse(o => o.userData.own && o.geometry.dispose());
      stage.removeFx(p);
    });
    run.props.length = 0;
  }

  function cancel() {
    if (!current) return;
    current.tl.kill();
    current.slow?.kill();
    stage.resetCine();
    cleanup(current);
    current = null;
  }

  // Resolves once the piece has arrived. `variant` forces a specific show (testing).
  function play({ id, victimId = null, from, to, onImpact = () => {}, onShot = () => {}, variant }) {
    cancel();
    const obj = stage.pieces.get(id);
    const victim = victimId === null ? null : stage.pieces.get(victimId);
    const { type, body, figure, hero, parts, yaw } = obj.userData;
    const kind = victim ? 'capture' : 'move';
    const name = variant || pick(type, kind);

    stage.resetPose(obj);
    const start = stage.cellPos(from.r, from.c);
    const end = stage.cellPos(to.r, to.c);
    obj.position.copy(start);
    const corner = stage.cellPos(
      Math.abs(to.r - from.r) === 2 ? from.r + (to.r - from.r) / 2 : from.r,
      Math.abs(to.c - from.c) === 2 ? from.c + (to.c - from.c) / 2 : from.c
    );

    return new Promise(resolve => {
      const run = { props: [] };
      run.tl = gsap.timeline({
        onComplete: () => {
          run.slow?.kill();
          cleanup(run);
          stage.resetCine();
          stage.resetPose(obj);
          obj.position.copy(end);
          if (victim) victim.visible = false;
          current = null;
          resolve(name);
        }
      });
      current = run;
      const a = {
        run, tl: run.tl, props: run.props, obj, body, figure, hero, parts, victim,
        from: start, to: end, corner,
        dir: end.clone().sub(start).setY(0).normalize(),
        leanState: { v: 0 },
        onImpact: () => onImpact(name),
        onShot
      };
      SHOWS[type][kind][name](a);

      // Turn to face where it is going, then settle back into the showcase pose.
      const length = run.tl.duration();
      const heading = Math.atan2(-a.dir.z, a.dir.x);
      const turn = Math.atan2(Math.sin(heading - yaw), Math.cos(heading - yaw));
      run.tl.to(hero.rotation, { y: yaw + turn, duration: 0.14, ease: 'power2.out' }, 0);
      run.tl.to(hero.rotation, { y: yaw, duration: 0.16 }, Math.max(0.2, length - 0.1));
      walk(a, length - 0.2);
      // The mover swells while in action, and lands with a thud after an ordinary move.
      run.tl.to(hero.scale, { x: 1.22, y: 1.22, z: 1.22, duration: 0.16, ease: 'back.out(2)' }, 0);
      run.tl.to(hero.scale, { x: 1, y: 1, z: 1, duration: 0.16 }, Math.max(0.2, length - 0.12));
      if (victim) {
        closeUp(a, length);
      } else {
        const tint = [teamMat[obj.userData.color].color.getHex(), 0xffffff];
        trail(a, 0.04, length - 0.1, p => stage.burst(p, { colors: tint, count: 4, spread: 0.35, up: 0.35, size: 1.3 }), 10);
        call(a, length - 0.02, () => { stage.shockwave(a.to, tint[0], 1.6, 0.4); dust(a.to); stage.shake(0.07); });
      }
      run.tl.timeScale(TEMPO);
    });
  }

  // The General trembles when checked.
  function alarm(id) {
    const obj = stage.pieces.get(id);
    if (!obj) return;
    gsap.fromTo(obj.userData.body.rotation, { z: -0.25 }, { z: 0.25, duration: 0.07, repeat: 9, yoyo: true, onComplete: () => obj.userData.body.rotation.set(0, 0, 0) });
  }

  // The winners jump for joy.
  function cheer(ids) {
    ids.forEach((id, i) => {
      const obj = stage.pieces.get(id);
      if (obj) gsap.to(obj.position, { y: 0.8, duration: 0.28, delay: (i % 5) * 0.08, yoyo: true, repeat: 7, ease: 'power2.out' });
    });
  }

  return { play, cancel, alarm, cheer, shows: SHOWS };
};
