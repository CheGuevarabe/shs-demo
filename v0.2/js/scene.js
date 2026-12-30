/* SHS : scène 3D procédurale.
   Repère voiture : x vers l'avant, y vers le haut, z vers la droite. Unités : mètres.
   Le banc suit les Fig. 1 et 9 de WO 2017/013101, l'écarteur la Fig. 3 de US 10,758,961 B2. */
(function () {
'use strict';
const THREE_URL = 'js/vendor/three.min.js'; // three.js r170, hébergé avec le site
const loadThree = () => window.THREE ? Promise.resolve(window.THREE) : new Promise((ok, ko) => {
  const s = document.createElement('script'); s.src = THREE_URL;
  s.onload = () => ok(window.THREE); s.onerror = () => ko(new Error('three.js introuvable')); document.head.appendChild(s);
});

const COL = { yellow: 0xf2ad00, red: 0xd21a15, black: 0x1b1916, steel: 0x8d9294, chrome: 0xe6e8e8, blue: 0x202936, tyre: 0x141414 };

/* ---------- champ de déformation partagé GPU / CPU ---------- */
const DEFORM = /* glsl */`
uniform vec3 uD; uniform float uC;
float tri(float x){return abs(fract(x)-.5)*4.-1.;}
float zoneW(vec3 p){return smoothstep(.62,2.05,p.x)*mix(.2,1.,smoothstep(-.75,.7,p.z));}
vec3 deform(vec3 p){
  float w=zoneW(p); vec3 o=uD*w; float f=w*(1.-.35*w);
  o.x+=uC*f*.05*tri(p.x*2.3+p.y*1.1+p.z*.7);
  o.y+=uC*f*.075*tri(p.x*2.9-p.z*1.1+.2);
  o.z+=uC*f*.06*tri(p.x*2.5+p.y*1.9);
  float h=smoothstep(.7,.92,p.y)*exp(-pow(abs(p.x-1.36)/.27,2.));
  o.y+=uC*h*.2*mix(.3,1.,smoothstep(-.7,.6,p.z));
  return p+o;
}`;
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

/* interpolation monotone d'une liste [x,valeur] */
function curve(pts) {
  const n = pts.length, x = pts.map(p => p[0]), y = pts.map(p => p[1]), d = [], m = [];
  for (let i = 0; i < n - 1; i++) d[i] = (y[i + 1] - y[i]) / (x[i + 1] - x[i]);
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
  return v => {
    if (v <= x[0]) return y[0]; if (v >= x[n - 1]) return y[n - 1];
    let i = 0; while (v > x[i + 1]) i++;
    const h = x[i + 1] - x[i], t = (v - x[i]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * y[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * y[i + 1] + (t3 - t2) * h * m[i + 1];
  };
}
const TOP = curve([[-1.97, .5], [-1.93, .82], [-1.86, .99], [-1.74, 1.18], [-1.56, 1.38], [-1.3, 1.455], [-.7, 1.49], [-.15, 1.475], [.2, 1.405], [.55, 1.21], [.96, .985], [1.3, .925], [1.62, .85], [1.86, .75], [1.98, .62], [2.05, .46]]);
const BOT = curve([[-1.97, .36], [-1.7, .27], [-1, .2], [1, .2], [1.7, .22], [2.05, .3]]);
const HW = curve([[-1.97, .6], [-1.9, .72], [-1.7, .81], [-1.2, .855], [0, .86], [.9, .86], [1.35, .845], [1.7, .775], [1.9, .67], [2, .55], [2.05, .42]]);
const BELT = curve([[-1.97, .46], [-1.9, .82], [-1.6, .96], [-.9, .945], [.5, .9], [1, .865], [1.35, .82], [1.65, .75], [1.86, .66], [2, .53], [2.05, .42]]);
const RW = curve([[-1.97, .5], [-1.8, .6], [-1.5, .585], [-1, .585], [0, .59], [.4, .61], [.96, .69], [1.3, .69], [1.65, .62], [1.9, .5], [2.05, .32]]);

window.SHS3D = {
async init(canvas) {
const T = await loadThree();
const V3 = (x, y, z) => new T.Vector3(x, y, z);

const R = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.12;
const scene = new T.Scene();
const cam = new T.PerspectiveCamera(28, 1, .1, 80);

/* éclairage : les tubes fluorescents de l'atelier */
{
  const e = new T.Scene(); e.background = new T.Color(0x8f9391);
  const box = (w, h, d, x, y, z, c, i) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i) })); m.position.set(x, y, z); e.add(m); };
  box(40, .2, 40, 0, -4, 0, 0xa8aaaf, 1); box(40, .2, 40, 0, 9, 0, 0x35383a, 1);
  box(.2, 14, 40, -14, 2, 0, 0x2b2d2e, 1); box(.2, 14, 40, 14, 2, 0, 0x9da2a1, 1);
  box(40, 14, .2, 0, 2, -14, 0x24272a, 1); box(40, 5, .2, 0, 0, 14, 0x3c3f41, 1);
  for (const z of [-7, -2.6, 2.6, 7]) box(20, .1, .6, 0, 7.6, z, 0xffffff, 16);
  box(12, 3.4, .1, 3, 4.2, 13.4, 0xffffff, 3.4);
  const p = new T.PMREMGenerator(R); scene.environment = p.fromScene(e, .02).texture; p.dispose();
  scene.environmentIntensity = .72;
}
const sun = new T.DirectionalLight(0xfafcff, 2.5);
sun.position.set(3.5, 8, 5); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 20 });
sun.shadow.bias = -.0004; sun.shadow.normalBias = .02; sun.shadow.radius = 5; scene.add(sun);
const groundMat = new T.ShadowMaterial({ opacity: .3, color: 0x141721 });
const ground = new T.Mesh(new T.PlaneGeometry(60, 60), groundMat);
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

