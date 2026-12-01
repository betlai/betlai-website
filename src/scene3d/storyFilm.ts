/* ──────────────────────────────────────────────────────────────────────────────────────────────
   The storyboard film: ten stages, each at the scroll percentage of the storyboard.

     01   0 –   5 %  opening picture      the soft green glow with a dozen betel leaves already floating on it (never an empty screen)
     02   5 –  20 %  leaves enter         more single leaves float in from every side and corner; all of them swirl round the centre,
                                          and keep circling slowly (a drift on the clock) even while the scroll is still
     03  20 –  35 %  zoom and swirl       the circling leaves come toward the camera, still swirling round the centre
     04  35 –  50 %  converge and gather  they gather into one ball of leaves
     05  50 –  60 %  transform to candy   the ball turns into the candy (your photo)
     06  60 –  70 %  pouch appears        the pouch rises under the candy
     07  70 –  80 %  pouch opens          the top of the pouch opens
     08  80 –  90 %  candy falls in       the candy drops into the pouch
     09  90 –  95 %  pouch closes         the top closes and seals, with a small bounce
     10  95 – 100 %  final reveal         the sealed pouch turns a little and stands on stone, leaves settle around it

   From stage 06 to 09 the camera stands back far enough to show the whole pouch, base to flap, while the candy drops in.

   storyFrame(p) is a pure function of the scroll progress p, so scrolling back plays it backwards.
   ────────────────────────────────────────────────────────────────────────────────────────────── */
import { type V3, type M3, clamp, lerp, seg, sm, eio, eob, spring, rng, add, sub, mul, dot, cross, norm, mix3, rx, ry, rz, m3 } from "./math";

export type Kind = "leaf" | "stemmed" | "young" | "sprig" | "pair";
export interface LeafFile { f: string; w: number; h: number; k: Kind }
type Role = "ball" | "core" | "sink" | "amb" | "rev";

export interface SLeaf {
  tex: number; kind: Kind; role: Role; lh: number; p: number[]; tint: V3; fold: number; curl: number; rip: number;
  s: number; th0: number; om: number; r1: number; r2: number; z0: number; z1: number; off: number; tx0: number; ty0: number;
  n: V3; psi: number; rb: number; sc: number; anchor: V3;
}
export interface SPose { pos: V3; R: M3; scale: number; alpha: number; glow: number; morph?: number; fold?: number; curl?: number }

/* where things stand in the world: the candy forms at the origin; the pouch's base rests at y = BASE_Y */
export const CANDY_W = 0.34;
const BASE_Y = -0.89;                    // pouch base; the mouth (top of the body) is at BASE_Y + 0.91
const MOUTH_Y = BASE_Y + 0.9107;
const HOVER_Y = 0.33;                    // the candy hovers here above the pouch (high enough that the rising pouch never touches it)
const BAG_Y = BASE_Y + 0.52;             // and comes to rest here inside
const TOT = 18;                          // seconds the whole film would take at a steady scroll: only scales the springs
export const PACK_BASE: V3 = [0, BASE_Y, 0];

const KINDS: Kind[] = ["leaf", "stemmed", "young", "sprig", "pair"];
const SIZE: Record<Kind, [number, number]> = { leaf: [0.34, 0.56], stemmed: [0.38, 0.58], young: [0.2, 0.3], sprig: [0.5, 0.7], pair: [0.4, 0.5] };

/* ───────────────────────── the leaves ───────────────────────── */
function fib(i: number, n: number, off = 0): V3 {
  const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.399963 + off;
  return [r * Math.cos(a), y, r * Math.sin(a)];
}

/** Indices (in leaves.json) of the symmetric heart-shaped cut-outs: L00–L04, L06, L14, L16, L17, L40, L41, L44. */
const PERFECT = new Set([0, 1, 2, 3, 4, 6, 14, 16, 17, 40, 41, 44]);

