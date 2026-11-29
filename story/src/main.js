// A scripted 3D walkthrough. Each chapter is a camera move plus an animation that is a pure function of
// (chapter, progress); being stateless is what lets the presenter jump to any chapter and get the right picture.
// The scene: real tool logos extruded into 3D badges, joined by glass pipes that the application travels through.
import * as THREE from "three";
import { CSS2DRenderer, CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";
import { SVGLoader } from "three/addons/loaders/SVGLoader.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import guideModel from "./models/Xbot.glb?url";
import { UI, LABELS, CHAPTERS } from "./content.js";
import "./style.css";

// Tool logos (simple-icons, bundled so the film works offline), used flat in labels and extruded in the scene.
const SVG = import.meta.glob("./icons/*.svg", { query: "?raw", import: "default", eager: true });
const BRAND = { git: 0xf03c2e, gitlab: 0xfc6d26, sonarqubeserver: 0x126ed3, docker: 0x2496ed, harbor: 0x60b932, argo: 0xef7b4d, kubernetes: 0x326ce5,
  terraform: 0x844fba, openbao: 0x3d5a73, postgresql: 0x4169e1, logstash: 0x005571, elastic: 0x005571, trivy: 0x1904da };
const LOGO = { dev: "git", test: "gitlab", scan: "sonarqubeserver", smoke: "gitlab", build: "docker", pipeline: "gitlab", gitlabProject: "gitlab", sonarProject: "sonarqubeserver",
  harbor: "harbor", values: "git", argo: "argo", development: "kubernetes", staging: "kubernetes", production: "kubernetes", eks: "kubernetes", eksUp: "kubernetes",
  terraform: "terraform", vault: "openbao", leader: "postgresql", standby: "postgresql", database: "postgresql", ec2: "postgresql", ec2Leader: "postgresql", ecr: "docker",
  logstash: "logstash", siem: "elastic" };
const TOOL_LOGO = [["gitlab", "gitlab"], ["harbor", "harbor"], ["argocd", "argo"], ["kubernetes", "kubernetes"], ["eks", "kubernetes"], ["terraform", "terraform"], ["openbao", "openbao"],
  ["postgresql", "postgresql"], ["sonarqube", "sonarqubeserver"], ["trivy", "trivy"], ["docker", "docker"], ["ecr", "docker"], ["helm", "helm"], ["elastic", "elastic"], ["logstash", "logstash"]];
function withLogo(el, logo, text) {
  el.replaceChildren();
  const svg = logo && SVG[`./icons/${logo}.svg`];
  if (svg) { const i = document.createElement("span"); i.className = "logo"; i.setAttribute("aria-hidden", "true"); i.innerHTML = svg; el.append(i); }
  el.append(text);
}

const $ = (id) => document.getElementById(id);
// The public build (GitHub Pages) links to the profile page; a local build has no /profile/ beside it, so the link is hidden there.
const PUBLIC = import.meta.env.VITE_PUBLIC === "1";
const CONTACT = [["najibfauzan88@gmail.com", "mailto:najibfauzan88@gmail.com"], ["linkedin.com/in/muhammadnajibfauzan", "https://www.linkedin.com/in/muhammadnajibfauzan/"], ["github.com/NajibF24", "https://github.com/NajibF24"]];
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const state = { ch: 0, t: 0, playing: false, lang: "en", started: false };
window.storyState = state; // lets a test or the console jump to an exact moment
window.storyDebug = () => ({ camera, app }); // for the on-screen check in tests

// Light scene (owner's direction): pale floor, steel-blue structure, brand-coloured logos, molten orange for whatever moves or is new.
const INK = 0xeef2f5, STEEL = 0x3d5a73, SOFT = 0x6d8aa5, PALE = 0xffffff, MOLTEN = 0xe8691f, NEWVER = 0xf2a15f, OLDVER = 0x9db2c6, IDLE = 0xcfd8e0;
const cIdle = new THREE.Color(IDLE), cMolten = new THREE.Color(MOLTEN);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const seg = (t, a, b) => clamp01((t - a) / (b - a));
const ease = (x) => x * x * (3 - 2 * x);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PIPE_Y = 0.95;
// Critically damped spring (the SmoothDamp idea): eases in and out and never jumps when its target changes,
// which is what makes camera cuts and the guide's walk feel smooth. `vel` is carried between frames.
const _c = new THREE.Vector3(), _t = new THREE.Vector3();
function damp(cur, target, vel, smooth, dt) {
  const o = 2 / smooth, x = o * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  _c.copy(cur).sub(target);
  _t.copy(vel).addScaledVector(_c, o).multiplyScalar(dt);
  vel.addScaledVector(_t, -o).multiplyScalar(e);
  cur.copy(target).add(_c.add(_t).multiplyScalar(e));
}

// ---------------------------------------------------------------- scene
let renderer, labelRenderer;
const scene = new THREE.Scene();
scene.background = new THREE.Color(INK);
scene.fog = new THREE.Fog(INK, 70, 170);
const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 300);
scene.add(new THREE.HemisphereLight(0xffffff, 0xc5d0da, 1.35));
const sun = new THREE.DirectionalLight(0xffffff, 1.6);
sun.position.set(-18, 42, 26);
sun.target.position.set(4, 0, 3);
sun.castShadow = true;
sun.shadow.mapSize.set(1536, 1536);
Object.assign(sun.shadow.camera, { left: -44, right: 44, top: 34, bottom: -34, near: 1, far: 140 });
sun.shadow.bias = -0.0006;
scene.add(sun, sun.target);

const stations = {}, facers = [];
let current = null;
const stMat = (color, o = {}) => {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.15, ...o });
  m.userData.base = new THREE.Color(color);
  current.mats.push(m);
  return m;
};
const add = (geo, color, x, y, z, o) => {
  const mesh = new THREE.Mesh(geo, stMat(color, o));
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  current.group.add(mesh);
  return mesh;
};
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (r, h, s = 28) => new THREE.CylinderGeometry(r, r, h, s);

// A logo as a 3D badge: white coin, coloured rim, the logo extruded in its brand colour. It turns to face the camera.
const svgLoader = new SVGLoader();
function badge(logo, y, size = 1.5, z = 0) {
  const holder = new THREE.Group();
  holder.position.set(0, y, z);
  const coin = new THREE.Mesh(cyl(size * 0.78, 0.16, 40), stMat(PALE));
  coin.rotation.x = Math.PI / 2;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(size * 0.78, 0.07, 10, 48), stMat(BRAND[logo] ?? STEEL));
  const shapes = svgLoader.parse(SVG[`./icons/${logo}.svg`]).paths.flatMap((p) => SVGLoader.createShapes(p));
  const geo = new THREE.ExtrudeGeometry(shapes, { depth: 3, bevelEnabled: false, curveSegments: 8 });
  geo.center();
  geo.scale(size / 24, -size / 24, size / 24 / 3);
  const mark = new THREE.Mesh(geo, stMat(BRAND[logo] ?? STEEL, { side: THREE.DoubleSide }));
  mark.position.z = 0.14;
  coin.castShadow = rim.castShadow = true;
  holder.add(coin, rim, mark);
  current.group.add(holder);
  facers.push(holder);
  return holder;
}
const post = (h, x = 0, z = 0) => add(cyl(0.09, h, 10), SOFT, x, h / 2, z);