/* ---------- matériaux ---------- */
const U = { uD: { value: V3(0, 0, 0) }, uC: { value: 0 }, uX: { value: 0 }, uHeat: { value: 1 } };
const std = (color, rough = .5, metal = 0, o = {}) => new T.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...o });
const M = {
  yellow: std(COL.yellow, .42, .05), red: std(COL.red, .36, .05), black: std(COL.black, .55, .2), steel: std(COL.steel, .38, .85),
  chrome: std(COL.chrome, .14, 1), blue: std(COL.blue, .5, .1), tyre: std(COL.tyre, .86), rim: std(0xc9cdce, .28, .9), plate: std(0x50524f, .62, .6)
};

function patch(mat, opt = {}) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
${DEFORM}
varying vec3 vRest; varying float vDisp;
${opt.paint ? 'attribute float aT; varying float vT;' : ''}`)
      .replace('#include <beginnormal_vertex>', `
vec3 n0=normalize(normal); vec3 t0=normalize(abs(n0.y)<.9?cross(n0,vec3(0.,1.,0.)):cross(n0,vec3(1.,0.,0.))); vec3 b0=cross(n0,t0);
vec3 q0=deform(position); vec3 objectNormal=normalize(cross(deform(position+t0*.012)-q0,deform(position+b0*.012)-q0));
#ifdef USE_TANGENT
vec3 objectTangent=vec3(tangent.xyz);
#endif`)
      .replace('#include <begin_vertex>', `vec3 transformed=deform(position); vRest=position; vDisp=length(transformed-position);${opt.paint ? 'vT=aT;' : ''}`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
uniform float uX; uniform float uHeat; varying vec3 vRest; varying float vDisp;
${opt.paint ? 'varying float vT;' : ''}
float inn(float d){float w=fwidth(d)+1e-5;return 1.-smoothstep(-w,w,d);}
float line(float d,float w){float a=fwidth(d)+1e-5;return 1.-smoothstep(w,w+a,abs(d));}`)
      .replace('#include <opaque_fragment>', `
float fr=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.2);
${opt.shell ? 'diffuseColor.a*=mix(1.,.05+.6*fr,uX);' : ''}
#include <opaque_fragment>`);
    if (opt.heat) s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
float ht=smoothstep(.01,.085,vDisp)*uHeat; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.02,.02),ht);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance+=vec3(.55,.01,.0)*smoothstep(.01,.085,vDisp)*uHeat;`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
metalnessFactor*=1.-smoothstep(.01,.085,vDisp)*uHeat;`);
    if (opt.paint) s.fragmentShader = s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
float x=vRest.x,y=vRest.y,az=abs(vRest.z),t=abs(vT);
if(az>.5&&t<4.2&&(distance(vec2(x,y),vec2(1.25,.31))<.375||distance(vec2(x,y),vec2(-1.3,.31))<.375)) discard;
float side=max(max(4.16-t,t-4.84),max(-1.5+(t-4.1)*.34-x,x-.8));
float gl=inn(side*.3);
gl=max(gl,inn(max(5.16-t,max(.23-x,x-.94))));
gl=max(gl,inn(max(5.24-t,max(-1.8-x,x+1.45))));
float pil=line(x+.3,.032)*inn(side*.3);
float trim=max(gl,inn(y-.262));
trim=max(trim,inn(max(max(1.93-x,az-.5),max(.33-y,y-.44))));
trim=max(trim,inn(max(max(1.86-x,az-.3),max(.56-y,y-.605))));
float ln=0.;
float body=step(.27,y);
ln=max(ln,line(x-.66,.004)*step(t,4.1)*body);
ln=max(ln,line(x+.3,.004)*step(t,4.1)*body);
float dr=x+1.02+.16*smoothstep(.62,.3,y);
ln=max(ln,line(dr,.004)*step(t,4.1)*step(.5,y));
ln=max(ln,line(t-4.72,.03)*step(.99,x)*step(x,1.8));
ln=max(ln,line(x-1.8,.005)*step(4.72,t));
ln=max(ln,line(x-1.68,.004)*step(t,3.2)*step(y,.6));
ln=max(ln,line(x+1.72,.004)*step(t,3.)*step(y,.66));
ln=max(ln,line(y-.7,.004)*step(x,-1.72));
float hl=inn(max(max(1.6-x+(.78-y)*.5,.40-az),max(.575-y,y-.70)));
float tl=inn(max(max(x+1.69-(y-.8)*.3,.50-az),max(.74-y,y-.97)));
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.013,.014),max(trim,ln*.92));
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03),pil);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.52,.54),hl);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.004,.008),tl);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor=mix(roughnessFactor,.06,max(gl,max(hl,tl))); roughnessFactor=mix(roughnessFactor,.7,pil);`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
metalnessFactor*=1.-max(max(trim,tl),ln);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
float drl=inn(max(max(1.66-x,.44-az),abs(y-.655+(x-1.8)*.12)-.011));
totalEmissiveRadiance+=vec3(1.,.97,.9)*drl*1.6;`);
  };
  mat.customProgramCacheKey = () => 'shs' + JSON.stringify(opt);
  return mat;
}
const depthMat = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
depthMat.onBeforeCompile = s => {
  Object.assign(s.uniforms, U);
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + DEFORM).replace('#include <begin_vertex>', 'vec3 transformed=deform(position);');
};