export function buildStoryLeaves(files: LeafFile[]): SLeaf[] {
  const byKind: Record<Kind, number[]> = { leaf: [], stemmed: [], young: [], sprig: [], pair: [] };
  // only the perfectly shaped leaves (symmetric, heart-shaped, like the first leaf made for the site) are used; no stems, shoots, sprigs or curled leaves
  files.forEach((l, i) => PERFECT.has(i) && byKind.leaf.push(i));
  const R = rng(20261122);
  const shuffled = {} as Record<Kind, number[]>;
  for (const k of KINDS) { const a = byKind[k].slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } shuffled[k] = a; }
  const cur: Partial<Record<Kind, number>> = {};
  // a pool of 25 cut-outs is enough for the whole film (fewer files to fetch); leaves of one kind repeat with different turns and sizes
  const POOL: Record<Kind, number> = { leaf: 12, stemmed: 5, young: 3, sprig: 2, pair: 1 };
  const take = (k: Kind) => { const a = shuffled[k].length ? shuffled[k] : shuffled.leaf; const n = Math.min(a.length, POOL[k] ?? a.length); const c = cur[k] ?? 0; cur[k] = c + 1; return a[c % n]; };

  // 34 leaves in all (the first version had 58): fewer, so each one reads and the picture never gets crowded
  const plan: Array<[Role, Kind, number]> = [
    ["ball", "leaf", 12], ["core", "leaf", 6], ["sink", "leaf", 7], ["amb", "leaf", 6], ["rev", "leaf", 3],
  ];
  // sizes: small, medium and large leaves live side by side (the leaves that end up in the ball vary less, so the ball stays round; the big ones stay at the edges)
  const SZ_WIDE = [0.5, 0.62, 0.8, 1.0, 1.0, 1.25, 1.55, 1.9], SZ_SINK = [0.55, 0.7, 0.85, 1.0, 1.0, 1.2], SZ_BALL = [0.85, 1.0, 1.0, 1.15];
  const pick = (a: number[]) => a[Math.floor(R() * a.length) % a.length];
  // views: face-on, three-quarter, and steep (almost edge-on): the same leaf looks different from each
  const view = (): [number, number] => {
    const q = R(), m = q < 0.24 ? lerp(0.05, 0.3, R()) : q < 0.64 ? lerp(0.65, 1.0, R()) : lerp(1.15, 1.45, R());
    const f = R() * 6.283; return [m * Math.cos(f), m * Math.sin(f)];
  };
  const out: SLeaf[] = [];
  let nBall = 0, nCore = 0, nAmb = 0, nVort = 0;
  const REV: V3[] = [[-0.5, 0.1, 0.16], [0.52, 0.06, 0.2], [-0.58, 0.66, -0.12], [0.6, 0.74, -0.14], [-0.36, 1.12, -0.2], [0.42, 1.1, -0.24]];
  let nRev = 0;
  for (const [role, kind, n] of plan) for (let i = 0; i < n; i++) {
    const sz = SIZE[kind];
    const L: SLeaf = {
      tex: take(kind), kind, role, lh: lerp(sz[0], sz[1], R()) * lerp(0.75, 1.0, R()) * pick(role === "ball" || role === "core" ? SZ_BALL : role === "sink" ? SZ_SINK : SZ_WIDE), p: [R(), R(), R(), R(), R(), R()].map((x) => x * 6.283),
      tint: [lerp(0.9, 1.1, R()), lerp(0.94, 1.1, R()), lerp(0.86, 1.04, R())],
      fold: kind === "sprig" || kind === "pair" ? 0.1 : lerp(0.25, 0.8, R()), curl: lerp(-0.5, 0.6, R()), rip: R(),
      s: 0.035 + 0.125 * R(), th0: R() * 6.283, om: 0.8 + 0.6 * R(),
      r1: 0.42 + 0.78 * Math.pow(R(), 0.8), r2: 0.28 + 0.5 * R(), z0: -4.4 + 2.2 * R(), z1: -2.6 + 2.5 * Math.pow(R(), 1.3),
      off: (R() - 0.5) * 1.8 + (R() < 0.3 ? Math.PI : 0), tx0: 0, ty0: 0,
      n: [0, 0, 1], psi: 0, rb: 0, sc: 0.5, anchor: [0, 0, 0],
    };
    [L.tx0, L.ty0] = view();
    if (role === "ball") { L.n = fib(nBall++, 18); L.rb = 0.14 + 0.01 * R(); L.sc = 0.44 + 0.1 * R(); L.psi = 0.95 + 0.5 * R(); }
    if (role === "core") { L.n = fib(nCore++, 8, 1.1); L.rb = 0.075; L.sc = 0.34 + 0.08 * R(); L.psi = 0.9 + 0.6 * R(); L.s = 0.04 + 0.08 * R(); }
    if (role === "amb") { L.th0 = nAmb++ * 2.39996 + 0.5; L.s = 0.05 + 0.12 * R(); L.r1 = 0.78 + 0.5 * R(); L.z1 = -1.4 + 1.6 * R(); L.lh *= 0.95; }
    if (role === "rev") { L.anchor = REV[nRev++ % REV.length]; L.lh = clamp(L.lh, 0.22, 0.5); }
    // the film opens on a soft glow that is never empty: every third leaf (and the first two edge leaves) is already floating on
    // its orbit at the first frame; the others float in during stages 02–03
    if (role === "amb" ? nAmb <= 2 : role !== "rev" && nVort++ % 3 === 0) {
      L.s = -0.22 + 0.08 * (L.p[5] / 6.283);
      L.r1 = clamp(L.r1, 0.45, 0.95);
    }
    out.push(L);
  }
  return out;
}