function station(name, x, z, labelY, build, zone = false) {
  const st = { name, group: new THREE.Group(), mats: [], a: 0, on: false, flash: 0, hot: false, dim: 0, pos: V(x, 0, z) };
  st.group.position.set(x, 0, z);
  scene.add(st.group);
  current = st;
  build(st);
  const el = document.createElement("div");
  el.className = zone ? "tag zone" : "tag";
  st.el = el;
  const label = new CSS2DObject(el);
  label.position.set(0, labelY, 0);
  st.group.add(label);
  stations[name] = st;
  return st;
}
function dbShape(logo, color = STEEL) {
  add(cyl(0.9, 1.5), color, 0, 0.75, 0);
  add(cyl(0.94, 0.07), PALE, 0, 0.5, 0);
  add(cyl(0.94, 0.07), PALE, 0, 1.05, 0);
  if (logo) badge(logo, 2.75, 1.25);
}
function clusterShape(st) {
  add(new THREE.CylinderGeometry(2.7, 2.9, 0.4, 6), 0x8aa3b9, 0, 0.2, 0);
  st.pods = [];
  for (let i = 0; i < 6; i++) {
    const m = new THREE.MeshStandardMaterial({ color: OLDVER, roughness: 0.5, transparent: true });
    const p = new THREE.Mesh(box(0.62, 0.62, 0.62), m);
    p.position.set(((i % 3) - 1) * 1.15, 0.72, (Math.floor(i / 3) - 0.1) * 1.2);
    p.castShadow = true;
    st.group.add(p);
    st.pods.push(p);
  }
  post(2.0, 0, -2.0);
  badge("kubernetes", 2.9, 1.5, -2.0);
}

// Pipes: each route is a polyline at pipe height. Glass tubes are drawn along it and things travel inside.
const ROUTES = {}, ROADS = {};
function route(group, name, points, spine = false) {
  const pts = points.map((p) => (typeof p === "string" ? stations[p].pos.clone().setY(PIPE_Y) : V(p[0], PIPE_Y, p[1])));
  ROUTES[name] = pts;
  const mat = new THREE.MeshStandardMaterial({ color: 0xb4c2d0, transparent: true, opacity: 0.42, roughness: 0.25, metalness: 0.1, depthWrite: false });
  const meshes = (ROADS[group] ||= []);
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], len = a.distanceTo(b);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, len, 16, 1, true), mat);
    tube.position.copy(a).lerp(b, 0.5);
    tube.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
    tube.userData.spine = spine;
    scene.add(tube);
    meshes.push(tube);
    if (i < pts.length - 1) { // elbow where the pipe turns
      const joint = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 12), mat);
      joint.position.copy(b);
      joint.userData.spine = spine;
      scene.add(joint);
      meshes.push(joint);
    }
  }
}
function pointOn(pts, p) {
  let total = 0;
  const len = [];
  for (let i = 1; i < pts.length; i++) { len.push(pts[i].distanceTo(pts[i - 1])); total += len[i - 1]; }
  let d = clamp01(p) * total;
  for (let i = 0; i < len.length; i++) {
    if (d <= len[i] || i === len.length - 1) return pts[i].clone().lerp(pts[i + 1], Math.min(1, d / len[i]));
    d -= len[i];
  }
  return pts[0].clone();
}