/* ---------- utilitaires ---------- */
const mesh = (g, m, parent, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; if (parent) parent.add(o); return o; };
const box = (w, h, d, m, p, x, y, z) => mesh(new T.BoxGeometry(w, h, d), m, p, x, y, z);
const cyl = (r, h, m, p, x, y, z, s = 24, r2 = r) => mesh(new T.CylinderGeometry(r2, r, h, s), m, p, x, y, z);
const unit = new T.CylinderGeometry(1, 1, 1, 20); const UP = V3(0, 1, 0); const tmp = V3(0, 0, 0);
const rod = (r, m, p) => { const o = mesh(unit, m, p); o.userData.r = r; return o; };
const place = (o, a, b) => { tmp.subVectors(b, a); const l = tmp.length() || 1e-4; o.position.addVectors(a, b).multiplyScalar(.5); o.scale.set(o.userData.r, l, o.userData.r); o.quaternion.setFromUnitVectors(UP, tmp.divideScalar(l)); };
/* boîte biseautée */
function bev(w, h, d, b = .008) {
  const s = new T.Shape(); s.moveTo(-w / 2 + b, -h / 2 + b); s.lineTo(w / 2 - b, -h / 2 + b); s.lineTo(w / 2 - b, h / 2 - b); s.lineTo(-w / 2 + b, h / 2 - b); s.closePath();
  const g = new T.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2 }); g.translate(0, 0, -d / 2 + b); return g;
}
const bbox = (w, h, d, m, p, x, y, z, b) => mesh(bev(w, h, d, b), m, p, x, y, z);

/* ================= VOITURE ================= */
const rig = new T.Group(); scene.add(rig);       // monte et descend
const car = new T.Group(); rig.add(car);
const shell = [];                                 // tout ce qui devient translucide