/* ───────────────────────── camera ───────────────────────── */
export interface Cam { eye: V3; tgt: V3; fov: number; f: V3; r: V3; u: V3; D: number }
function camera(p: number, ti: number, asp: number): Cam {
  // a: the camera backs off to show the whole pouch (base to flap) and keeps that wide view while the candy drops in; b: the final reveal
  const a = sm(seg(p, 0.585, 0.7)), b = sm(seg(p, 0.945, 1.0));
  let Z = lerp(lerp(1.75, 1.4, sm(seg(p, 0, 0.5))), 2.62, a); Z = lerp(Z, 2.4, b);
  let ty = lerp(0, -0.17, a); ty = lerp(ty, -0.3, b);
  let el = lerp(0, 0.85, a); el = lerp(el, 0.2, b);   // from above while the pouch is open (to see into it), nearer eye level for the last frame
  const tgt: V3 = [0, ty, 0];
  let eye: V3 = [0.12 * b, ty + el, Z];
  const k = Math.max(1, 0.72 / asp);            // narrow screens: stand back so the pouch still fits across the width
  if (k > 1) eye = add(tgt, mul(sub(eye, tgt), k));
  eye = add(eye, [0.012 * Math.sin(ti * 0.9), 0.01 * Math.sin(ti * 1.3 + 1), 0.008 * Math.sin(ti * 0.7 + 2)]);
  const f = norm(sub(tgt, eye)), r = norm(cross(f, [0, 1, 0])), u = cross(r, f);
  return { eye, tgt, fov: (34 * Math.PI) / 180, f, r, u, D: Math.hypot(...sub(tgt, eye)) };
}

/* a point on the screen: rho in half-screen-heights (an ellipse that matches the screen), at depth z behind (-) or in front of (+) the target plane */
function scr(C: Cam, a: number, rho: number, th: number, z: number): V3 {
  const d = Math.max(0.15, C.D - z), hh = Math.tan(C.fov / 2) * d;
  return add(add(add(C.eye, mul(C.f, d)), mul(C.r, rho * Math.cos(th) * a * hh)), mul(C.u, rho * Math.sin(th) * hh));
}