function buildWorld() {
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: 0xe3e9ef, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  const slab = (w, d, x, z, color, edge) => {
    const g = box(w, 0.12, d);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 1 }));
    m.position.set(x, 0.06, z);
    m.receiveShadow = true;
    scene.add(m);
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial({ color: edge }));
    e.position.copy(m.position);
    scene.add(e);
  };
  slab(42, 34, -1.5, 3, 0xf8fafc, 0xb4c2d0); // on-premises
  slab(11, 15, 26, 3, 0xfdf0e6, MOLTEN); // AWS: the orange outline sets the second site apart

  station("onprem", -21, -12.6, 0.4, () => {}, true);
  station("aws", 26, -5.2, 0.4, () => {}, true);

  station("dev", -16, 0, 3.6, () => {
    add(box(1.7, 0.12, 1.15), STEEL, 0, 0.3, 0.9);
    const s = add(box(1.7, 1.05, 0.08), PALE, 0, 0.85, 0.35);
    s.rotation.x = -0.22;
    post(1.6, 0, -0.6);
    badge("git", 2.4, 1.3, -0.6);
  });
  for (const [name, x, logo] of [["test", -12, "gitlab"], ["scan", -9, "sonarqubeserver"], ["smoke", -6, "gitlab"], ["build", -3, "docker"]]) {
    station(name, x, 0, 4.3, () => {
      const ring = add(new THREE.TorusGeometry(0.95, 0.13, 12, 40), STEEL, 0, PIPE_Y, 0); // the gate the pipe passes through
      ring.rotation.y = Math.PI / 2;
      post(2.2, 0, -1.05);
      badge(logo, 3.1, 1.3, -1.05);
    });
  }
  station("harbor", 0, 0, 4.5, (st) => {
    for (const [x, y, z] of [[-0.55, 0.36, -1.5], [0.55, 0.36, -1.5], [0, 0.98, -1.5]]) add(box(1.0, 0.6, 0.66), SOFT, x, y, z);
    st.fresh = new THREE.Mesh(box(1.0, 0.6, 0.66), new THREE.MeshStandardMaterial({ color: MOLTEN, emissive: MOLTEN, emissiveIntensity: 0.4 }));
    st.fresh.position.set(0, 1.6, -1.5);
    st.group.add(st.fresh);
    post(2.2, 0, -0.7);
    badge("harbor", 3.2, 1.4, -0.7);
  });
  station("values", 3.5, 0, 4.2, () => {
    add(box(1.5, 0.2, 1.3), SOFT, 0, 0.2, 1.4);
    add(box(1.5, 0.2, 1.3), PALE, 0.08, 0.45, 1.44);
    add(box(1.5, 0.2, 1.3), SOFT, -0.05, 0.7, 1.37);
    post(2.0, 0, -0.7);
    badge("git", 3.0, 1.3, -0.7);
  });
  station("argo", 7, 0, 4.9, (st) => {
    post(2.3, 0, -0.8);
    badge("argo", 3.4, 1.6, -0.8);
    st.spin = add(new THREE.TorusGeometry(0.75, 0.07, 8, 36), SOFT, 0, PIPE_Y, 0);
  });
  station("development", 12, -7, 4.4, clusterShape);
  station("staging", 12, 0, 4.4, clusterShape);
  station("production", 12, 7, 4.4, clusterShape);
  station("approval", 9.6, 3.64, 2.9, (st) => {
    add(box(0.22, 1.9, 0.22), STEEL, -0.9, 0.95, 0.65);
    st.arm = new THREE.Group();
    st.arm.position.set(-0.9, 1.85, 0.65);
    const bar = new THREE.Mesh(box(2.6, 0.18, 0.18), stMat(MOLTEN));
    bar.position.set(1.3, 0, 0);
    st.arm.add(bar);
    st.arm.rotation.y = 0.62;
    st.group.add(st.arm);
  });
  station("terraform", -9, -9, 4.4, (st) => {
    add(cyl(1.1, 0.3, 6), SOFT, 0, 0.15, 0);
    post(2.0);
    badge("terraform", 3.0, 1.6);
    st.card = new THREE.Mesh(box(1.0, 1.3, 0.06), new THREE.MeshStandardMaterial({ color: NEWVER, roughness: 0.5 }));
    st.group.add(st.card);
  });
  station("vault", 3, -9, 4.3, () => {
    add(box(1.6, 1.3, 1.4), STEEL, 0, 0.65, 0);
    const d = add(cyl(0.42, 0.1), PALE, 0, 0.7, 0.74);
    d.rotation.x = Math.PI / 2;
    badge("openbao", 2.9, 1.4);
  });
  station("leader", 2, 10, 4.0, () => dbShape("postgresql"));
  station("standby", 6.5, 10, 4.0, () => dbShape("postgresql", SOFT));
  station("sqlserver", 2, 14.6, 2.4, () => dbShape(null, SOFT));
  station("nas", -4.5, 12.4, 2.7, (st) => {
    add(box(2.0, 0.5, 1.3), STEEL, 0, 0.3, 0);
    st.slabs = [];
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(box(1.8, 0.26, 1.15), new THREE.MeshStandardMaterial({ color: NEWVER, roughness: 0.5 }));
      m.position.set(0, 0.72 + i * 0.32, 0);
      st.group.add(m);
      st.slabs.push(m);
    }
  });
  station("restore", -4.5, 7.4, 2.5, (st) => {
    st.fill = new THREE.Mesh(cyl(0.9, 1.6), new THREE.MeshStandardMaterial({ color: 0x4169e1, transparent: true, opacity: 0.2, roughness: 0.5 }));
    st.fill.position.y = 0.8;
    st.group.add(st.fill);
    const wire = new THREE.LineSegments(new THREE.EdgesGeometry(cyl(0.92, 1.62, 12)), new THREE.LineBasicMaterial({ color: STEEL }));
    wire.position.y = 0.8;
    st.group.add(wire);
  });
  station("eks", 26, -0.5, 4.4, clusterShape);
  station("ecr", 23.2, 7, 3.9, () => {
    add(box(1.0, 0.6, 0.66), SOFT, -0.3, 0.36, 0.9);
    add(box(1.0, 0.6, 0.66), SOFT, 0.3, 0.98, 0.9);
    post(1.7);
    badge("docker", 2.6, 1.3);
  });
  station("ec2", 28.6, 7, 4.0, () => dbShape("postgresql", SOFT));
  station("users", 19, 15, 1.9, () => {
    for (const x of [-0.8, 0, 0.8]) {
      add(new THREE.ConeGeometry(0.32, 0.8, 12), SOFT, x, 0.4, 0);
      add(new THREE.SphereGeometry(0.22, 14, 10), SOFT, x, 1.0, 0);
    }
  });

  // SIEM corner: four log sources feed Logstash, Elastic, then the SOAR and the alert
  [["srcDc", 6.2], ["srcDns", 8.9], ["srcSql", 11.6], ["srcK8s", 14.3]].forEach(([name, z]) => station(name, -19.5, z, 2.2, () => {
    add(box(0.9, 1.4, 0.9), SOFT, 0, 0.7, 0);
    for (const y of [0.4, 0.75, 1.1]) add(box(0.7, 0.07, 0.94), PALE, 0, y, 0);
  }));
  station("logstash", -15.5, 10.2, 4.2, () => { add(cyl(1.0, 0.3, 6), SOFT, 0, 0.15, 0); post(1.9); badge("logstash", 2.9, 1.5); });
  station("siem", -11.5, 10.2, 4.6, () => { add(cyl(1.2, 0.3, 6), SOFT, 0, 0.15, 0); post(2.1); badge("elastic", 3.2, 1.7); });
  station("soar", -11.5, 15.5, 3.2, (st) => {
    add(cyl(1.0, 0.3, 6), SOFT, 0, 0.15, 0);
    st.gear = add(new THREE.TorusGeometry(0.7, 0.2, 6, 8), STEEL, 0, 1.7, 0);
    post(1.0);
  });
  station("alert", -16.5, 16.2, 2.6, () => {
    const p = add(box(0.9, 1.6, 0.12), STEEL, 0, 1.0, 0);
    p.rotation.x = -0.25;
    const s = add(box(0.74, 1.3, 0.05), PALE, 0, 1.0, 0.07);
    s.rotation.x = -0.25;
  });

  route("pipe", "pipe", ["dev", "test", "scan", "smoke", "build", "harbor", "values", "argo"], true);
  route("toDev", "toDev", ["argo", "development"], true);
  route("toStg", "toStg", ["argo", "staging"], true);
  route("toProd", "toProd", ["argo", "approval", "production"], true);
  route("secrets", "sec1", ["vault", [16.2, -9], [16.2, -7], "development"]);
  route("secrets", "sec2", ["vault", [16.2, -9], [16.2, 0], "staging"]);
  route("secrets", "sec3", ["vault", [16.2, -9], [16.2, 7], "production"]);
  route("repl", "repl", ["leader", "standby"]);
  route("backup", "bk1", ["leader", "nas"]);
  route("backup", "bk2", ["sqlserver", [-4.5, 14.6], "nas"]);
  route("restore", "rst", ["nas", "restore"]);
  route("dr", "dr1", ["argo", [7, -11.2], [20.2, -11.2], [20.2, -0.5], "eks"]);
  route("dr", "dr2", ["harbor", [0, -12.4], [21.6, -12.4], [21.6, 7], "ecr"]);
  route("dr", "dr3", ["leader", [9, 12.5], [9, 17.6], [28.6, 17.6], "ec2"]);
  route("drUsers", "u1", ["users", "production"]);
  route("drUsers", "u2", ["users", [19.4, 2], "eks"]);
  for (const [n, name] of [["srcDc", "s1"], ["srcDns", "s2"], ["srcSql", "s3"], ["srcK8s", "s4"]]) route("siem", name, [n, [-17.6, stations[n].pos.z], [-17.6, 10.2], "logstash"]);
  route("siem", "lg", ["logstash", "siem"]);
  route("siem", "so", ["siem", "soar"]);
  route("siem", "al", ["soar", [-11.5, 16.2], "alert"]);
}