{ // carrosserie lissée par sections
  const N = 170, S = 7, K = 7, half = S * K, W = half * 2 + 1, pos = [], at = [], idx = [];
  const sect = x => {
    const b = BOT(x), hw = HW(x), be = Math.min(BELT(x), TOP(x) - .02), top = TOP(x), rw = Math.min(RW(x), hw * .97), cr = mix(.035, .06, ss(1, -.2, x));
    return [V3(0, b, hw * .9), V3(0, b + .07, hw * .975), V3(0, mix(b, be, .55), hw), V3(0, be - .055, hw * .985), V3(0, be, hw * .94), V3(0, Math.max(top - cr, be + .006), rw), V3(0, top - cr * .3, rw * .6), V3(0, top, 0)];
  };
  for (let i = 0; i <= N; i++) {
    const u = i / N, x = mix(-1.97, 2.05, mix(u, .5 - .5 * Math.cos(Math.PI * u), .55));
    const c = new T.CatmullRomCurve3(sect(x), false, 'centripetal');
    const right = []; for (let j = 0; j <= half; j++) right.push(c.getPoint(j / half));
    for (let j = 0; j < W; j++) { const k = j <= half ? j : 2 * half - j, p = right[k], sg = j <= half ? 1 : -1; pos.push(x, p.y, p.z * sg); at.push(k / K * sg || .0001 * sg); }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < W - 1; j++) { const a = i * W + j, b = a + W; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  for (const i of [0, N]) { const c = pos.length / 3; pos.push(i ? 2.06 : -1.98, i ? .385 : .43, 0); at.push(1); for (let j = 0; j < W; j++) { const a = i * W + j, b = i * W + (j + 1) % W; i ? idx.push(a, c, b) : idx.push(a, b, c); } }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('aT', new T.Float32BufferAttribute(at, 1)); g.setIndex(idx); g.computeVertexNormals();
  const paint = patch(new T.MeshPhysicalMaterial({ color: 0xc3c8ca, metalness: .55, roughness: .34, clearcoat: 1, clearcoatRoughness: .06, side: T.DoubleSide }), { paint: true, shell: true });
  const m = mesh(g, paint, car); m.customDepthMaterial = depthMat; m.renderOrder = 5; shell.push(m);
}
const def = (g, mat, o) => { const m = mesh(g, mat, car); m.customDepthMaterial = depthMat; if (o) shell.push(m); return m; };
const G = (g, x, y, z, rz = 0) => { if (rz) g.rotateZ(rz); g.translate(x, y, z); return g; };
{ // accessoires de carrosserie
  const dark = patch(std(0x101112, .4), { shell: true }), body = patch(std(0xc3c8ca, .3, .5), { shell: true });
  for (const s of [1, -1]) {
    const mi = new T.SphereGeometry(1, 20, 14); mi.scale(.075, .062, .1); def(G(mi, .72, .98, s * .97), body, 1);
    def(G(new T.BoxGeometry(.05, .02, .12), .72, .945, s * .89), dark, 1);
    def(G(bev(.15, .022, .03, .006), .02, .815, s * .862), body, 1); def(G(bev(.15, .022, .03, .006), -.78, .84, s * .858), body, 1);
    for (const x of [1.25, -1.3]) { const a = new T.CylinderGeometry(.385, .385, .26, 40, 1, true); a.rotateX(Math.PI / 2); def(G(a, x, .31, s * .66), patch(std(0x0c0c0c, .95, 0, { side: T.DoubleSide }), { shell: true }), 1); }
  }
}
const struct = new T.Group(); car.add(struct);
{ // structure : longerons, traverses, bas de caisse, arceaux
  const st = patch(std(0x9aa0a2, .42, .7), { heat: true });
  const add = g => { const m = mesh(g, st, struct); m.customDepthMaterial = depthMat; return m; };
  const beam = (a, b, h, d) => { const len = Math.abs(b - a); return new T.BoxGeometry(len, h, d, Math.ceil(len * 40), 2, 2).translate((a + b) / 2, 0, 0); };
  for (const s of [1, -1]) {
    add(beam(.62, 1.92, .13, .085).translate(0, .47, s * .46));
    add(beam(-1.9, -.95, .11, .08).translate(0, .42, s * .48));
    add(beam(-1.05, .92, .12, .1).translate(0, .27, s * .74));
    add(beam(.9, 1.56, .06, .05).translate(0, .73, s * .66));
    const tube = f => { const p = []; for (let i = 0; i <= 22; i++) p.push(f(i / 22)); add(new T.TubeGeometry(new T.CatmullRomCurve3(p), 44, .028, 10)); };
    tube(u => { const x = mix(.92, -1.72, u); return V3(x, TOP(x) - .09, s * (RW(x) - .03)); });
    tube(u => { const x = mix(-.34, -.3, u); return V3(x, mix(.3, TOP(x) - .09, u), s * mix(HW(x) - .09, RW(x) - .03, ss(.45, 1, u))); });
    tube(u => V3(mix(.86, .9, u), mix(.3, .9, u), s * (HW(.9) - .09)));
    tube(u => { const x = mix(-1.25, -1.5, u); return V3(x, mix(.42, TOP(x) - .09, u), s * mix(.74, RW(x) - .03, ss(.4, 1, u))); });
    const tw = new T.CylinderGeometry(.085, .11, .34, 24, 6); add(tw.translate(1.25, .62, s * .56));
  }
  add(new T.BoxGeometry(.08, .14, .92, 4, 2, 40).translate(1.9, .47, 0));
  add(new T.BoxGeometry(.06, .08, .98, 2, 2, 20).translate(.72, .37, 0));
  add(new T.BoxGeometry(.05, .46, 1.36, 2, 6, 20).translate(.84, .62, 0));
  add(new T.BoxGeometry(1.95, .025, 1.4, 20, 1, 8).translate(-.1, .27, 0));
  for (const x of [-.4, -1]) add(new T.BoxGeometry(.08, .05, 1.38).translate(x, .3, 0));
  add(new T.BoxGeometry(.08, .1, 1.1).translate(-1.86, .42, 0));
  // moteur, simplifié
  const en = new T.Group(); struct.add(en); en.position.set(1.33, .56, -.03);
  bbox(.36, .3, .56, M.plate, en, 0, 0, 0, .02); bbox(.24, .1, .5, M.black, en, 0, .2, 0, .02); bbox(.3, .16, .36, M.steel, en, 0, -.2, 0, .02);
  for (const [z, y, r] of [[.3, .06, .07], [.3, -.11, .09]]) { const c = cyl(r, .04, M.steel, en, .05, y, z); c.rotation.x = Math.PI / 2; }
  for (let i = 0; i < 4; i++) { const c = cyl(.02, .22, M.steel, en, -.2, .03, -.18 + i * .12, 12); c.rotation.z = 1.1; }
}
/* roues */
const wheels = [];
{
  const prof = [[.2, -.1], [.27, -.105], [.3, -.09], [.31, -.06], [.31, .06], [.3, .09], [.27, .105], [.2, .1]].map(p => new T.Vector2(p[0], p[1]));
  const tyre = new T.LatheGeometry(prof, 56).rotateX(Math.PI / 2);
  const rimG = new T.LatheGeometry([[.205, -.1], [.19, -.08], [.185, .05], [.205, .095]].map(p => new T.Vector2(p[0], p[1])), 48).rotateX(Math.PI / 2);
  const sp = new T.Shape(); sp.moveTo(-.028, .02); sp.lineTo(-.045, .195); sp.lineTo(.045, .195); sp.lineTo(.028, .02); sp.closePath();
  const spG = new T.ExtrudeGeometry(sp, { depth: .02, bevelEnabled: true, bevelSize: .006, bevelThickness: .008, bevelSegments: 2 });
  const rimM = M.rim.clone(); rimM.side = T.DoubleSide;
  for (const x of [1.25, -1.3]) for (const s of [1, -1]) {
    const w = new T.Group(); w.position.set(x, .31, s * .755); if (s < 0) w.rotation.y = Math.PI; car.add(w); wheels.push(w);
    const sp0 = new T.Group(); w.add(sp0); w.userData.spin = sp0;
    mesh(tyre, M.tyre, sp0); mesh(rimG, rimM, sp0);
    for (let i = 0; i < 5; i++) mesh(spG, M.rim, sp0, 0, 0, .055).rotation.z = i * Math.PI * .4;
    const hub = cyl(.045, .05, M.rim, sp0, 0, 0, .065); hub.rotation.x = Math.PI / 2;
    const disc = cyl(.15, .015, M.steel, sp0, 0, 0, .0, 40); disc.rotation.x = Math.PI / 2;
  }
}

/* ================= BANC ================= */
function perforated(len, h, th, step = .1, r = .013) {
  const s = new T.Shape(); s.moveTo(-len / 2, -h / 2); s.lineTo(len / 2, -h / 2); s.lineTo(len / 2, h / 2); s.lineTo(-len / 2, h / 2); s.closePath();
  const n = Math.floor((len - .1) / step);
  for (let i = 0; i <= n; i++) for (const y of [-h / 2 + .04, h / 2 - .04]) { const p = new T.Path(); p.absarc(-n * step / 2 + i * step, y, r, 0, Math.PI * 2, true); s.holes.push(p); }
  return new T.ExtrudeGeometry(s, { depth: th, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, -th / 2);
}
const COLX = 2.62, COLZ = 1.8, BZ = .755, BW = .48;
{
  const fl = perforated(5.1, .25, .014), cr = perforated(3.0, .25, .014);
  for (const s of [1, -1]) {
    for (const e of [1, -1]) mesh(fl, M.yellow, rig, 0, -.085, s * BZ + e * BW / 2);
    box(5.1, .014, BW, M.plate, rig, 0, -.007, s * BZ);
    for (let i = 0; i < 3; i++) box(.7, .012, BW - .06, M.black, rig, [-1.3, .05, 1.25][i], .003, s * BZ);
    for (const e of [1, -1]) mesh(cr, M.yellow, rig, s * COLX + e * .09, -.12, 0).rotation.y = Math.PI / 2;
    box(.18, .014, 3.0, M.yellow, rig, s * COLX, -.12, 0);
    for (const z of [1, -1]) { // colonnes fixes
      const c = new T.Group(); c.position.set(s * COLX, 0, z * (COLZ + .1)); scene.add(c);
      bbox(.2, 2.5, .17, M.red, c, 0, 1.25, 0, .012); box(.05, 2.4, .02, M.black, c, 0, 1.24, -z * .082);
      bbox(.44, .03, .4, M.red, c, 0, .015, 0, .006); bbox(.27, .13, .25, M.blue, c, 0, 2.56, 0, .015);
      const mo = cyl(.075, .24, M.blue, c, s * .02, 2.62, z * .2); mo.rotation.x = Math.PI / 2; cyl(.06, .03, M.black, c, s * .02, 2.62, z * .335).rotation.x = Math.PI / 2;
      bbox(.14, .14, .36, M.black, rig, s * COLX, -.12, z * (COLZ - .16), .01);
    }
  }
}
/* équerres : bras, montant articulé, vérin, collier */
const brackets = [];
function makeBracket(name) {
  const g = new T.Group(); rig.add(g);
  bbox(.95, .13, .13, M.red, g, .3, -.33, 0, .008); bbox(.16, .2, .24, M.red, g, .02, -.24, 0, .01);
  const post = new T.Group(); post.position.set(.74, -.33, 0); g.add(post);
  bbox(.125, 1.75, .125, M.red, post, 0, .8, 0, .008);
  for (let i = 0; i < 10; i++) { const h = cyl(.016, .128, M.black, post, 0, .45 + i * .12, 0, 12); h.rotation.x = Math.PI / 2; }
  const pin = cyl(.045, .2, M.chrome, g, .74, -.33, 0); pin.rotation.x = Math.PI / 2;
  const collar = new T.Group(); post.add(collar); bbox(.2, .05, .24, M.steel, collar, 0, 0, 0, .006); bbox(.03, .1, .1, M.steel, collar, -.09, .02, 0, .004);
  const ram = rod(.05, M.yellow, g), pis = rod(.026, M.chrome, g);
  const b = { name, g, post, collar, ram, pis, pull: 0, x: 0, z: 0, ry: 0, h: .9 };
  b.update = () => {
    g.position.set(b.x, 0, b.z); g.rotation.y = b.ry; post.rotation.z = -b.pull * .13; collar.position.y = b.h + .33;
    const a = V3(.14, -.24, 0), p = V3(.74, -.33, 0).add(V3(-.06, .52, 0).applyAxisAngle(V3(0, 0, 1), post.rotation.z)), m = a.clone().lerp(p, .62);
    place(ram, a, m); place(pis, m, p);
  };
  b.anchor = () => { g.updateMatrixWorld(true); return collar.localToWorld(V3(-.12, .02, 0)); };
  brackets.push(b); return b;
}
const bF = makeBracket('avant'), bR = makeBracket('droite'), bL = makeBracket('gauche');
/* rails rouges de coulissement */
for (const s of [1, -1]) { box(3.6, .035, .03, M.red, rig, .2, -.16, s * (BZ + BW / 2 + .025)); box(3.6, .035, .03, M.red, rig, .2, -.05, s * (BZ + BW / 2 + .025)); }

/* chaîne instanciée */
const LINKS = 64, chain = new T.InstancedMesh(new T.TorusGeometry(.026, .0085, 8, 16).scale(1.55, 1, 1), M.steel, LINKS);
chain.castShadow = true; chain.frustumCulled = false; scene.add(chain);
const hook = new T.Group(); scene.add(hook); bbox(.1, .12, .15, M.chrome, hook, 0, 0, 0, .012);
const mt = new T.Matrix4(), qa = new T.Quaternion(), qb = new T.Quaternion(), XX = V3(1, 0, 0), one = V3(1, 1, 1);
function layChain(a, b, sag) {
  const L = a.distanceTo(b), n = Math.min(LINKS, Math.max(2, Math.round(L * (1 + sag * .25) / .068))), at = u => { const p = a.clone().lerp(b, u); p.y -= Math.sin(Math.PI * u) * sag * .32; return p; };
  chain.count = n;
  for (let i = 0; i < n; i++) {
    const u = (i + .5) / n, p = at(u), d = at(Math.min(1, u + .02)).sub(at(Math.max(0, u - .02))).normalize();
    qa.setFromUnitVectors(XX, d); qb.setFromAxisAngle(XX, i % 2 ? Math.PI / 4 : -Math.PI / 4); mt.compose(p, qa.multiply(qb), one); chain.setMatrixAt(i, mt);
  }
  chain.instanceMatrix.needsUpdate = true;
}

/* fixation */
const fix = [];
for (const s of [1, -1]) {
  const bar = new T.Group(); rig.add(bar); bbox(1.72, .06, .05, M.red, bar, 0, 0, 0, .006); fix.push({ o: bar, x: -.06, y: .17, z: s * .775, s, k: 0 });
  for (const x of [.52, -.66]) {
    const c = new T.Group(); rig.add(c);
    bbox(.17, .04, BW + .1, M.red, c, 0, .035, 0, .006); for (const e of [1, -1]) bbox(.17, .2, .02, M.red, c, 0, -.05, e * (BW / 2 + .035), .004);
    cyl(.024, .17, M.steel, c, 0, .1, s * .02, 18); cyl(.05, .035, M.chrome, c, 0, .07, s * .02, 6);
    bbox(.15, .085, .035, M.steel, c, 0, .19, s * .055, .006); bbox(.15, .085, .035, M.steel, c, 0, .19, -s * .015, .006);
    for (const bx of [-.045, .045]) { const b = cyl(.014, .13, M.chrome, c, bx, .2, s * .02, 6); b.rotation.x = Math.PI / 2; }
    for (let i = -1; i < 2; i += 2) { const h = cyl(.018, .03, M.chrome, c, i * .05, -.06, s * (BW / 2 + .05), 6); h.rotation.x = Math.PI / 2; }
    fix.push({ o: c, x, y: 0, z: s * BZ, s, k: 1 });
  }
}

/* mesure : cibles, règle, faisceaux */
const meas = new T.Group(); rig.add(meas);
const glow = new T.MeshBasicMaterial({ color: 0xd3131b, transparent: true, opacity: 0, depthWrite: false });
const beamM = new T.MeshBasicMaterial({ color: 0xfff3c4, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide, blending: T.NormalBlending });
{
  const c = document.createElement('canvas'); c.width = c.height = 128; const k = c.getContext('2d'); k.fillStyle = '#0b0b0b'; k.fillRect(0, 0, 128, 128); k.fillStyle = '#f1f1f1';
  [[24, 28, 9], [58, 22, 12], [98, 30, 9], [34, 62, 13], [72, 58, 8], [104, 66, 13], [22, 98, 9], [60, 96, 13], [100, 102, 9]].forEach(p => { k.beginPath(); k.arc(p[0], p[1], p[2], 0, 7); k.fill(); });
  const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; const tm = [M.black, M.black, M.black, M.black, new T.MeshBasicMaterial({ map: tx }), M.black];
  for (const x of [1.25, -1.3]) for (const s of [1, -1]) {
    const g = new T.Group(); g.position.set(x, .31, s * .9); if (s < 0) g.rotation.y = Math.PI; meas.add(g);
    for (let i = 0; i < 3; i++) { const a = bbox(.022, .27, .022, M.chrome, g, Math.sin(i * 2.094) * .135, Math.cos(i * 2.094) * .135, 0, .004); a.rotation.z = -i * 2.094; }
    cyl(.05, .05, M.steel, g, 0, 0, .02).rotation.x = Math.PI / 2;
    const t = new T.Mesh(new T.BoxGeometry(.2, .2, .025), tm); t.position.set(0, -.02, .1); t.rotation.y = .25; g.add(t);
    const l = new T.Mesh(unit, glow); l.scale.set(.006, 3.2, .006); l.rotation.z = Math.PI / 2; l.position.set(x + 1.6 * (x > 0 ? 1 : 1), .31, s * 1.02); meas.add(l);
  }
  bbox(3.9, .06, .16, M.chrome, meas, 0, .06, 0, .006); const cart = new T.Group(); meas.add(cart); bbox(.2, .09, .3, M.red, cart, 0, .12, 0, .01); cyl(.016, .13, M.chrome, cart, 0, .2, .1); cyl(.016, .13, M.chrome, cart, 0, .2, -.1); meas.userData.cart = cart;
  for (const s of [1, -1]) { const h = new T.Mesh(new T.ConeGeometry(.42, 2.4, 32, 1, true).rotateZ(Math.PI / 2).translate(1.2, 0, 0), beamM); h.position.set(1.95, .64, s * .52); h.rotation.z = -.03; meas.add(h); }
}

/* écarteur à l'échelle, présenté dans le longeron droit */
const mini = new T.Group(); car.add(mini); mini.visible = false;
{ const c = cyl(.045, .42, M.steel, mini, .3, 0, 0, 28); c.rotation.z = Math.PI / 2; bbox(.17, .1, .08, M.yellow, mini, .02, 0, 0, .006); const e = cyl(.05, .03, M.red, mini, .5, 0, 0, 28); e.rotation.z = Math.PI / 2;
  mesh(new T.TubeGeometry(new T.CatmullRomCurve3([V3(.52, 0, 0), V3(.7, -.02, .02), V3(.95, -.25, .1), V3(1.2, -.7, .2)]), 40, .013, 10), M.black, mini); }

/* ================= ÉCARTEUR ================= */
const tool = new T.Group(); scene.add(tool); tool.visible = false;
const TL = {};
{
  const SL = .247, ex = (pts, d, m, p, bv = .012) => { const s = new T.Shape(); pts.forEach((q, i) => i ? s.lineTo(q[0], q[1]) : s.moveTo(q[0], q[1])); s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: d - 2 * bv, bevelEnabled: true, bevelSize: bv, bevelThickness: bv, bevelOffset: -bv, bevelSegments: 2 }); g.translate(0, 0, -d / 2 + bv); return mesh(g, m, p); };
  const h = .28, lo = h - SL * .85;
  const redM = std(0xd01820, .28, .35), yel = std(COL.yellow, .32, .15), dk = std(0x34363a, .4, .7), body = std(0x77797c, .33, .9), ghost = std(0x77797c, .33, .9, { transparent: true, opacity: 1, side: T.DoubleSide });
  // tige : deux biseaux, comme sur la Fig. 3
  TL.rod = ex([[-2.2, -h], [0, -h], [.85, -lo], [.85, -h], [1.7, -lo], [1.7, lo], [.85, h], [.85, lo], [0, h], [-2.2, h]], .42, redM, tool);
  // plaques complémentaires et couches amovibles
  TL.up = new T.Group(); TL.dn = new T.Group(); tool.add(TL.up, TL.dn);
  const pl = [[0, h], [.85, lo], [.85, h], [1.7, lo], [1.7, .52], [0, .52]];
  ex(pl, .62, yel, TL.up); ex(pl.map(p => [p[0], -p[1]]).reverse(), .62, yel, TL.dn);
  for (const [g, s] of [[TL.up, 1], [TL.dn, -1]]) { bbox(1.86, .19, .84, dk, g, .85, s * .625, 0, .018); for (const x of [.45, 1.25]) { cyl(.075, .02, M.black, g, x, s * .722, 0); } }
  // support : tête creuse et corps de vérin
  bbox(.13, 1.02, .84, body, tool, -.1, 0, 0, .012).visible = true;
  const fr = new T.Shape(); fr.moveTo(-.42, -.51); fr.lineTo(.42, -.51); fr.lineTo(.42, .51); fr.lineTo(-.42, .51); fr.closePath(); const ho = new T.Path(); ho.absarc(0, 0, .31, 0, 7, true); fr.holes.push(ho);
  const fe = mesh(new T.ExtrudeGeometry(fr, { depth: .16, bevelEnabled: true, bevelSize: .01, bevelThickness: .01, curveSegments: 40 }), body, tool, 1.82, 0, 0); fe.rotation.y = Math.PI / 2;
  bbox(1.9, 1.02, .05, body, tool, .87, 0, -.395, .01); TL.wall = bbox(1.9, 1.02, .05, ghost, tool, .87, 0, .395, .01);
  const cy = new T.CylinderGeometry(.5, .5, 2.3, 64, 1, true, Math.PI * .5, Math.PI); cy.rotateZ(Math.PI / 2); mesh(cy, std(0x77797c, .33, .9, { side: T.DoubleSide }), tool, -1.3, 0, 0);
  const cy2 = new T.CylinderGeometry(.5, .5, 2.3, 64, 1, true, -Math.PI * .5, Math.PI); cy2.rotateZ(Math.PI / 2); TL.body = mesh(cy2, ghost, tool, -1.3, 0, 0);
  const cap = cyl(.5, .1, body, tool, -2.47, 0, 0, 64); cap.rotation.z = Math.PI / 2; cyl(.09, .3, M.chrome, tool, -2.62, 0, 0).rotation.z = Math.PI / 2;
  const hose = new T.TubeGeometry(new T.CatmullRomCurve3([V3(-2.7, 0, 0), V3(-2.95, .02, 0), V3(-3.12, .28, -.05), V3(-3.15, 1.2, -.3), V3(-3.2, 4, -.8)]), 60, .075, 14); mesh(hose, M.black, tool);
  TL.ghost = ghost;
  // ressorts
  TL.spr = [];
  for (const x of [.1, 1.6]) { const p = []; for (let i = 0; i <= 130; i++) { const a = i / 130 * Math.PI * 2 * 9; p.push(V3(Math.cos(a) * .045, i / 130 - .5, Math.sin(a) * .045)); } const s = mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p), 260, .011, 7), M.chrome, tool, x, 0, .29); TL.spr.push(s); }
  // longeron plissé
  const wg = () => new T.PlaneGeometry(5.6, 1.12, 150, 6).rotateX(-Math.PI / 2).translate(.75, 0, 0);
  const lm = std(0xa9aeb0, .36, .75, { side: T.DoubleSide, vertexColors: true });
  TL.wt = mesh(wg(), lm, tool); TL.wb = mesh(wg(), lm, tool); TL.rest = TL.wt.geometry.attributes.position.array.slice();
  for (const m of [TL.wt, TL.wb]) m.geometry.setAttribute('color', new T.BufferAttribute(new Float32Array(TL.rest.length).fill(1), 3));
  const bk = mesh(new T.PlaneGeometry(5.6, 1.9), std(0x5d6163, .45, .8), tool, .75, 0, -.56); bk.receiveShadow = true;
  TL.dent = x => .235 * Math.exp(-Math.pow((x - .62) / .2, 2)) + .16 * Math.exp(-Math.pow((x - 1.32) / .16, 2)) - .07 * Math.exp(-Math.pow((x - 2.15) / .22, 2)) - .06 * Math.exp(-Math.pow((x + .3) / .22, 2));
  TL.set = o => {
    const s = o * .85, d = s * SL; TL.rod.position.x = s; TL.up.position.y = d; TL.dn.position.y = -d; TL.spr.forEach(q => q.scale.set(1, .98 + 2 * d, 1));
    const plate = .72 + d, k = Math.pow(1 - o, .8);
    for (const [m, sg] of [[TL.wt, 1], [TL.wb, -1]]) {
      const p = m.geometry.attributes.position, c = m.geometry.attributes.color;
      for (let i = 0; i < p.count; i++) {
        const x = TL.rest[i * 3], z = TL.rest[i * 3 + 2], wv = 1 + .12 * Math.sin(z * 7 + x * 3); let dd = TL.dent(x) * k * wv, y = .955 - dd;
        if (x > -.08 && x < 1.78) y = Math.max(y, plate + .008); p.setY(i, sg * y);
        const q = Math.min(1, Math.abs(.955 - y) / .12); c.setXYZ(i, 1, 1 - q * .86, 1 - q * .88);
      }
      p.needsUpdate = c.needsUpdate = true; m.geometry.computeVertexNormals();
    }
  };
  tool.position.set(0, 0, 0); TL.set(.18);
}