/* ───────────────────────── orientation helpers ───────────────────────── */
const basis = (x: V3, y: V3, z: V3): M3 => [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]];
const col = (R: M3, i: number): V3 => [R[i], R[3 + i], R[6 + i]];
const mv = (R: M3, v: V3): V3 => [R[0] * v[0] + R[1] * v[1] + R[2] * v[2], R[3] * v[0] + R[4] * v[1] + R[5] * v[2], R[6] * v[0] + R[7] * v[1] + R[8] * v[2]];
/** Blend two orientations: flip the target's axes to the nearer sign, mix them, and make the result orthonormal again. */
function orient(A: M3, B: M3, t: number): M3 {
  if (t <= 0) return A;
  const ax = col(A, 0), ay = col(A, 1);
  let bx = col(B, 0), by = col(B, 1);
  if (dot(ax, bx) < 0 && dot(ay, by) < 0) { bx = mul(bx, -1); by = mul(by, -1); }
  else if (dot(ay, by) < 0) { by = mul(by, -1); bx = mul(bx, -1); }
  let x = norm(mix3(ax, bx, t)); const y0 = norm(mix3(ay, by, t));
  const y = norm(sub(y0, mul(x, dot(y0, x)))); x = norm(cross(y, cross(x, y)));
  return basis(x, y, cross(x, y));
}

/* ───────────────────────── leaf poses ───────────────────────── */
function ballSpin(p: number, ti: number) { return 2.0 + 26 * (p - 0.36) + 0.25 * ti + 3.5 * sm(seg(p, 0.5, 0.585)); }

/* How far the picture is a portrait screen (0 on landscape and desktop, 1 on a phone). On a landscape screen a leaf points along the radius of the
   swirl (in a wide ring the leaves at the sides point across the screen). On a tall screen that would lay every leaf at the sides on its side, as if the
   wide picture had been turned a quarter turn: there the leaves stand upright, tip up or down with a lean, and only sway as they swirl. */
const portraitOf = (a: number) => sm(clamp((0.95 - a) / 0.25, 0, 1));
const leafAngle = (L: SLeaf, th: number, p: number, ti: number, a: number) => {
  const port = portraitOf(a);
  const radial = th + Math.PI / 2 + L.off;
  if (port <= 0) return radial;
  const upright = L.off + 0.38 * Math.sin(th) + 0.28 * Math.sin(p * 6 + L.p[3]) + 0.14 * Math.sin(ti * 0.5 + L.p[4]);
  return lerp(radial, upright, port);
};

/* Floating in: every leaf starts beyond the picture's edge, at its own angle (so they arrive from all sides and corners), and
   glides in to its orbit on a gentle curve. `enter` goes 0 → 1 over a stretch of scroll that starts at the leaf's own moment. */
const ENTER = 0.15;
const enterOf = (L: SLeaf, p: number) => { const x = seg(p, L.s, L.s + ENTER); return 1 - Math.pow(1 - x, 3); };
const rimOf = (L: SLeaf) => 1.6 + 0.65 * (L.p[4] / 6.283);          // where it comes in from: well outside the picture, in half-screen-heights
/* The slow swirl that goes on by itself: every leaf keeps circling at its own pace (rad/s), the same way the scroll turns them. */
const idleSpin = (L: SLeaf, ti: number) => 0.15 * L.om * ti;