// moving things: the application (the one accent that the eye follows) and a pool of small beads for data streams
let app, appTag = null, appTagEl, lastTag = "";
const beads = [];
let beadUsed = 0;
function buildMovers() {
  app = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 16), new THREE.MeshStandardMaterial({ color: MOLTEN, emissive: MOLTEN, emissiveIntensity: 1 }));
  app.add(new THREE.PointLight(MOLTEN, 5, 7));
  appTagEl = document.createElement("div");
  appTagEl.className = "tag hot riding";
  const tag = new CSS2DObject(appTagEl);
  tag.position.set(0, 1.0, 0);
  app.add(tag);
  scene.add(app);
  const geo = new THREE.SphereGeometry(0.17, 10, 8);
  for (let i = 0; i < 70; i++) {
    const b = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: MOLTEN }));
    scene.add(b);
    beads.push(b);
  }
}
// The guide: the presenter inside the scene. He walks to the part being explained and his speech bubble says the current step.
const guide = { group: new THREE.Group(), pos: V(-16, 0, 4), want: V(-16, 0, 4), legs: [], arm: null, bubble: null, phase: 0, vel: V(0, 0, 0), simple: null, mixer: null };
function buildGuide() {
  const g = new THREE.Group(); // the simple figure
  guide.simple = g;
  guide.group.add(g);
  const mat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 });
  const part = (geo, c, x, y, z) => { const mesh = new THREE.Mesh(geo, mat(c)); mesh.position.set(x, y, z); mesh.castShadow = true; g.add(mesh); return mesh; };
  for (const x of [-0.2, 0.2]) {
    const hip = new THREE.Group();
    hip.position.set(x, 0.95, 0);
    const leg = new THREE.Mesh(cyl(0.14, 0.95, 12), mat(0x14213d));
    leg.position.y = -0.47; leg.castShadow = true;
    hip.add(leg); g.add(hip); guide.legs.push(hip);
  }
  part(cyl(0.36, 0.95, 16), STEEL, 0, 1.45, 0); // torso
  part(new THREE.SphereGeometry(0.36, 16, 12), STEEL, 0, 1.92, 0); // shoulders
  part(new THREE.SphereGeometry(0.27, 18, 14), 0xe2b48f, 0, 2.38, 0); // head
  part(new THREE.SphereGeometry(0.3, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), PALE, 0, 2.44, 0); // safety helmet
  part(cyl(0.34, 0.04, 18), PALE, 0, 2.45, 0.08); // helmet brim
  part(cyl(0.09, 0.8, 10), STEEL, -0.46, 1.5, 0); // resting arm
  const shoulder = new THREE.Group();
  shoulder.position.set(0.46, 1.88, 0);
  const arm = new THREE.Mesh(cyl(0.09, 0.85, 10), mat(STEEL));
  arm.position.y = -0.42; arm.castShadow = true;
  shoulder.add(arm); g.add(shoulder); guide.arm = shoulder;
  const el = document.createElement("div");
  el.className = "bubble";
  guide.bubble = el;
  const b = new CSS2DObject(el);
  b.position.set(0, 3.25, 0);
  b.center.set(0.5, 1);
  guide.group.add(b);
  scene.add(guide.group);
  new GLTFLoader().load(guideModel, (gltf) => {
    const model = gltf.scene;
    model.scale.setScalar(1.45);
    model.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true;
      o.frustumCulled = false; // skinned bounds are wrong while animating
      o.material = new THREE.MeshStandardMaterial({ color: /Joints/.test(o.material.name) ? 0x14213d : STEEL, roughness: 0.55, metalness: 0.1 });
    });
    guide.mixer = new THREE.AnimationMixer(model);
    const clip = (name) => guide.mixer.clipAction(THREE.AnimationClip.findByName(gltf.animations, name));
    guide.idle = clip("idle"); guide.walk = clip("walk");
    guide.idle.play(); guide.walk.play(); guide.walk.setEffectiveWeight(0);
    guide.simple.visible = false;
    guide.group.add(model);
  }, undefined, (err) => console.warn("guide model unavailable, keeping the simple figure:", err));
}
let sayNow = "";
function updateGuide(dt, time, focus) {
  // stand a little in front of the thing in focus, on the side away from the caption
  guide.want.set(focus.x + 1.7, 0, focus.z + 2.6);
  const before = guide.pos.clone();
  if (reduced || guide.pos.distanceTo(guide.want) > 15) { guide.pos.copy(guide.want); guide.vel.set(0, 0, 0); }
  else damp(guide.pos, guide.want, guide.vel, 0.55, dt);
  const moved = guide.pos.distanceTo(before), walking = moved / Math.max(dt, 0.001) > 0.5;
  guide.phase += moved * 4.2;
  guide.group.position.set(guide.pos.x, walking ? Math.abs(Math.sin(guide.phase)) * 0.07 : 0, guide.pos.z);
  const swing = walking ? Math.sin(guide.phase) * 0.6 : 0;
  guide.legs[0].rotation.x = swing; guide.legs[1].rotation.x = -swing;
  if (guide.mixer) { // blend idle and walk by how fast he is moving
    const speed = moved / Math.max(dt, 0.001);
    guide.blend = (guide.blend || 0) + ((walking ? 1 : 0) - (guide.blend || 0)) * Math.min(1, dt * 7);
    guide.walk.setEffectiveWeight(guide.blend); guide.idle.setEffectiveWeight(1 - guide.blend);
    guide.walk.timeScale = Math.min(1.6, Math.max(0.6, speed / 2.4));
    guide.mixer.update(reduced ? 0 : dt);
    guide.group.position.y = 0;
  }
  // face the way he walks; when standing, turn to the thing he is explaining and point at it
  const faceTo = walking ? guide.want : focus;
  const want = Math.atan2(faceTo.x - guide.pos.x, faceTo.z - guide.pos.z);
  let d = want - guide.group.rotation.y;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  guide.group.rotation.y += d * (reduced ? 1 : Math.min(1, dt * 6));
  const aim = walking ? swing * -0.8 : -1.9 + Math.sin(time * 2.2) * 0.08;
  guide.arm.rotation.x += (aim - guide.arm.rotation.x) * (reduced ? 1 : Math.min(1, dt * 6));
  if (guide.bubble.textContent !== sayNow) { guide.bubble.textContent = sayNow; guide.bubble.classList.toggle("on", !!sayNow); }
}

function flow(name, n, time, speed = 0.3) {
  for (let i = 0; i < n && beadUsed < beads.length; i++) {
    const bead = beads[beadUsed++];
    bead.visible = true;
    bead.position.copy(pointOn(ROUTES[name], (time * speed + i / n) % 1));
  }
}
function send(name, p) {
  if (p <= 0 || p >= 1 || beadUsed >= beads.length) return;
  const bead = beads[beadUsed++];
  bead.visible = true;
  bead.scale.setScalar(1.6);
  bead.position.copy(pointOn(ROUTES[name], ease(p)));
}
// overhead arc, used where there is no pipe: Terraform creating things, a release tag copied to the other site
function lob(from, to, p, h = 2.6) {
  if (p <= 0 || p >= 1 || beadUsed >= beads.length) return;
  const a = stations[from].pos, b = stations[to].pos, e = ease(p), bead = beads[beadUsed++];
  bead.visible = true;
  bead.scale.setScalar(1.6);
  bead.position.set(a.x + (b.x - a.x) * e, PIPE_Y + Math.sin(Math.PI * e) * h, a.z + (b.z - a.z) * e);
}
const flashAt = (name, t, hit, len = 0.1) => { if (t >= hit) stations[name].flash = Math.max(stations[name].flash, 1 - (t - hit) / len); };
function roll(st, p) {
  st.pods.forEach((pod, i) => {
    const ph = clamp01(p * st.pods.length - i);
    pod.scale.setScalar(Math.max(0.001, ph < 0.5 ? 1 - 2 * ph : 2 * ph - 1));
    pod.userData.isNew = ph >= 0.5;
  });
}

