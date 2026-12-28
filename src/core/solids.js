// Solids: shapes with flat faces, straight edges and pointed corners. Each one here is given only by where its
// corners are; the faces and edges are worked out from those (so the counts can't be typed in wrong), and the
// tests check the rule that holds for every one of them: corners − edges + faces = 2.
const P = (1 + Math.sqrt(5)) / 2, Q = 1 / P;
const gon = (n, y, r = 1, turn = 0) => Array.from({ length: n }, (_, i) => { const a = turn + i * 2 * Math.PI / n; return [r * Math.cos(a), y, r * Math.sin(a)]; });
const signs = (v) => { const out = []; for (const a of [1, -1]) for (const b of [1, -1]) for (const c of [1, -1]) out.push([v[0] * a, v[1] * b, v[2] * c]); return out.filter((p, i, all) => all.findIndex(q => q.every((x, k) => Math.abs(x - p[k]) < 1e-9)) === i); };
const SOLIDS = [
  { id: 'cube', name: 'Cube', say: 'Six square faces. A dice is one.', corners: signs([1, 1, 1]) },
  { id: 'tetra', name: 'Tetrahedron', say: '"Tetra" means 4. Four triangles: a pyramid with a triangle for a floor.', corners: [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]] },
  { id: 'pyramid', name: 'Square pyramid', say: 'A square floor and four triangles meeting at a point, like the pyramids in Egypt.', corners: [...gon(4, -0.7, 1.25, Math.PI / 4), [0, 1.1, 0]] },
  { id: 'octa', name: 'Octahedron', say: '"Octa" means 8, like octopus. Eight triangles: two square pyramids stuck floor to floor.', corners: [[1.4, 0, 0], [-1.4, 0, 0], [0, 1.4, 0], [0, -1.4, 0], [0, 0, 1.4], [0, 0, -1.4]] },
  { id: 'prism3', name: 'Triangle prism', say: 'A triangle at each end and three rectangles between, like a tent.', corners: [...gon(3, 1, 1.15), ...gon(3, -1, 1.15)].map(([x, y, z]) => [y, x, z]) },
  { id: 'prism6', name: 'Hexagon prism', say: 'A hexagon at each end and six rectangles round the sides, like a pencil.', corners: [...gon(6, 1.2, 0.95), ...gon(6, -1.2, 0.95)] },
  { id: 'dodeca', name: 'Dodecahedron', say: '"Dodeca" means 12. Twelve faces, every one a pentagon.', corners: [...signs([1, 1, 1]), ...signs([0, Q, P]), ...signs([Q, P, 0]), ...signs([P, 0, Q])].map(p => p.map(x => x * 0.85)) },
  { id: 'icosa', name: 'Icosahedron', say: '"Icosa" means 20. Twenty triangles, five meeting at every corner.', corners: [...signs([0, 1, P]), ...signs([1, P, 0]), ...signs([P, 0, 1])].map(p => p.map(x => x * 0.85)) },
];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(...a);
// Find the faces of a shape with no dents from its corners alone: a flat face is any plane through three corners
// that has every other corner on one side of it. Each face comes back as its corners, in order round the face.
function build(corners) {
  const n = corners.length, faces = new Map(), EPS = 1e-7;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) {
    let nor = cross(sub(corners[j], corners[i]), sub(corners[k], corners[i])); const l = len(nor); if (l < EPS) continue; nor = nor.map(x => x / l);
    const side = corners.map(p => dot(nor, sub(p, corners[i]))); if (side.some(s => s > EPS) && side.some(s => s < -EPS)) continue;
    if (side.some(s => s > EPS)) nor = nor.map(x => -x);                                   // make it point outward
    const on = side.map((s, idx) => (Math.abs(s) <= EPS ? idx : -1)).filter(x => x >= 0), key = on.join(','); if (faces.has(key)) continue;
    const mid = on.reduce((t, idx) => t.map((x, a) => x + corners[idx][a] / on.length), [0, 0, 0]), u = sub(corners[on[0]], mid), ul = len(u), ux = u.map(x => x / ul), uy = cross(nor, ux);
    faces.set(key, on.slice().sort((a, b) => Math.atan2(dot(sub(corners[a], mid), uy), dot(sub(corners[a], mid), ux)) - Math.atan2(dot(sub(corners[b], mid), uy), dot(sub(corners[b], mid), ux))));
  }
  const list = [...faces.values()], edges = new Map();
  for (const f of list) f.forEach((a, i) => { const b = f[(i + 1) % f.length], key = a < b ? `${a},${b}` : `${b},${a}`; edges.set(key, (edges.get(key) || 0) + 1); });
  return { corners, faces: list, edges: [...edges.keys()].map(k => k.split(',').map(Number)), shared: [...edges.values()] };
}
const cache = {};
const solid = id => (cache[id] = cache[id] || { ...SOLIDS.find(s => s.id === id), ...build(SOLIDS.find(s => s.id === id).corners) });
// ---------- the net: opening a solid out flat ----------
// Every face is hinged to a neighbour along the edge they share, and swings open until it lies flat beside it.
// The top face stays put and the others open away from it, nearest first. The flat shape is called a net: cut it
// from paper, fold on the lines, and you get the solid back. (The tests check no two faces land on top of each other.)
const unit = a => { const l = len(a); return a.map(x => x / l); };
function turn(p, o, k, ang) {   // spin point p about the line through o along unit k, by ang
  const v = sub(p, o), c = Math.cos(ang), s2 = Math.sin(ang), kv = cross(k, v), kd = dot(k, v) * (1 - c);
  return [o[0] + v[0] * c + kv[0] * s2 + k[0] * kd, o[1] + v[1] * c + kv[1] * s2 + k[1] * kd, o[2] + v[2] * c + kv[2] * s2 + k[2] * kd];
}
function net(g) {
  if (g.net) return g.net;
  const mid = g.corners.reduce((t, p) => t.map((x, i) => x + p[i] / g.corners.length), [0, 0, 0]);
  const normals = g.faces.map(f => { let n = unit(cross(sub(g.corners[f[1]], g.corners[f[0]]), sub(g.corners[f[2]], g.corners[f[0]]))); if (dot(n, sub(g.corners[f[0]], mid)) < 0) n = n.map(x => -x); return n; });
  const root = normals.reduce((best, n, i) => (n[1] > normals[best][1] + 1e-9 ? i : best), 0), parent = g.faces.map(() => -2), hinge = [], order = [root]; parent[root] = -1;
  const has = (f, a, b) => f.includes(a) && f.includes(b);
  for (let q = 0; q < order.length; q++) { const i = order[q]; g.faces[i].forEach((a, k) => { const b = g.faces[i][(k + 1) % g.faces[i].length], j = g.faces.findIndex((f, x) => x !== i && has(f, a, b)); if (j < 0 || parent[j] !== -2) return; parent[j] = i; order.push(j); hinge[j] = { o: g.corners[a], k: unit(cross(normals[j], normals[i])), ang: Math.acos(Math.max(-1, Math.min(1, dot(normals[j], normals[i])))) }; }); }
  const up = [0, 1, 0], ax = cross(normals[root], up), lay = len(ax) > 1e-9 ? { k: unit(ax), ang: Math.acos(Math.max(-1, Math.min(1, dot(normals[root], up)))) } : null;
  return (g.net = { normals, root, parent, hinge, order, lay, mid });
}
// where every face's corners are when the solid is opened by t (0 = closed, 1 = flat on the table, outside up)
function laid(g, t) {
  const n = net(g), out = [];
  for (const i of n.order) { let pts = g.faces[i].map(c => g.corners[c]); for (let j = i; n.parent[j] >= 0; j = n.parent[j]) pts = pts.map(p => turn(p, n.hinge[j].o, n.hinge[j].k, n.hinge[j].ang * t)); if (n.lay) pts = pts.map(p => turn(p, [0, 0, 0], n.lay.k, n.lay.ang * t)); out[i] = pts; }
  return out;
}
export { SOLIDS, build, solid, net, laid };