/* ================= ÉTAT ================= */
const S = { // valeurs courantes, amorties
  lift: .5, dx: -.34, dy: .1, dz: -.16, c: 1, xray: 0, fix: 0, pull: 0, meas: 0, slack: 1, roll: 0, side: 0, front: 1, mini: 0, open: .18, cut: 1,
  px: 5, py: 2, pz: 7, tx: 0, ty: .8, tz: 0, fov: 28, sx: 0, sy: 0,
  bFx: COLX + .1, bFz: .5, bFh: .7, bRx: .6, bRz: 1.02, bRh: .7, bLx: -.9, bLz: -1.02, bLh: .8
};
const target = { ...S }; let mode = 'car', dir = 'x+', lastOpen = -1, shake = 0, W = 1, H = 1, dirty = 3, xr = false, quality = 1, slow = 0;
const JD = p => { // portage CPU du champ de déformation, sans les plis
  const w = ss(.62, 2.05, p.x) * mix(.2, 1, ss(-.75, .7, p.z)); return V3(p.x + S.dx * w, p.y + S.dy * w, p.z + S.dz * w); };
const HOOK = V3(2.03, .47, .5);

function resize() {
  W = canvas.clientWidth || 1; H = canvas.clientHeight || 1; R.setPixelRatio(Math.min(devicePixelRatio || 1, W < 821 ? 1.6 : 1.75) * quality); R.setSize(W, H, false); cam.aspect = W / H; dirty = 3;
}
new ResizeObserver(resize).observe(canvas); resize();