// ---------------------------------------------------------------- chapters
const PIPE = ["dev", "test", "scan", "smoke", "build", "harbor", "values", "argo"];
const SIEM = ["srcDc", "srcDns", "srcSql", "srcK8s", "logstash", "siem", "soar", "alert"];
const ALL = [...PIPE, "development", "staging", "production", "terraform", "vault", "leader", "standby", "sqlserver", "nas", "eks", "ecr", "ec2", ...SIEM, "onprem", "aws"];
const QUIET = ["test", "scan", "build", "values", "standby", "ecr", "srcDc", "srcDns", "srcSql", "srcK8s", "logstash", "soar", "alert"];
const at = (n) => stations[n].pos.clone().setY(PIPE_Y);

// Where the application is on a route. `stops` are [station, arrival time]; it waits `hold` at each stop, then
// travels to the next one. Returns the position and the index of the last stop reached.
function hop(stops, hold, t) {
  let i = 0;
  while (i < stops.length - 1 && t >= stops[i + 1][1]) i++;
  const here = at(stops[i][0]);
  if (i === stops.length - 1) return { pos: here, i };
  return { pos: here.lerp(at(stops[i + 1][0]), ease(seg(t, stops[i][1] + hold, stops[i + 1][1]))), i };
}
const followApp = (dx, h, dz) => () => [app.position.x + dx, h, app.position.z + dz, app.position.x + dx, 1, app.position.z];
function showApp(pos, t, tag) { app.visible = true; app.position.copy(pos); appTag = tag; }
function appLoop(time) { app.visible = true; app.position.copy(pointOn(ROUTES.pipe, (time * 0.07) % 1)); }