function poseVortex(L: SLeaf, p: number, ti: number, C: Cam, a: number): SPose {
  const pa = seg(p, L.s, 0.36);
  const enter = enterOf(L, p);
  const z = lerp(L.z0, L.z1, Math.pow(pa, 1.15));
  const rho0 = lerp(rimOf(L), L.r1, enter) * (1 + 0.05 * Math.sin(ti * 0.45 + L.p[1]));
  const rhoS = lerp(rho0, L.r2, sm(seg(p, 0.2, 0.37)));
  const g = sm(seg(p, 0.33 + 0.03 * (L.p[3] / 6.283), 0.49));
  const th = L.th0 + (1 - enter) * 1.1 - (L.om * 7.0 * (p - L.s) + 2.2 * sm(seg(p, 0, 0.22)) + 3.2 * sm(seg(p, 0.2, 0.42)) + 2.5 * g) - idleSpin(L, ti);
  // on its orbit a leaf also swings nearer to the camera and away again, so the swirl has depth (it stays clear of the ball stage)
  const zo = 0.3 * Math.sin(th * 1.0 + L.p[2]) * sm(seg(p, L.s + 0.04, L.s + 0.14)) * (1 - g);
  const pv = scr(C, a, rhoS * (1 - g), th, lerp(z + zo, 0, g));

  // the ball: a rosette of leaves lying on a sphere, each turned a little the same way
  const c5 = sm(seg(p, 0.5, 0.585));
  const Rs = m3(rz(0.28), ry(ballSpin(p, ti)));
  const n0 = L.n, up: V3 = Math.abs(n0[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0];
  const east = norm(cross(up, n0)), north = cross(n0, east);
  const y0 = add(mul(north, Math.cos(L.psi)), mul(east, Math.sin(L.psi)));
  const nW = mv(Rs, n0), yW = mv(Rs, y0), xW = cross(yW, nW);
  const breathe = 1 - 0.1 * sm(seg(p, 0.45, 0.5));
  const site = mul(nW, (L.role === "sink" ? 0.03 : L.rb) * breathe * (1 - 0.34 * c5));
  // the ball settles onto the candy: it is pressed flat along the viewing direction (the candy plane stands at the centre) while the leaves turn to face the camera.
  // The same ripening wave (`form`) runs through the leaves and through the candy photo under them, so the leaves become the candy instead of fading out.
  const form = eio(seg(p, 0.5, 0.6));
  const k = sm(seg(p, 0.5, 0.58));
  const pos0 = add(site, mul(pv, 1 - sm(g)));
  const pos = sub(pos0, mul(C.f, dot(pos0, C.f) * k));

  const ang = leafAngle(L, th, p, ti, a);
  const Bc = basis(C.r, C.u, mul(C.f, -1));
  const tx = L.tx0 + 0.32 * Math.sin(p * 9 + L.p[0]) + 0.1 * Math.sin(ti * 0.7 + L.p[1]);
  const ty = L.ty0 + 0.36 * Math.sin(p * 7 + L.p[2]) + 0.1 * Math.sin(ti * 0.6 + L.p[3]);
  const Rv = m3(Bc, m3(m3(rz(ang), rx(tx)), ry(ty)));
  const Rb = orient(Rv, basis(xW, yW, nW), sm(seg(g, 0.25, 1)));
  const R = orient(Rb, m3(Bc, rz(L.psi + L.p[1])), k);

  const sink = L.role === "sink";
  const scale = lerp(1, sink ? 0.22 : L.sc, g) * (1 - 0.3 * c5);
  // the leaves stay solid while they turn into the candy; only when the whole picture has formed do they let go (they already look exactly like the candy, so nothing shows)
  const alpha = sm(seg(p, L.s, L.s + 0.03)) * (sink ? 1 - sm(seg(g, 0.4, 0.85)) : 1) * (1 - sm(seg(p, 0.595, 0.63)));
  return { pos, R, scale, alpha, glow: 0.3 * sm(seg(p, 0.44, 0.52)), morph: form, fold: lerp(L.fold, -0.25, g) * (1 - k), curl: lerp(L.curl, -0.8, g) * (1 - k) };
}

function poseAmb(L: SLeaf, p: number, ti: number, C: Cam, a: number): SPose {
  const enter = enterOf(L, p);
  const th = L.th0 + (1 - enter) * 1.1 - (0.5 * p * 6 + 1.4 * sm(seg(p, 0, 0.22)) + idleSpin(L, ti) * 0.7);
  // from stage 06 to 09 the leaves stay in the outer part of the picture (never across the pouch or the candy)
  const clear = sm(seg(p, 0.55, 0.62)) * (1 - sm(seg(p, 0.945, 0.975)));
  const rho = lerp(rimOf(L), Math.max(L.r1, lerp(L.r1, 1.05 + 0.2 * (L.p[3] / 6.283), clear)), enter) + 0.04 * Math.sin(ti * 0.4 + L.p[1]);
  const pos = scr(C, a, rho, th, L.z1 + 0.05 * Math.sin(ti * 0.5 + L.p[2]));
  const Bc = basis(C.r, C.u, mul(C.f, -1));
  const R = m3(Bc, m3(m3(rz(leafAngle(L, th, p, ti, a) + 0.3 * Math.sin(ti * 0.35 + L.p[3])), rx(L.tx0 + 0.3 * Math.sin(p * 5 + L.p[0]) + 0.15 * Math.sin(ti * 0.5 + L.p[4]))), ry(L.ty0 + 0.3 * Math.sin(p * 4 + L.p[1]))));
  const alpha = sm(seg(p, L.s, L.s + 0.04)) * (0.92 - 0.38 * sm(seg(p, 0.58, 0.66)) - 0.45 * sm(seg(p, 0.95, 0.99)));
  return { pos, R, scale: 1, alpha, glow: 0 };
}

function poseRev(L: SLeaf, p: number, ti: number): SPose {
  const k = sm(seg(p, 0.935, 0.985));
  const a = L.anchor;
  const pos: V3 = [PACK_BASE[0] + a[0] * lerp(1.7, 1, k) + 0.012 * Math.sin(ti * 0.6 + L.p[0]), PACK_BASE[1] + a[1] * lerp(1.15, 1, k) + 0.01 * Math.sin(ti * 0.8 + L.p[1]), PACK_BASE[2] + a[2]];
  const side = a[0] < 0 ? -1 : 1;
  const R = m3(m3(rz(side * (0.9 + 0.25 * Math.sin(L.p[2])) + 0.1 * Math.sin(ti * 0.5 + L.p[3])), rx(0.5 * Math.sin(ti * 0.4 + L.p[4]) - 0.2)), ry(side * 0.5 + 0.3 * Math.sin(ti * 0.45 + L.p[5])));
  return { pos, R, scale: lerp(0.35, 1.15, eob(k, 1.2)), alpha: k, glow: 0 };
}

/* ───────────────────────── candy, pouch, light ───────────────────────── */
function candyState(p: number, ti: number) {
  const form = eio(seg(p, 0.5, 0.6));
  const rise = eio(seg(p, 0.59, 0.655));
  const f = Math.pow(seg(p, 0.8, 0.895), 1.7);
  let y = HOVER_Y * rise + 0.014 * Math.sin(ti * 1.7) * (1 - f);
  y = lerp(y, BAG_Y, f);
  const drop = sm(seg(p, 0.8, 0.86));
  const yaw = (0.4 * Math.sin(p * 17 + 0.5) + 0.1 * Math.sin(ti * 0.9)) * (1 - drop);
  const pitch = (-0.12 + 0.1 * Math.sin(p * 13)) * (1 - drop);
  const bank = (0.12 + 0.12 * Math.sin(p * 11 + 1)) * (1 - drop);
  const R = m3(m3(rz(bank), rx(pitch)), ry(yaw));
  const a = sm(seg(p, 0.495, 0.525)) * (1 - sm(seg(p, 0.915, 0.94)));
  return { pos: [0, y, 0] as V3, R, form, a };
}

function pouchState(p: number) {
  const FM = (118 * Math.PI) / 180;
  const show = p > 0.585;
  const rise = eob(seg(p, 0.625, 0.71), 0.7);
  let flap = FM * eob(seg(p, 0.7, 0.775), 1.2), open = eio(seg(p, 0.705, 0.785));
  if (p > 0.9) open = 1 - eio(seg(p, 0.9, 0.935));
  if (p > 0.905) flap = FM * (1 - spring((p - 0.905) * TOT, 0.66, 2 * Math.PI * 1.25));
  const infl = spring((p - 0.845) * TOT, 0.6, 2 * Math.PI * 0.7);
  const tau = (p - 0.925) * TOT;
  let sq = 1, rock = -0.045 * sm(seg(p, 0.62, 0.7)) * (1 - sm(seg(p, 0.87, 0.915)));
  if (tau > 0) { sq = 1 - 0.045 * Math.exp(-4.2 * tau) * Math.cos(2 * Math.PI * 2.0 * tau); rock += 0.03 * Math.exp(-3.2 * tau) * Math.sin(2 * Math.PI * 1.5 * tau); }
  const tl = (p - 0.875) * TOT;
  if (tl > 0) sq *= 1 - 0.014 * Math.exp(-6 * tl) * Math.cos(2 * Math.PI * 2.4 * tl);
  const b = sm(seg(p, 0.95, 1.0));
  const yaw = -0.07 + 0.22 * b;
  const base: V3 = [0, BASE_Y - (1 - rise) * 1.5, 0];
  return { show, base, flap, open, infl, sq, rock, yaw, mouth: base[1] + 0.9107 };
}

export interface StoryFrame {
  cam: Cam;
  candy: ReturnType<typeof candyState>;
  pouch: ReturnType<typeof pouchState>;
  glowAt: V3; glow: number; rays: number; dark: number; stone: number;
  flash: { k: number; at: V3 };
  burst: { k: number; at: V3 };
  tick: { u: number; k: number; at: V3 };
  leaves: Array<{ L: SLeaf; P: SPose }>;
}

export function storyFrame(p: number, ti: number, asp: number, defs: SLeaf[], has: (tex: number) => boolean): StoryFrame {
  const cam = camera(p, ti, asp);
  const a = clamp(asp, 0.5, 1.9);
  const candy = candyState(p, ti), pouch = pouchState(p);

  const leaves: Array<{ L: SLeaf; P: SPose }> = [];
  for (const L of defs) {
    if (!has(L.tex)) continue;
    const P = L.role === "amb" ? poseAmb(L, p, ti, cam, a) : L.role === "rev" ? poseRev(L, p, ti) : poseVortex(L, p, ti, cam, a);
    if (P.alpha > 0.004) leaves.push({ L, P });
  }

  const gl = sm(seg(p, 0.8, 0.95));
  const glowAt = mix3(candy.pos, [0, BASE_Y + 0.55, 0], gl);
  // glow widens the bright centre of the backdrop; the last frame is the brightest and softest, as in the storyboard
  const glow = lerp(0.62, 0.9, sm(seg(p, 0.05, 0.35))) + 0.35 * sm(seg(p, 0.45, 0.55)) + 0.2 * sm(seg(p, 0.6, 0.7)) + 0.45 * sm(seg(p, 0.94, 1.0));
  const rays = 0.7 * sm(seg(p, 0.5, 0.56)) * (1 - 0.1 * sm(seg(p, 0.6, 0.7))) * (1 - 0.55 * sm(seg(p, 0.94, 1.0)));
  const dark = 0.05 * sm(seg(p, 0.0, 0.2)) * (1 - sm(seg(p, 0.93, 1.0)));
  const stone = sm(seg(p, 0.945, 1.0));

  const bump = (x: number) => Math.sin(Math.PI * clamp(x));
  const flashK = bump(seg(p, 0.495, 0.61));
  const burstK = bump(seg(p, 0.855, 0.935));
  const tU = p < 0.85 ? seg(p, 0.715, 0.8) : seg(p, 0.9, 0.96);
  const tK = p < 0.85 ? bump(tU) : bump(tU);
  const tickAt: V3 = [0.37, (p < 0.85 ? MOUTH_Y + 0.06 : MOUTH_Y + 0.07), 0.05];
  return { cam, candy, pouch, glowAt, glow, rays, dark, stone, flash: { k: flashK, at: [0, 0, 0] }, burst: { k: burstK, at: [0, MOUTH_Y - 0.02, 0.05] }, tick: { u: tU, k: tK, at: tickAt }, leaves };
}