function step(dt, instant) {
  const a = instant ? 1 : 1 - Math.exp(-dt * 6.5); let mv = 0;
  for (const k in S) { const d = target[k] - S[k]; if (Math.abs(d) > 1e-4) { S[k] += d * a; mv = 1; } else S[k] = target[k]; }
  if (mv || shake > .001) dirty = Math.max(dirty, 2);
  if (!dirty) return false; dirty--;
  // machine modeste : on baisse la résolution avant de perdre en fluidité
  if (dt > .03 && dt < .049) { if (++slow > 40 && quality > .6) { quality -= .15; slow = 0; resize(); } } else if (slow > 0) slow -= .5;

  rig.visible = mode === 'car'; tool.visible = mode === 'tool'; chain.visible = hook.visible = mode === 'car';
  scene.children.forEach(o => { if (o.isGroup && o !== rig && o !== tool && o !== hook) o.visible = mode === 'car'; });
  ground.visible = mode === 'car';

  if (mode === 'car') {
    rig.position.y = S.lift; U.uD.value.set(S.dx, S.dy, S.dz); U.uC.value = S.c; U.uX.value = S.xray; U.uHeat.value = S.xray; bR.g.visible = bL.g.visible = S.side > .02; bF.g.visible = S.front > .02; mini.visible = S.mini > .02; mini.position.set(2.0 + (1 - S.mini) * .9, .47, .46);
    car.position.x = S.roll; wheels.forEach((w, i) => w.userData.spin.rotation.z = -S.roll / .31 * (i % 2 ? -1 : 1));
    const want = S.xray > .01; if (want !== xr) { xr = want; shell.forEach(m => { m.material.transparent = want; m.material.depthWrite = !want; m.castShadow = !want || m === shell[0]; m.material.needsUpdate = true; }); }
    fix.forEach(f => { const o = 1 - ss(0, 1, S.fix); f.o.position.set(f.x, f.y - (f.k ? 0 : o * .1), f.z + f.s * o * 1.1); f.o.visible = S.fix > .02; });
    const u = S.meas; meas.visible = u > .01; glow.opacity = u * .85; beamM.opacity = u * .2; meas.children.forEach(c => { if (c.isGroup && c !== meas.userData.cart) c.scale.setScalar(Math.max(.001, ss(0, .8, u))); });
    meas.userData.cart.position.x = Math.sin(performance.now() / 1400) * 1.1; if (u > .01) dirty = 2;
    Object.assign(bF, { x: S.bFx + (1 - S.front) * 3, z: S.bFz, h: S.bFh, ry: 0, pull: dir === 'x+' || dir[0] === 'y' ? S.pull : 0 });
    Object.assign(bR, { x: S.bRx, z: S.bRz + (1 - S.side) * 3, h: S.bRh, ry: -Math.PI / 2, pull: dir === 'z+' || dir === 'x-' ? S.pull : 0 });
    Object.assign(bL, { x: S.bLx, z: S.bLz - (1 - S.side) * 3, h: S.bLh, ry: Math.PI / 2, pull: dir === 'z-' ? S.pull : 0 });
    brackets.forEach(b => b.update());
    const p = JD(HOOK); p.x += S.roll; p.y += S.lift; hook.position.copy(p);
    const to = dir === 'z+' || dir === 'x-' ? bR.anchor() : dir === 'z-' ? bL.anchor() : dir === 'y-' ? V3(COLX + .02, S.lift - .1, .62) : bF.anchor();
    if (dir !== 'y-') dir === 'z+' ? p.z += .08 : dir === 'z-' ? p.z -= .08 : p.x += .05;
    chain.visible = hook.visible = S.slack < .999; layChain(p, to, Math.max(0, S.slack) * (1 - S.pull * .92));
  } else {
    if (Math.abs(S.open - lastOpen) > .0005) { TL.set(S.open); lastOpen = S.open; }
    TL.ghost.opacity = 1 - S.cut; TL.wall.visible = TL.body.visible = S.cut < .98; TL.ghost.depthWrite = S.cut < .1;
  }
  const j = shake > .001 ? shake * .012 : 0; shake *= .86;
  cam.position.set(S.px + (Math.random() - .5) * j, S.py + (Math.random() - .5) * j, S.pz); cam.lookAt(S.tx, S.ty, S.tz);
  cam.fov = S.fov; cam.setViewOffset(W, H, -S.sx * W, -S.sy * H, W, H); cam.updateProjectionMatrix();
  R.render(scene, cam); return true;
}

const v = V3(0, 0, 0);
const project = (x, y, z) => { v.set(x, y, z).project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
return {
  target, S, step, COLX,
  set(o) { Object.assign(target, o); },
  jump(o) { Object.assign(target, o); Object.assign(S, o); dirty = 3; },
  mode(m) { if (m !== mode) { mode = m; dirty = 3; } },
  dir(d) { if (d !== dir) { dir = d; dirty = 3; } },
  shake(k) { shake = Math.max(shake, k); },
  wake() { dirty = 3; },
  info: () => R.info.render,
  toolPoints() { const d = S.open * .85 * .247, s = S.open * .85; return [project(-1.1 + s, -.05, .22), project(.95, -(.44 + d), .32), project(1.6, .12, .3), project(.62, .9, .5)]; }
};
}};
})();