const SCRIPT = {
  intro: { cam: [-11, 7, 14], look: [-13.5, 1.8, 1], orbit: 0.04, on: ALL, quiet: QUIET, names: { smoke: "pipeline" }, roads: ["pipe"], run(t, time) { appLoop(time); } },

  overview: { cam: [4, 46, 50], look: [4.5, 0, 3.5], on: ALL, quiet: QUIET, names: { smoke: "pipeline" }, roads: ["pipe"],
    shots: [{ at: 0.02, cam: [-8, 11, 17], look: [-8, 1, 0] }, { at: 0.13, cam: [4.5, 9, 13], look: [4.5, 1.5, 0] }, { at: 0.24, cam: [14, 16, 22], look: [12, 1, 0] },
      { at: 0.35, cam: [-9, 8, 2], look: [-9, 2, -9] }, { at: 0.46, cam: [3, 8, 2], look: [3, 1.8, -9] }, { at: 0.57, cam: [1, 11, 25], look: [1, 1, 11.5] },
      { at: 0.68, cam: [25, 15, 25], look: [25, 1, 3] }, { at: 0.79, cam: [-15, 12, 27], look: [-15, 1, 11] }, { at: 0.9, cam: [4, 46, 50], look: [4.5, 0, 3.5] }],
    run(t, time) {
      const parts = [["dev", "test", "scan", "smoke", "build", "harbor"], ["values", "argo"], ["development", "staging", "production"], ["terraform"], ["vault"],
        ["leader", "standby", "sqlserver", "nas"], ["eks", "ecr", "ec2", "aws"], SIEM, []];
      const times = [0.02, 0.13, 0.24, 0.35, 0.46, 0.57, 0.68, 0.79, 0.9];
      let now = -1;
      times.forEach((a, k) => { if (t >= a) now = k; });
      // the part being explained is in full colour and marked; parts already covered stay lit, the rest wait in grey
      parts.forEach((g, k) => g.forEach((n) => { stations[n].on = k <= now; stations[n].hot = k === now && n !== "aws"; }));
      if (now === 8) for (const n of ALL) stations[n].on = true;
      stations.onprem.on = true;
      this.quiet = now === 8 ? ALL : QUIET.filter((n) => !(parts[now] || []).includes(n));
      appLoop(time);
    } },

  onboard: { cam: [-7, 22, 17], look: [-3.5, 0, -2],
    shots: [{ at: 0, cam: [-9, 7, 0.5], look: [-9, 2.5, -9] }, { at: 0.2, cam: [-10, 17, 13], look: [-10, 0, -4] }, { at: 0.5, cam: [-4.5, 18, 13], look: [-4.5, 0, -4] },
      { at: 0.64, cam: [-3, 16, 8], look: [-3, 0, -8] }, { at: 0.77, cam: [-3.5, 27, 25], look: [-3.5, 0, 1.5] }, { at: 0.9, cam: [1, 10, 21], look: [1.5, 1.5, 10] }], on: ["terraform", "test", "scan", "harbor", "vault", "leader", "dev"], roads: [],
    names: { test: "gitlabProject", scan: "sonarProject", leader: "database" },
    run(t) {
      const st = stations.terraform, d = ease(seg(t, 0.02, 0.16));
      st.card.visible = true;
      st.card.position.set(1.6, 7 - d * 4.2, 0.4);
      st.card.rotation.y = (1 - d) * 2.5;
      flashAt("terraform", t, 0.16);
      ["test", "scan", "harbor", "vault", "leader"].forEach((n, k) => {
        const a = 0.26 + k * 0.13;
        lob("terraform", n, seg(t, a, a + 0.13), 4);
        flashAt(n, t, a + 0.13, 0.12);
        stations[n].on = t > a + 0.13;
        stations[n].hot = t > a + 0.13;
      });
    } },

  // One push, followed all the way: developer -> gates -> registry -> Git -> ArgoCD -> development cluster.
  push: { on: [...PIPE, "development"], roads: ["pipe", "toDev"], follow: followApp(0, 9, 15),
    run(t) {
      const stops = [["dev", 0], ["test", 0.1], ["scan", 0.22], ["smoke", 0.34], ["build", 0.46], ["harbor", 0.58], ["values", 0.68], ["argo", 0.77], ["development", 0.87]];
      const { pos, i } = hop(stops, 0.045, t);
      showApp(pos, t, "tagDev");
      app.visible = t < 0.88;
      stops.forEach(([n, a], k) => { stations[n].hot = k <= i && k > 0; flashAt(n, t, a, 0.05); });
      stations.harbor.fresh.visible = t >= 0.58;
      roll(stations.development, seg(t, 0.88, 0.99));
    } },

  // The same route twice more: staging, then main with an approval before production.
  promote: { on: [...PIPE, "staging", "production", "approval", "eks", "aws"], roads: ["pipe", "toStg", "toProd"], follow: followApp(0, 11, 17),
    run(t) {
      const S = stations;
      if (t < 0.4) {
        showApp(t < 0.23 ? pointOn(ROUTES.pipe, seg(t, 0.02, 0.22)) : at("argo").lerp(at("staging"), ease(seg(t, 0.23, 0.29))), t, "tagStg");
        app.visible = t < 0.3;
      } else {
        let p = pointOn(ROUTES.pipe, seg(t, 0.42, 0.6));
        if (t >= 0.6) p = at("argo").lerp(at("approval"), ease(seg(t, 0.6, 0.65)));
        if (t >= 0.78) p = at("approval").lerp(at("production"), ease(seg(t, 0.78, 0.84)));
        showApp(p, t, t < 0.73 ? "tagMain" : "tagRel");
        app.visible = t < 0.85;
      }
      roll(S.staging, seg(t, 0.29, 0.39));
      roll(S.production, seg(t, 0.84, 0.95));
      S.staging.hot = t > 0.39; S.production.hot = t > 0.95;
      S.approval.arm.rotation.z = ease(seg(t, 0.72, 0.78)) * 1.25;
      S.approval.hot = t > 0.62 && t < 0.78;
      flashAt("approval", t, 0.73, 0.05);
      lob("production", "eks", seg(t, 0.93, 1.0), 4);
      S.eks.on = t > 0.9; S.aws.on = t > 0.9;
    } },

  secrets: { cam: [9, 21, 13], look: [9.5, 0, -2],
    shots: [{ at: 0, cam: [3, 9, 0], look: [3, 1.5, -9] }, { at: 0.2, cam: [9, 21, 13], look: [9.5, 0, -2] }, { at: 0.6, cam: [-13, 10, 15], look: [-13, 1, 0], follow: followApp(0, 10, 16) }, { at: 0.93, cam: [12, 11, 19], look: [12, 1, 7] }], on: ["vault", "development", "staging", "production", "harbor", "dev"], roads: ["secrets", "pipe"],
    run(t, time) {
      flashAt("vault", t, 0.03, 0.08);
      stations.vault.hot = t < 0.2;
      if (t > 0.2) { flow("sec1", 4, time, 0.22); flow("sec2", 4, time + 0.3, 0.2); flow("sec3", 5, time + 0.6, 0.18); }
      for (const c of ["development", "staging", "production"]) stations[c].hot = t > 0.4 && t < 0.6;
      lob("harbor", "dev", seg(t, 0.6, 0.72), 4);
      flashAt("dev", t, 0.72, 0.06);
      stations.dev.hot = t > 0.6 && t < 0.82;
      if (t > 0.74 && t < 0.92) showApp(pointOn(ROUTES.pipe, seg(t, 0.74, 0.9)), t, "tagPatch");
      stations.production.hot = stations.production.hot || t > 0.92;
      flashAt("production", t, 0.92, 0.06);
    } },

  database: { cam: [1, 11, 24], look: [1, 1, 11.5],
    shots: [{ at: 0, cam: [4.2, 7, 18], look: [4.2, 1.5, 10] }, { at: 0.26, cam: [-1, 11, 25], look: [-1, 1, 12] }, { at: 0.62, cam: [-4.5, 8, 18], look: [-4.5, 1, 9] }], on: ["leader", "standby", "sqlserver", "nas", "restore"], roads: ["repl", "backup", "restore"],
    run(t, time) {
      flow("repl", 4, time, 0.5);
      for (let k = 0; k < 3; k++) send("bk1", seg(t, 0.26 + k * 0.05, 0.36 + k * 0.05));
      send("bk2", seg(t, 0.4, 0.52));
      stations.nas.slabs.forEach((s, i) => { s.visible = t > [0.36, 0.41, 0.46, 0.52][i]; });
      flashAt("nas", t, 0.36, 0.06); flashAt("nas", t, 0.52, 0.06);
      send("rst", seg(t, 0.62, 0.74));
      const f = ease(seg(t, 0.74, 0.9));
      stations.restore.fill.material.opacity = 0.2 + 0.8 * f;
      stations.restore.fill.scale.y = t < 0.74 ? 1 : 0.05 + 0.95 * f;
      stations.restore.fill.position.y = 0.8 * stations.restore.fill.scale.y;
      flashAt("restore", t, 0.9, 0.08);
      stations.restore.hot = t > 0.9;
      stations.standby.hot = t < 0.26; stations.nas.hot = t > 0.26 && t < 0.62; stations.sqlserver.hot = t > 0.4 && t < 0.62;
    } },

  dr: { cam: [14, 33, 37], look: [14, 0, 3],
    shots: [{ at: 0.58, cam: [25, 14, 23], look: [25, 1, 3] }, { at: 0.84, cam: [22, 17, 29], look: [22, 0, 6] }], on: ["argo", "harbor", "leader", "production", "eks", "ecr", "ec2", "users", "aws", "onprem"], roads: ["dr", "drUsers"],
    names: {},
    run(t, time) {
      const S = stations, lost = seg(t, 0.48, 0.56), up = seg(t, 0.6, 0.72);
      if (t < 0.5) {
        flow("dr1", 6, time, 0.14);
        if (t > 0.14) flow("dr2", 7, time + 0.4, 0.12);
        if (t > 0.26) flow("dr3", 7, time + 0.7, 0.12);
      }
      S.production.dim = lost; S.leader.dim = lost; S.argo.dim = lost * 0.6; S.harbor.dim = lost * 0.6;
      S.production.pods.forEach((p) => p.scale.setScalar(Math.max(0.001, 1 - lost)));
      S.eks.pods.forEach((p, i) => { p.material.opacity = 0.22 + 0.78 * clamp01(up * 6 - i); p.userData.isNew = true; });
      this.names.eks = up >= 1 ? "eksUp" : "eks";
      this.names.ec2 = t > 0.76 ? "ec2Leader" : "ec2";
      S.eks.hot = up >= 1; S.ec2.hot = t > 0.76;
      flashAt("eks", t, 0.72, 0.06); flashAt("ec2", t, 0.76, 0.06);
      if (t < 0.48) flow("u1", 4, time, 0.4);
      if (t > 0.84) flow("u2", 6, time, 0.3);
    } },

  siem: { cam: [-15, 13, 26], look: [-15, 1, 11.5],
    shots: [{ at: 0, cam: [-17, 9, 21], look: [-17.5, 1, 10.5] }, { at: 0.42, cam: [-12, 9, 21], look: [-12, 1.5, 12] }, { at: 0.66, cam: [-14, 10, 25], look: [-14, 1, 14.5] }], on: SIEM, roads: ["siem"],
    run(t, time) {
      ["s1", "s2", "s3", "s4"].forEach((r, k) => flow(r, 3, time + k * 0.3, 0.3));
      for (const n of ["srcDc", "srcDns", "srcSql", "srcK8s"]) stations[n].hot = t < 0.2;
      if (t > 0.2) flow("lg", 3, time, 0.6);
      stations.logstash.hot = t > 0.2 && t < 0.42;
      flashAt("siem", t, 0.42, 0.07); stations.siem.hot = t > 0.42 && t < 0.5;
      send("so", seg(t, 0.5, 0.62)); flashAt("soar", t, 0.62, 0.06); stations.soar.hot = t > 0.5 && t < 0.78;
      stations.soar.gear.rotation.z = time * (t > 0.5 && t < 0.78 ? 3 : 0.4);
      send("al", seg(t, 0.66, 0.78)); flashAt("alert", t, 0.78, 0.08); stations.alert.hot = t > 0.78;
    } },

  outro: { cam: [4, 46, 52], look: [4.5, 0, 4],
    shots: [{ at: 0, cam: [5.5, 7, 15], look: [3.5, 1.8, 1.5] }, { at: 0.55, cam: [4, 46, 52], look: [4.5, 0, 4] }], on: ALL, quiet: ALL, roads: ["pipe"], run(t, time) { appLoop(time); } },
};

function applyChapter(time) {
  const c = CHAPTERS[state.ch], sc = SCRIPT[c.key], t = clamp01(state.t / c.seconds);
  const after = (key) => state.ch > CHAPTERS.findIndex((x) => x.key === key);
  // defaults, then the chapter overrides what it animates
  beadUsed = 0;
  for (const b of beads) { b.visible = false; b.scale.setScalar(1); }
  app.visible = false;
  appTag = null;
  for (const n in stations) { const s = stations[n]; s.on = sc.on.includes(n); s.flash = 0; s.hot = false; s.dim = 0; }
  for (const group in ROADS) {
    const lit = sc.roads.includes(group);
    for (const r of ROADS[group]) { r.visible = lit || r.userData.spine; r.material.color.setHex(lit ? 0xf2a15f : 0xb4c2d0); r.material.opacity = lit ? 0.5 : 0.35; }
  }
  stations.terraform.card.visible = false;
  stations.harbor.fresh.visible = after("push");
  stations.approval.arm.rotation.z = 0;
  stations.nas.slabs.forEach((s) => { s.visible = after("database"); });
  stations.restore.fill.material.opacity = 0.2;
  stations.restore.fill.scale.y = 1; stations.restore.fill.position.y = 0.8;
  stations.restore.group.visible = sc.on.includes("restore");
  for (const n of ["development", "staging", "production", "eks"]) stations[n].pods.forEach((p) => {
    p.scale.setScalar(1); p.userData.isNew = after(n === "development" ? "push" : "promote"); p.material.opacity = n === "eks" ? 0.22 : 1;
  });
  stations.argo.spin.rotation.x += 0.02;
  sc.run(t, time);
  return sc;
}

// ---------------------------------------------------------------- frame
const camPos = V(0, 30, 40), camLook = V(6, 0, 3), wantPos = V(), wantLook = V(), camVel = V(0, 0, 0), lookVel = V(0, 0, 0);
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.066, (now - last) / 1000);
  tuneQuality(dt);
  last = now;
  const time = now / 1000;
  if (state.playing) {
    state.t += dt;
    if (state.t >= CHAPTERS[state.ch].seconds) {
      if (state.ch < CHAPTERS.length - 1) go(state.ch + 1);
      else { state.t = CHAPTERS[state.ch].seconds; setPlaying(false); }
    }
  }
  const sc = applyChapter(time);
  refreshLabels(sc.names || {});
  updateSteps();

  // the label that rides on the application: which branch or tag this run is
  const tagKey = app.visible && appTag ? appTag + state.lang : "";
  if (tagKey !== lastTag) { lastTag = tagKey; appTagEl.textContent = tagKey ? LABELS[state.lang][appTag] : ""; appTagEl.classList.toggle("on", !!tagKey); }

  // camera
  let following = !!sc.follow;
  if (sc.follow) { const f = sc.follow(); wantPos.set(f[0], f[1], f[2]); wantLook.set(f[3], f[4], f[5]); }
  else {
    let shot = sc;
    if (sc.shots) { const tt = clamp01(state.t / CHAPTERS[state.ch].seconds); for (const s of sc.shots) if (tt >= s.at) shot = s; }
    if (shot.follow && app.visible) { const f = shot.follow(); wantPos.set(f[0], f[1], f[2]); wantLook.set(f[3], f[4], f[5]); following = true; }
    else { wantPos.set(...shot.cam); wantLook.set(...shot.look); }
    if (sc.orbit && !reduced) { const a = Math.sin(time * sc.orbit * 2) * 0.35; wantPos.sub(wantLook).applyAxisAngle(V(0, 1, 0), a).add(wantLook); }
  }
  updateGuide(dt, time, following && app.visible ? app.position : wantLook);
  const narrow = camera.aspect < 1 ? 1.75 : camera.aspect < 1.5 ? 1.25 : 1; // pull back on tall or narrow screens so the scene still fits
  wantPos.sub(wantLook).multiplyScalar(narrow).add(wantLook);
  if (reduced) { camPos.copy(wantPos); camLook.copy(wantLook); }
  else { const smooth = following ? 0.45 : 0.9; damp(camPos, wantPos, camVel, smooth, dt); damp(camLook, wantLook, lookVel, smooth * 0.85, dt); }
  camera.position.copy(camPos); camera.lookAt(camLook);
  for (const f of facers) { f.getWorldPosition(wantPos); f.rotation.y = Math.atan2(camPos.x - wantPos.x, camPos.z - wantPos.z); }

  // station light: full colour when the chapter talks about it, a short orange flash when something arrives
  for (const n in stations) {
    const s = stations[n];
    s.a += ((s.on ? 1 : 0) - s.a) * (reduced ? 1 : 0.12);
    const bright = (0.2 + 0.8 * s.a) * (1 - 0.8 * s.dim);
    for (const m of s.mats) {
      m.color.copy(m.userData.base).lerp(cIdle, 1 - bright); // stations the chapter is not about fade toward the floor colour
      m.emissive.copy(cMolten).multiplyScalar(0.6 * clamp01(s.flash));
    }
    if (s.pods) for (const p of s.pods) p.material.color.setHex(p.userData.isNew ? NEWVER : OLDVER).lerp(cIdle, 1 - bright);
    s.el.classList.toggle("on", s.on && s.a > 0.4 && !(sc.quiet && sc.quiet.includes(n)));
    s.el.classList.toggle("hot", s.hot);
  }
  updateProgress();
  renderer.render(scene, camera);
  labelRenderer.render(scene, camera);
}

// ---------------------------------------------------------------- interface
let lastNames = "", lastStep = "";
function refreshLabels(over) {
  const key = state.lang + JSON.stringify(over);
  if (key === lastNames) return;
  lastNames = key;
  const L = LABELS[state.lang];
  for (const n in stations) { const k = over[n] || n; withLogo(stations[n].el, LOGO[k], L[k] || ""); }
}
// the step list follows the film: steps already reached are readable, the current one is marked
function updateSteps() {
  const steps = CHAPTERS[state.ch][state.lang].steps || [], t = clamp01(state.t / CHAPTERS[state.ch].seconds);
  let now = -1;
  steps.forEach(([a], i) => { if (t >= a) now = i; });
  const key = `${state.ch}${state.lang}${now}`;
  if (key === lastStep) return;
  lastStep = key;
  sayNow = now >= 0 ? steps[now][1] : CHAPTERS[state.ch][state.lang].say || "";
  [...$("steps").children].forEach((li, i) => {
    li.classList.toggle("done", i < now);
    li.classList.toggle("now", i === now);
    if (i === now) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current");
  });
  const cur = $("steps").children[now];
  if (cur && $("steps").scrollHeight > $("steps").clientHeight) cur.scrollIntoView({ block: "nearest" });
}
function renderText() {
  const u = UI[state.lang], c = CHAPTERS[state.ch], x = c[state.lang];
  document.documentElement.lang = state.lang;
  document.body.classList.toggle("intro", c.key === "intro");
  $("count").textContent = c.key === "intro" ? "" : `${u.chapter} ${state.ch} / ${CHAPTERS.length - 1}`;
  $("title").textContent = x.title;
  $("body").textContent = x.body;
  $("steps").replaceChildren(...(x.steps || []).map(([, text]) => { const li = document.createElement("li"); li.textContent = text; return li; }));
  $("tools").replaceChildren();
  for (const name of c.tools ? c.tools.split(" · ") : []) {
    const chip = document.createElement("span"), low = name.toLowerCase();
    withLogo(chip, (TOOL_LOGO.find(([k]) => low.includes(k)) || [])[1], name);
    $("tools").append(chip);
  }
  $("contact").replaceChildren(...(x.contact ? CONTACT.map(([text, href]) => { const a = document.createElement("a"); a.href = href; a.textContent = text; if (href.startsWith("http")) { a.target = "_blank"; a.rel = "noopener"; } return a; }) : []));
  $("profile").hidden = !PUBLIC;
  $("profile").textContent = u.profile;
  $("start").hidden = state.started;
  $("start").textContent = u.start;
  $("lang").textContent = u.lang;
  $("keys").textContent = u.keys;
  $("prev").setAttribute("aria-label", u.prev);
  $("next").setAttribute("aria-label", u.next);
  $("prev").disabled = state.ch === 0;
  $("next").disabled = state.ch === CHAPTERS.length - 1;
  const ended = !state.playing && state.ch === CHAPTERS.length - 1 && state.t >= c.seconds;
  $("play").setAttribute("aria-label", state.playing ? u.pause : ended ? u.restart : u.play);
  $("playIcon").innerHTML = state.playing ? '<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>' : '<path d="M7 4v16l13-8z"/>';
  [...$("chapters").children].forEach((b, i) => {
    b.setAttribute("aria-current", i === state.ch ? "true" : "false");
    b.setAttribute("aria-label", `${u.chapter} ${i}: ${CHAPTERS[i][state.lang].title}`);
    b.firstChild.textContent = CHAPTERS[i][state.lang].title;
  });
  lastNames = ""; lastStep = ""; lastTag = "-";
}
// If the machine cannot hold a steady frame rate, give up sharpness first and shadows second; smooth motion matters more.
let slowFrames = 0, frames = 0, quality = 2;
function tuneQuality(dt) {
  if (++frames < 90 || quality === 0) return; // let the page settle before judging
  slowFrames = dt > 1 / 38 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
  if (slowFrames < 45) return;
  slowFrames = 0;
  quality--;
  if (quality === 1) { renderer.setPixelRatio(1); resize(); }
  else { sun.castShadow = false; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true; }
}
let lastBar = "";
function updateProgress() {
  const bar = state.ch + ":" + Math.round(clamp01(state.t / CHAPTERS[state.ch].seconds) * 300);
  if (bar === lastBar) return;
  lastBar = bar;
  [...$("chapters").children].forEach((b, i) => {
    const p = i < state.ch ? 1 : i > state.ch ? 0 : clamp01(state.t / CHAPTERS[i].seconds);
    b.lastChild.firstChild.style.width = `${p * 100}%`;
  });
}
function go(i) { state.ch = Math.min(CHAPTERS.length - 1, Math.max(0, i)); state.t = 0; renderText(); }
function setPlaying(v) { state.playing = v; if (v) state.started = true; renderText(); }
function togglePlay() {
  const c = CHAPTERS[state.ch];
  if (!state.playing && state.ch === CHAPTERS.length - 1 && state.t >= c.seconds) go(0);
  setPlaying(!state.playing);
}

function buildInterface() {
  CHAPTERS.forEach((c, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.style.flexGrow = c.seconds;
    b.innerHTML = "<span></span><i><b></b></i>";
    b.addEventListener("click", () => { state.started = true; go(i); });
    $("chapters").append(b);
  });
  $("play").addEventListener("click", togglePlay);
  $("start").addEventListener("click", () => { go(0); setPlaying(true); $("play").focus(); });
  $("prev").addEventListener("click", () => go(state.ch - 1));
  $("next").addEventListener("click", () => go(state.ch + 1));
  $("lang").addEventListener("click", () => { state.lang = state.lang === "en" ? "id" : "en"; renderText(); });
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const onButton = e.target instanceof HTMLButtonElement;
    if (e.key === " " && !onButton) { e.preventDefault(); togglePlay(); }
    else if (e.key === "ArrowRight") go(state.ch + 1);
    else if (e.key === "ArrowLeft") go(state.ch - 1);
    else if (e.key === "Home") go(0);
    else if (e.key.toLowerCase() === "l") $("lang").click();
    else if (e.key.toLowerCase() === "f") { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}); }
  });
}

function resize() {
  const el = $("stage"), w = el.clientWidth, h = el.clientHeight;
  camera.aspect = w / Math.max(1, h);
  // shift the picture away from the caption: right on wide screens, up on phones where the caption sits at the bottom
  if (w > 760) camera.setViewOffset(w, h, -w * 0.13, 0, w, h);
  else camera.setViewOffset(w, h, 0, h * 0.2, w, h);
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
  labelRenderer.setSize(w, h);
}

function textFallback() {
  document.body.classList.add("nowebgl");
  const f = $("fallback");
  f.hidden = false;
  const draw = () => {
    f.replaceChildren();
    const note = document.createElement("p");
    note.textContent = UI[state.lang].noWebgl;
    f.append(note);
    for (const c of CHAPTERS) {
      const x = c[state.lang], h = document.createElement("h2"), p = document.createElement("p");
      h.textContent = x.title; p.textContent = x.body;
      f.append(h, p);
      if (x.steps) { const ol = document.createElement("ol"); for (const [, text] of x.steps) { const li = document.createElement("li"); li.textContent = text; ol.append(li); } f.append(ol); }
      if (c.tools) { const t = document.createElement("p"); t.className = "tools"; t.textContent = c.tools; f.append(t); }
    }
    $("lang").textContent = UI[state.lang].lang;
    document.documentElement.lang = state.lang;
  };
  $("lang").addEventListener("click", () => { state.lang = state.lang === "en" ? "id" : "en"; draw(); });
  draw();
}

$("loading").textContent = UI.en.loading;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  $("stage").append(renderer.domElement);
  labelRenderer = new CSS2DRenderer();
  labelRenderer.domElement.className = "labels";
  $("stage").append(labelRenderer.domElement);
  buildWorld();
  buildMovers();
  buildGuide();
  buildInterface();
  renderText();
  resize();
  addEventListener("resize", resize);
  $("loading").hidden = true;
  requestAnimationFrame(frame);
} catch (err) {
  console.warn("3D scene unavailable:", err);
  $("loading").hidden = true;
  textFallback();
}
