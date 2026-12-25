import * as THREE from 'three';
import { Nav } from './nav.js';
import { VIDEOS, GENRE } from './videos.js';
import { PLANS } from './plans.js';
import { P360 } from './pistes360.js';
import { PASSAGES, MATOS } from './passages.js';
import { TECH, S as SRCT } from './technique.js';
import { ZONES, SRC } from './accidents.js';
const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)];
const [T, V] = await Promise.all(['tuiles.json', 'voie.json'].map(f => fetch(f).then(r => r.json())));
const N = T.n, S = T.s, NV = N + 1, petit = innerWidth < 900;
// repère : x = est, z = -nord, y = altitude, origine au centre
const PX = p => p[0] - S / 2, PZ = p => S / 2 - p[1];
const smooth = t => t * t * (3 - 2 * t), clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const ren = new THREE.WebGLRenderer({ canvas: $('#vue'), antialias: true });
ren.setPixelRatio(Math.min(devicePixelRatio, petit ? 1.5 : 1.25));
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(48, 1, 1, 40000);
let sale = 3; const redessine = (n = 3) => { sale = Math.max(sale, n); };
const ctl = new Nav(cam, ren.domElement, (x, z) => sol(x, z), () => redessine(), S);

// ---------- lumière et terrain ----------
const vide = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); vide.needsUpdate = true;
const U = { hiver: { value: 1 }, pentes: { value: 0 }, sol: { value: new THREE.Vector3() }, solC: { value: new THREE.Color() }, amb: { value: new THREE.Color() }, brume: { value: new THREE.Color() },
  omA: { value: vide }, omB: { value: vide }, omK: { value: 0 }, pente: { value: vide }, sm: { value: null }, smM: { value: new THREE.Matrix4() }, smP: { value: new THREE.Vector4(0, 1, 0, 0) }, tRoche: { value: vide }, tNeige: { value: vide } };
const BRUIT = `
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float bruit(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*abs(bruit(p)*2.-1.);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.52;}return s;}`;
const VS = `varying vec3 vP,vN;varying vec2 vU;void main(){vU=uv;vN=normal;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const FS = `precision highp float;uniform sampler2D map,omA,omB,pente,tRoche,tNeige;uniform highp sampler2D sm;uniform mat4 smM;uniform vec4 smP;uniform float hiver,pentes,omK;uniform vec3 sol,solC,amb,brume;varying vec3 vP,vN;varying vec2 vU;${BRUIT}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
 vec3 n=normalize(vN),ph=texture2D(map,vU,1.6*(1.-smoothstep(12.,90.,distance(cameraPosition,vP)))).rgb;vec2 g=vec2(vP.x/${S.toFixed(1)}+.5,.5-vP.z/${S.toFixed(1)});
 float d=distance(cameraPosition,vP),l=dot(ph,vec3(.3,.59,.11));
 float om=mix(texture2D(omA,g).r,texture2D(omB,g).r,omK);
 // ombres nettes autour de l'observateur
 if(smP.x>0.){vec3 q=(smM*vec4(vP+n*(.12+smP.y*2.2),1.)).xyz;vec2 bo=smoothstep(vec2(0.),vec2(.08),min(q.xy,1.-q.xy));float z=bo.x*bo.y;
  if(z>0.){float s=0.;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)s+=step(q.z-smP.z,texture2D(sm,q.xy+vec2(i,j)*smP.w*1.1).r);om=min(om,mix(1.,s/9.,z));}}
 // de près : textures de roche et de neige, sous les 20-50 cm mesurés
 float pres=1.-smoothstep(90.,420.,d),clR=.5,hN=.5;vec3 nR=n,nS=n;
 vec3 dx=dFdx(vP),dy=dFdy(vP);
 if(pres>0.){
  vec3 w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z;vec3 b=vec3(0.);clR=0.;
  for(int k=0;k<2;k++){float e=k==0?.23:.041,f=k==0?.55:.45;vec3 q=vP*e+float(k)*.37,qx=dx*e,qy=dy*e;
   vec3 a=textureGrad(tRoche,q.zy,qx.zy,qy.zy).rgb,c=textureGrad(tRoche,q.xz,qx.xz,qy.xz).rgb,g3=textureGrad(tRoche,q.xy,qx.xy,qy.xy).rgb;
   clR+=f*(a.b*w.x+c.b*w.y+g3.b*w.z);a.rg=a.rg*2.-1.;c.rg=c.rg*2.-1.;g3.rg=g3.rg*2.-1.;
   b+=f*(w.x*vec3(0.,a.g,a.r)+w.y*vec3(c.r,0.,c.g)+w.z*vec3(g3.r,g3.g,0.));}
  nR=normalize(n+b*1.7*pres);clR=mix(.5,clR,pres);
  vec2 s=vP.xz*.115,u=mat2(.8,.6,-.6,.8)*vP.xz*.52;mat2 m=mat2(.8,.6,-.6,.8);
  vec3 a=textureGrad(tNeige,s,dx.xz*.115,dy.xz*.115).rgb,c=textureGrad(tNeige,u,m*dx.xz*.52,m*dy.xz*.52).rgb;
  float p2=1.-smoothstep(25.,220.,d);vec2 g4=((a.rg*2.-1.)*.75+(c.rg*2.-1.)*.4*(1.-smoothstep(8.,60.,d)))*p2;nS=normalize(n+vec3(g4.x,0.,-g4.y)*.62);hN=mix(.5,a.b,p2);
 }
 // photo : les ombres figées de la prise de vue sont éclaircies
 vec3 cl=ph/max(l,.03)*mix(pow(l,.62)*.92,l,smoothstep(.45,.8,l));
 vec3 teinte=mix(vec3(1.),clamp(ph/max(l,.04),.75,1.3),.55);
 float det=smoothstep(.02,.45,l);
 vec3 roche=vec3(.21,.185,.165)*teinte*(.55+1.15*det)*(.25+1.5*clR);
 float vert=smoothstep(.0,.035,ph.g-max(ph.r,ph.b))*(1.-smoothstep(2050.,2300.,vP.y));
 float nphoto=smoothstep(.5,.72,l)*smoothstep(-.06,.02,ph.b-ph.r);
 float br=(bruit(vP.xz*.35)-.5)*.13+(bruit(vP.xz*.045)-.5)*.12+(.5-clR)*.55;
 float nei=smoothstep(.56,.70,n.y+br);nei=max(nei,nphoto*smoothstep(.3,.5,n.y));
 // en altitude la photo decide : neige claire ou bleutee = neige, meme en pente raide
 float vn=max(smoothstep(.26,.4,l),smoothstep(.015,.06,ph.b-ph.r)*smoothstep(.1,.18,l)),haute=smoothstep(3830.,3950.,vP.y);nei=mix(nei,max(vn,nei*smoothstep(.8,.92,n.y)),haute);
 nei*=1.-.72*vert*smoothstep(.0,1.,1.-smoothstep(.25,.45,l));
 vec3 neige=vec3(.74,.785,.85)*(.965+.05*bruit(vec2(vP.x*.06+vP.z*.02,vP.z*.22)));
 n=normalize(mix(nR,nS,nei));float nl=max(dot(n,sol),0.);
 neige*=.70+.22*hN;
 vec3 lum=solC*nl*om+amb*(.62+.38*n.y)+solC*.07*(1.-n.y)*max(sol.y,0.);
 vec3 cH=mix(roche,neige,nei)*lum;
 vec3 cP=pow(cl,vec3(2.2))*(.45+1.1*clR)*(solC*(.25+.75*nl)*mix(.45,1.,om)*.9+amb*.75);
 vec3 c=mix(cP,cH,hiver);
 float a=texture2D(pente,g).r*255./2.8;
 vec3 pc=a<35.?vec3(1.,.72,.05):a<40.?vec3(1.,.27,.02):a<45.?vec3(.85,.04,.035):vec3(.34,.06,.72);
 c=mix(c,pc*(.35+dot(lum,vec3(.3))),pentes*.62*step(30.,a));
 c=mix(c,brume,1.-exp(-pow(d/30000.,1.35)));
 gl_FragColor=vec4(pow(aces(c),vec3(1./2.2)),1.);}`;

// index partagé : grille + jupes contre les fissures entre niveaux
const idx = (() => { const a = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const p = j * NV + i; a.push(p, p + 1, p + NV, p + 1, p + NV + 1, p + NV); }
  const b = NV * NV, bord = [k => k, k => (NV - 1) * NV + k, k => k * NV, k => k * NV + NV - 1];
  bord.forEach((f, e) => { for (let k = 0; k < N; k++) { const p = f(k), q = f(k + 1), r = b + e * NV + k, s = r + 1; a.push(p, r, q, q, r, s, p, q, r, q, s, r); } });
  return new THREE.BufferAttribute(new Uint16Array(a), 1); })();
const uvs = (() => { const a = new Float32Array((NV * NV + 4 * NV) * 2); let k = 0; const p = (i, j) => { a[k++] = (i + .0) / N; a[k++] = j / N; };
  for (let j = 0; j < NV; j++) for (let i = 0; i < NV; i++) p(i, j);
  for (let i = 0; i < NV; i++) p(i, 0); for (let i = 0; i < NV; i++) p(i, N); for (let i = 0; i < NV; i++) p(0, i); for (let i = 0; i < NV; i++) p(N, i);
  return new THREE.BufferAttribute(a, 2); })();
const tours = []; const cache = new Map(); let actifs = 0, image = 0; const file = [];
class Tuile {
  constructor(l, i, j) {
    this.l = l; this.i = i; this.j = j; this.k = `${l}_${i}_${j}`; this.c = S / 2 ** l; [this.zm, this.sc, this.zM] = T.t[this.k];
    this.x = i * this.c - S / 2; this.z = S / 2 - j * this.c; this.etat = 0; this.vu = 0;
    this.box = new THREE.Box3(new THREE.Vector3(this.x, this.zm, this.z - this.c), new THREE.Vector3(this.x + this.c, this.zM, this.z));
    this.enf = `${l + 1}_${2 * i}_${2 * j}` in T.t ? [[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => [l + 1, 2 * i + a, 2 * j + b]) : null;
  }
  async charge() {
    const [b, im] = await Promise.all([fetch(`tuiles/${this.k}.bin`).then(r => r.arrayBuffer()), fetch(`tuiles/${this.k}.jpg`).then(r => r.blob()).then(b => createImageBitmap(b, { imageOrientation: 'flipY' }))]);
    await new Promise(f => tours.push(f)); // 2 tuiles prêtes par image, pour éviter les à-coups
    const h = new Uint16Array(b), W = N + 3, sc = this.sc, r = this.c / N, nb = NV * NV, P = new Float32Array((nb + 4 * NV) * 3), M = new Int16Array((nb + 4 * NV) * 4);
    for (let j = 0, k = 0; j < NV; j++) for (let i = 0; i < NV; i++, k++) {
      const q = (j + 1) * W + i + 1; P[3 * k] = i * r; P[3 * k + 1] = h[q] * sc; P[3 * k + 2] = -j * r;
      const nx = (h[q - 1] - h[q + 1]) * sc, nz = (h[q + W] - h[q - W]) * sc, ny = 2 * r, L = 32767 / Math.hypot(nx, ny, nz); M[4 * k] = nx * L; M[4 * k + 1] = ny * L; M[4 * k + 2] = nz * L;
    }
    const jupe = Math.max(1.5, r * 5), bord = [k => k, k => (NV - 1) * NV + k, k => k * NV, k => k * NV + NV - 1];
    bord.forEach((f, e) => { for (let k = 0; k < NV; k++) { const p = f(k), q = nb + e * NV + k; for (let c = 0; c < 3; c++) P[3 * q + c] = P[3 * p + c]; P[3 * q + 1] -= jupe; for (let c = 0; c < 4; c++) M[4 * q + c] = M[4 * p + c]; } });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(M, 4, true)); geo.setAttribute('uv', uvs); geo.setIndex(idx);
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(this.c / 2, (this.zM - this.zm) / 2, -this.c / 2), Math.hypot(this.c * .71, (this.zM - this.zm) / 2) + jupe);
    const tex = new THREE.Texture(im); tex.flipY = false; tex.anisotropy = petit ? 4 : 8; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.needsUpdate = true; tex.onUpdate = () => { im.close(); tex.onUpdate = null; }; // l'image est sur la carte, on rend la RAM
    this.mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { ...U, map: { value: tex } }, vertexShader: VS, fragmentShader: FS }));
    this.mesh.position.set(this.x, this.zm, this.z); this.mesh.visible = false; this.mesh.matrixAutoUpdate = false; this.mesh.updateMatrix(); scene.add(this.mesh); this.P = P; this.etat = 2; redessine();
  }
  libere() { scene.remove(this.mesh); this.mesh.geometry.dispose(); const t = this.mesh.material.uniforms.map.value; t.image?.close?.(); t.dispose(); this.mesh.material.dispose(); this.mesh = this.P = null; this.etat = 0; }
}
const tuile = (l, i, j) => { const k = `${l}_${i}_${j}`; let t = cache.get(k); if (!t) cache.set(k, t = new Tuile(l, i, j)); return t; };
function pompe() {
  file.sort((a, b) => b.pr - a.pr);
  while (actifs < 10 && file.length) { const t = file.pop(); if (t.etat !== 1 || t.vu < image - 3 && t.l > 1) { if (t.etat === 1) t.etat = 0; continue; }
    actifs++; t.etat = 1.5; t.charge().catch(e => { console.error(t.k, e); t.etat = 0; }).finally(() => { actifs--; pompe(); }); }
}
const demande = (t, d) => { t.vu = image; t.pr = d / t.c; if (t.etat === 0) { t.etat = 1; file.push(t); } };
const fr = new THREE.Frustum(), mt = new THREE.Matrix4(); let finesse = petit ? 1.3 : 1.9; const nettete = p => Math.min(devicePixelRatio * (petit ? 1 : p ? 2 : 1.5), petit ? 1.75 : p ? 2 : 1.5);
let choisies = [];
function choisir(t) {
  t.vu = image; const d = t.box.distanceToPoint(cam.position), dedans = fr.intersectsBox(t.box);
  if (t.enf && d < t.c * finesse && (dedans || t.l < 4)) {
    const e = t.enf.map(a => tuile(...a)); e.forEach(x => { x.vu = image; if (x.etat < 2) demande(x, x.box.distanceToPoint(cam.position)); });
    if (e.every(x => x.etat === 2)) { e.forEach(choisir); return; }
  }
  if (t.etat === 2) { t.mesh.visible = dedans; choisies.push(t); }
}
function majTuiles() {
  image++; cam.updateMatrixWorld(); fr.setFromProjectionMatrix(mt.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  for (const t of cache.values()) if (t.etat === 2) t.mesh.visible = false;
  choisies = []; const rac = tuile(0, 0, 0); demande(rac, 0); choisir(rac); pompe();
  const max = petit ? 130 : 420, L = [...cache.values()].filter(t => t.etat === 2);
  if (L.length > max) L.filter(t => t.vu < image && t.l > 2).sort((a, b) => a.vu - b.vu).slice(0, L.length - max).forEach(t => t.libere());
}
const SMN = petit ? 1024 : 3072, rt = new THREE.WebGLRenderTarget(SMN, SMN, { depthTexture: new THREE.DepthTexture(SMN, SMN, THREE.UnsignedIntType) }), lum = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 6000), noir = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
U.sm.value = rt.depthTexture;
function ombresNettes(haut, autres) { // carte d'ombre centrée devant l'observateur
  if (haut > 900 || U.sol.value.y < .02) { U.smP.value.x = 0; return; }
  const R = clamp(haut * 1.3, 130, 1000), pas = 2 * R / SMN, f = new THREE.Vector3(); cam.getWorldDirection(f); f.y = 0; f.normalize(); const c = cam.position.clone().addScaledVector(f, R * .72); c.y = sol(c.x, c.z);
  const s = U.sol.value, dr = new THREE.Vector3(0, 1, 0).cross(s).normalize(), ha = s.clone().cross(dr), a = Math.round(c.dot(dr) / pas) * pas, b = Math.round(c.dot(ha) / pas) * pas, k = c.dot(s);
  c.set(0, 0, 0).addScaledVector(dr, a).addScaledVector(ha, b).addScaledVector(s, k); lum.left = lum.bottom = -R; lum.right = lum.top = R; lum.position.copy(c).addScaledVector(s, 3000); lum.up.copy(ha); lum.lookAt(c); lum.updateProjectionMatrix(); lum.updateMatrixWorld();
  U.smM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(lum.projectionMatrix).multiply(lum.matrixWorldInverse); U.smP.value.set(1, pas, (.15 + pas) / 6000, 1 / SMN);
  const vus = choisies.map(t => t.mesh.visible); choisies.forEach(t => t.mesh.visible = true); const av = autres.map(o => o.visible); autres.forEach(o => o.visible = false);
  scene.overrideMaterial = noir; U.sm.value = null; ren.setRenderTarget(rt); ren.clear(); ren.render(scene, lum); ren.setRenderTarget(null); scene.overrideMaterial = null; U.sm.value = rt.depthTexture;
  choisies.forEach((t, i) => t.mesh.visible = vus[i]); autres.forEach((o, i) => o.visible = av[i]);
}
function sol(x, z) { // altitude du terrain le plus fin chargé
  const a = x + S / 2, b = S / 2 - z; if (a <= 0 || b <= 0 || a >= S || b >= S) return 0;
  for (let l = 8; l >= 0; l--) { const c = S / 2 ** l, i = a / c | 0, j = b / c | 0, t = cache.get(`${l}_${i}_${j}`);
    if (t?.etat === 2) { const u = clamp((a - i * c) / c * N, 0, N - .001), v = clamp((b - j * c) / c * N, 0, N - .001), p = u | 0, q = v | 0, f = u - p, g = v - q, y = (i, j) => t.P[3 * (j * NV + i) + 1];
      return t.zm + (y(p, q) * (1 - f) + y(p + 1, q) * f) * (1 - g) + (y(p, q + 1) * (1 - f) + y(p + 1, q + 1) * f) * g; } }
  return 0;
}

// ---------- ciel et soleil ----------
const ciel = new THREE.Mesh(new THREE.SphereGeometry(20000, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { ...U, haut: { value: new THREE.Color() } },
  vertexShader: `varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `uniform vec3 haut,brume,solC,sol;varying vec3 d;vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}void main(){vec3 n=normalize(d);vec3 c=mix(brume,haut,pow(clamp(n.y*2.2+.04,0.,1.),.55));float s=max(dot(n,sol),0.);c+=solC*(pow(s,900.)*3.+pow(s,12.)*.08);gl_FragColor=vec4(pow(aces(c),vec3(1./2.2)),1.);}` }));
ciel.frustumCulled = false; ciel.renderOrder = -1; scene.add(ciel);
const charg = new THREE.TextureLoader(), omb = new Map();
const tex = (u, mip) => { const t = charg.load(u, () => redessine()); t.generateMipmaps = !!mip; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.format = THREE.RedFormat; return t; };
const ombre = m => { if (!omb.has(m)) omb.set(m, tex(`soleil/${m}.jpg`)); return omb.get(m); };
U.pente.value = tex('pente.jpg', true);
for (const [k, f] of [['tRoche', 'roche'], ['tNeige', 'neige']]) charg.load(`lib/${f}.jpg`, t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = petit ? 4 : 8; t.minFilter = THREE.LinearMipmapLinearFilter; U[k].value = t; t.needsUpdate = true; redessine(); });
const hm = m => `${m / 60 | 0}h${String(Math.round(m % 60)).padStart(2, '0')}`;
function soleil(m) {
  const L = V.soleil, k = clamp((m / 60 - L[0][0]) * 2, 0, L.length - 1.001), i = k | 0, f = k - i, alt = (L[i][1] * (1 - f) + L[i + 1][1] * f) * Math.PI / 180, az = (L[i][2] * (1 - f) + L[i + 1][2] * f) * Math.PI / 180;
  U.sol.value.set(Math.sin(az) * Math.cos(alt), Math.sin(alt), -Math.cos(az) * Math.cos(alt));
  U.omA.value = ombre(L[i][0] * 60); U.omB.value = ombre(L[i + 1][0] * 60); U.omK.value = f;
  const j = smooth(clamp((alt * 57.3 + 1) / 14, 0, 1)), n = smooth(clamp((alt * 57.3 + 4) / 6, 0, 1));
  U.solC.value.setRGB(1.75, .85 + .75 * j, .38 + 1.02 * j).multiplyScalar(n * (.6 + .4 * j)); U.amb.value.setRGB(.16 + .1 * j, .22 + .13 * j, .37 + .17 * j).multiplyScalar(.55 + .45 * n);
  U.brume.value.setRGB(.42 - .08 * j, .38 + .13 * j, .46 + .28 * j).multiplyScalar(.5 + .5 * n); ciel.material.uniforms.haut.value.setRGB(.03, .09 + .05 * j, .26 + .14 * j).multiplyScalar(.5 + .5 * n);
  $('#ho').textContent = hm(m); redessine();
}

// ---------- la voie ----------
const lift = { value: 0 }, accid = { value: 0 };
const PTS = V.pts.map(p => new THREE.Vector3(PX(p), p[2], PZ(p))), LON = (PTS.length - 1) * V.pas;
const surVoie = s => { const k = clamp(s / V.pas, 0, PTS.length - 1.001), i = k | 0; return PTS[i].clone().lerp(PTS[i + 1], k - i); };
{ const n = PTS.length, P = new Float32Array(n * 6), A = new Float32Array(n * 6), B = new Float32Array(n * 6), C = new Float32Array(n * 2), Q = new Float32Array(n * 6), ix = [];
  for (let i = 0; i < n; i++) { const z = ZONES.find(z => i * V.pas >= z.s0 && i * V.pas < z.s1), q = z ? z.coul : [.75, .78, .82]; Q.set(q, 6 * i); Q.set(q, 6 * i + 3); }
  for (let i = 0; i < n; i++) for (let s = 0; s < 2; s++) { const k = 2 * i + s; [[P, PTS[i]], [A, PTS[Math.max(0, i - 1)]], [B, PTS[Math.min(n - 1, i + 1)]]].forEach(([t, v]) => { t[3 * k] = v.x; t[3 * k + 1] = v.y + 1; t[3 * k + 2] = v.z; }); C[k] = s * 2 - 1; if (i < n - 1 && !s) ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('av', new THREE.BufferAttribute(A, 3)); g.setAttribute('ap', new THREE.BufferAttribute(B, 3)); g.setAttribute('cote', new THREE.BufferAttribute(C, 1)); g.setAttribute('zone', new THREE.BufferAttribute(Q, 3)); g.setIndex(ix);
  const m = (op, test, bias) => { const q = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthTest: test, depthWrite: false, side: THREE.DoubleSide, uniforms: { r: ecran, lift, accid, op: { value: op }, bias: { value: bias } },
    vertexShader: `attribute vec3 av,ap,zone;varying vec3 vz;uniform float accid;attribute float cote;uniform vec2 r;uniform float bias,lift;varying float c;void main(){c=cote;vz=zone;float ep=3.+accid*(zone.r-zone.g>.2?4.:0.);mat4 m=projectionMatrix*viewMatrix;vec4 p=m*vec4(position+vec3(0,lift,0),1.),a=m*vec4(av+vec3(0,lift,0),1.),b=m*vec4(ap+vec3(0,lift,0),1.);vec2 d=(b.xy/max(b.w,.01)-a.xy/max(a.w,.01))*r;d=length(d)>1e-5?normalize(d):vec2(1,0);p.xy+=vec2(-d.y,d.x)*cote*ep/r*p.w;p.w+=0.;p.z-=bias*p.w;gl_Position=p;}`,
    fragmentShader: `uniform float op,accid;varying float c;varying vec3 vz;void main(){float a=abs(c);gl_FragColor=vec4(mix(vec3(1.,.3,.12),vz,accid),op*(1.-smoothstep(.8,1.,a)));}` })); q.frustumCulled = false; q.renderOrder = 5; scene.add(q); };
  var ecran = { value: new THREE.Vector2(1, 1) }; m(.22, false, 0); m(1, true, .00035); }
const grimpeur = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial({ color: 0x0a84ff })); scene.add(grimpeur);

// positions des passages : on recale sur le point de la voie voulu
PASSAGES.forEach(p => { p.s = Math.min(p.s, LON); p.pos = surVoie(p.s); });
const REP = [["Aiguille du Goûter", 6.83124, 45.85095], ["Dôme du Goûter", 6.84347, 45.84258], ["Aiguille de Bionnassay", 6.81867, 45.83605], ["Mont Lachat", 6.79357, 45.8709]];

// ---------- étiquettes ----------
const etiq = PASSAGES.map((p, i) => { const e = document.createElement('div'); e.className = 'et'; e.textContent = p.nom; e.onclick = () => aller(i); $('#etiq').append(e); return e; });
const v = new THREE.Vector3(); let noms = true, marche = null;
const badges = ZONES.filter(z => z.n).map(z => { const e = document.createElement('div'); e.className = 'et mort'; e.textContent = z.n + ' morts'; e.onclick = () => aller(PASSAGES.findIndex(p => p.id === z.id)); $('#etiq').append(e); return [e, surVoie((z.s0 + z.s1) / 2)]; });
function majEtiq() {
  const [w, h] = dims(), pris = [], ordre = PASSAGES.map((p, i) => [p.pos.distanceTo(cam.position) - (i === courant ? 1e6 : 0), i]).sort((a, b) => a[0] - b[0]);
  badges.forEach(([e, p]) => { v.copy(p); v.project(cam); const x = (v.x + 1) / 2 * w + 78, y = (1 - v.y) / 2 * h, ok = accid.value && v.z < 1 && x > 20 && x < w - 20 && y > 60 && y < h - 90 && !pris.some(q => Math.abs(q[0] - x) < 90 && Math.abs(q[1] - y) < 26); if (ok) { pris.push([x, y]); e.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; } e.style.display = ok ? '' : 'none'; });
  for (const [, i] of ordre) { const p = PASSAGES[i], e = etiq[i]; v.copy(p.pos); v.y += 12; const d = v.distanceTo(cam.position); let ok = noms && !marche && d > 30;
    if (ok) for (let k = 1; k < 24; k++) { const t = k / 24, x = cam.position.x + (v.x - cam.position.x) * t, z = cam.position.z + (v.z - cam.position.z) * t, y = cam.position.y + (v.y - cam.position.y) * t; if (sol(x, z) > y + 6 + d * .004) { ok = false; break; } }
    if (ok) { v.project(cam); const x = (v.x + 1) / 2 * w, y = (1 - v.y) / 2 * h - 26; ok = v.z < 1 && x > 20 && x < w - 20 && y > 40 && y < h - 90 && !pris.some(q => Math.abs(q[0] - x) < 130 && Math.abs(q[1] - y) < 26); if (ok) { pris.push([x, y]); e.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; } }
    e.style.display = ok ? '' : 'none'; }
}

// ---------- caméra ----------
let vol = null, courant = -1, posS = 0, duo = false; const touches = new Set();
const dims = () => duo ? petit ? [innerWidth, Math.round(innerHeight * .42)] : [Math.round(innerWidth / 2), innerHeight] : [innerWidth, innerHeight];
function poseVue(p) { const [az, d, h] = p.vue, a = az * Math.PI / 180, e = h * Math.PI / 180; const q = p.pos.clone().add(new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)).multiplyScalar(d)); return q; }
function voler(q, c, t = 2200) { if (matchMedia('(prefers-reduced-motion:reduce)').matches) t = 1; vol = { a: cam.position.clone(), b: q, ca: ctl.target.clone(), cb: c.clone(), t0: performance.now(), t, arc: Math.min(1200, cam.position.distanceTo(q) * .16) }; redessine(); }
function aller(i) { povOff(); arretMarche(); courant = i; const p = PASSAGES[i]; posS = p.s; voler(poseVue(p), p.pos); onglet('passage'); $$('#liste button').forEach((b, k) => { b.classList.toggle('on', k === i); if (k === i) b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }); majInfo(); }
function ensemble() { povOff(); arretMarche(); courant = -1; voler(new THREE.Vector3(-7200, 6100, -5600), new THREE.Vector3(1300, 2900, 1000)); $$('#liste button').forEach(b => b.classList.remove('on')); fiche(); }
// ---------- POV : yeux à 1,75 m du sol ----------
let pov = null; const VIT = [1.5, 4, 10, 25, 60];
function povVitesse(i) { pov.v = clamp(i, 0, VIT.length - 1); $('#pvit').textContent = `${String(VIT[pov.v] * 3.6 | 0)} km/h`; }
function povPose(s) { const p = surVoie(s), a = surVoie(Math.min(LON, s + 25)), b = s > LON - 25 ? surVoie(s - 25) : null; pov.x = p.x; pov.z = p.z; pov.y = null; pov.lacet = b ? Math.atan2(p.x - b.x, -(p.z - b.z)) : Math.atan2(a.x - p.x, -(a.z - p.z)); pov.tang = clamp(Math.atan2(a.y - p.y, 25) * .6, -.4, .5); posS = s; courant = 0; PASSAGES.forEach((q, k) => { if (q.s <= s + 60) courant = k; }); videoSuit(); $('#pnom').textContent = PASSAGES[courant].nom; }
function povOn() { arretMarche(); touches.clear(); ctl.reste = 0; ctl.vit.set(0, 0, 0); ctl.doigts.clear(); vol = null; pov = { av: { p: cam.position.clone(), c: ctl.target.clone() }, auto: false, regard: 0 }; povVitesse(1); povPose(clamp(posS, 0, LON)); ctl.enabled = false; document.body.classList.add('pov'); $('#bpov').setAttribute('aria-pressed', true); cam.fov = 66; lift.value = -.75; $('#paide').hidden = false; clearTimeout(povOn.t); povOn.t = setTimeout(() => $('#paide').hidden = true, 6000); taille(); majInfo(); }
function povOff() { if (!pov) return; if (duo) duoOff(); const p = surVoie(posS), d = new THREE.Vector3(-Math.sin(pov.lacet), .55, Math.cos(pov.lacet)).multiplyScalar(260); pov = null; touches.clear(); ctl.enabled = true; ctl.target.copy(p); cam.position.copy(p).add(d); document.body.classList.remove('pov'); $('#bpov').setAttribute('aria-pressed', false); $('#lire').textContent = '▶'; cam.fov = 48; lift.value = 0; taille(); majInfo(); }
function povPas(dt) {
  const on = (...k) => k.some(x => touches.has(x)), av = on('KeyW', 'ArrowUp', 'av') - on('KeyS', 'ArrowDown', 'ar'), co = on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft'), vit = VIT[pov.v] * (on('ShiftLeft', 'ShiftRight') ? 3 : 1);
  if (pov.auto && (av || co)) { pov.auto = false; $('#lire').textContent = '▶'; }
  let bouge = false;
  if (duo && P360[yt.id]) { if (av || co) prends(true); else if (libre) tourne(ytTemps()); else if (tire) main = performance.now(); else if (performance.now() - main > 900) { if (main) { main = 0; ytDit('playVideo'); } if (yt.vu) suis360(dt); } }
  else if (synchro()) { if (av || co) prends(true); else if (libre) ; else if (tire) main = performance.now(); else if (performance.now() - main > 900) { if (main) { main = 0; ytDit('playVideo'); } if (yt.vu) suis(dt); } }
  if (pov.auto) { posS = Math.min(LON, posS + vit * dt); const p = surVoie(posS), a = surVoie(Math.min(LON, posS + 14)); pov.x = p.x; pov.z = p.z; if (posS < LON - 14) { let e = Math.atan2(a.x - p.x, -(a.z - p.z)) - pov.lacet; e = Math.atan2(Math.sin(e), Math.cos(e)); if (!pov.tire) pov.lacet += e * Math.min(1, dt * 1.6); } if (posS >= LON) { pov.auto = false; $('#lire').textContent = '▶'; } bouge = true; }
  else if (av || co) { const n = Math.hypot(av, co), dx = (Math.sin(pov.lacet) * av + Math.cos(pov.lacet) * co) / n, dz = (-Math.cos(pov.lacet) * av + Math.sin(pov.lacet) * co) / n, b = S / 2 - 50; pov.x = clamp(pov.x + dx * vit * dt, -b, b); pov.z = clamp(pov.z + dz * vit * dt, -b, b);
    let m = 1e18, j = 0; for (let i = 0; i < PTS.length; i++) { const d = (PTS[i].x - pov.x) ** 2 + (PTS[i].z - pov.z) ** 2; if (d < m) { m = d; j = i; } } posS = Math.min(LON, j * V.pas); pov.ecart = Math.sqrt(m); bouge = true; }
  const y = sol(pov.x, pov.z) + 1.75; if (pov.y === null) pov.y = y; const f = y - pov.y; pov.y = Math.max(y - .5, pov.y + f * Math.min(1, dt * 9)); if (Math.abs(f) > .01) redessine();
  cam.position.set(pov.x, pov.y, pov.z); const c = Math.cos(pov.tang); cam.lookAt(pov.x + Math.sin(pov.lacet) * c, pov.y + Math.sin(pov.tang), pov.z - Math.cos(pov.lacet) * c);
  if (bouge) { let i = 0; PASSAGES.forEach((q, k) => { if (q.s <= posS + 60) i = k; }); if (i !== courant) { courant = i; $('#pnom').textContent = PASSAGES[i].nom; videoSuit(); } majInfo(); }
}
$('#bpov').onclick = () => pov ? povOff() : povOn();
$('#pmoins').onclick = () => povVitesse(pov.v - 1); $('#pplus').onclick = () => povVitesse(pov.v + 1);
[['#pav', 'av'], ['#par', 'ar']].forEach(([q, k]) => { const b = $(q); b.onpointerdown = e => { b.setPointerCapture(e.pointerId); touches.add(k); redessine(); }; b.onpointerup = b.onpointercancel = () => touches.delete(k); b.oncontextmenu = e => e.preventDefault(); });
addEventListener('keydown', e => { if (/INPUT/.test(e.target.tagName) && e.target.type !== 'range') return; if (e.code === 'KeyP' && !e.ctrlKey) return $('#bpov').click(); if (e.ctrlKey || e.altKey || e.metaKey) return;
  if (!pov) { if (e.target.tagName !== 'INPUT' && /^(Key[WASDQE]|Arrow|Shift)/.test(e.code)) { if (!e.code.startsWith('Shift')) { vol = null; arretMarche(); } if (e.code.startsWith('Arrow')) e.preventDefault(); touches.add(e.code); redessine(); } return; } if (e.code === 'Escape') return povOff(); if (e.code === 'Space') { e.preventDefault(); return $('#lire').click(); } if (/^(Key[WASD]|Arrow|Shift)/.test(e.code) && !e.ctrlKey) { e.preventDefault(); touches.add(e.code); redessine(); } });
addEventListener('keyup', e => touches.delete(e.code)); addEventListener('blur', () => touches.clear());
{ const el = ren.domElement; let q = null;
  el.addEventListener('pointerdown', e => { if (pov) { q = [e.clientX, e.clientY]; pov.tire = true; el.setPointerCapture(e.pointerId); } });
  el.addEventListener('pointermove', e => { if (!pov || !q) return; pov.regarde = true; pov.lacet -= (e.clientX - q[0]) * .0032; pov.tang = clamp(pov.tang + (e.clientY - q[1]) * .0032, -1.45, 1.45); q = [e.clientX, e.clientY]; redessine(); });
  const f = () => { q = null; if (pov) pov.tire = false; }; el.addEventListener('pointerup', f); el.addEventListener('pointercancel', f);
  el.addEventListener('wheel', e => { if (pov) povVitesse(pov.v - Math.sign(e.deltaY)); }, { passive: true }); }
function arretMarche() { if (marche) { marche = null; ctl.enabled = true; $('#lire').textContent = '▶'; } }
function poseMarche() { const p = surVoie(posS), av = surVoie(Math.min(LON, posS + 45)), ar = surVoie(Math.max(0, posS - 16)); const q = ar.clone(); q.y = Math.max(ar.y, p.y, sol(ar.x, ar.z)) + 6.5;
  if (posS + 45 > LON) av.copy(p).add(p.clone().sub(ar).setY(0)); av.y += 1.5; const k = marche.k; marche.k = Math.min(1, k + .03); cam.position.lerp(q, k < 1 ? .12 : .1); ctl.target.lerp(av, k < 1 ? .12 : .07); cam.lookAt(ctl.target); }
$('#lire').onclick = () => { if (synchro()) { ytDit(yt.etat === 1 ? 'pauseVideo' : 'playVideo'); return; } if (pov) { if (posS >= LON - 5) povPose(0); pov.auto = !pov.auto; if (pov.auto) { pov.x = surVoie(posS).x; } $('#lire').textContent = pov.auto ? '❚❚' : '▶'; redessine(); return; } if (marche) { arretMarche(); return; } if (posS >= LON - 5) posS = 0; vol = null; marche = { k: 0, t: performance.now() }; ctl.enabled = false; $('#lire').textContent = '❚❚'; const p = surVoie(posS); cam.position.copy(surVoie(Math.max(0, posS - 16))).y = p.y + 9; ctl.target.copy(surVoie(Math.min(LON, posS + 45))); redessine(); };
ren.domElement.addEventListener('pointerdown', () => { vol = null; arretMarche(); });
ren.domElement.addEventListener('wheel', () => { vol = null; arretMarche(); }, { passive: true });

// ---------- profil ----------
const cp = $('#profil'), cx = cp.getContext('2d');
function profil() {
  const w = cp.clientWidth, h = cp.clientHeight, dp = devicePixelRatio; cp.width = w * dp; cp.height = h * dp; cx.scale(dp, dp);
  const x = s => s / LON * (w - 16) + 8, y = z => h - 14 - (z - 1700) / 3200 * (h - 28);
  cx.lineWidth = 1.5; cx.strokeStyle = '#14181d'; cx.beginPath(); PTS.forEach((p, i) => i % 3 || cx.lineTo(x(i * V.pas), y(p.y))); cx.stroke();
  PASSAGES.forEach((p, i) => { cx.fillStyle = p.danger === 3 ? '#e8380d' : '#fff'; cx.beginPath(); cx.arc(x(p.s), y(p.pos.y), i === courant ? 5.5 : 3.5, 0, 7); cx.fill(); cx.strokeStyle = p.danger === 3 ? '#e8380d' : '#14181d'; cx.stroke(); });
  const c = surVoie(posS); cx.strokeStyle = '#14181d'; cx.beginPath(); cx.moveTo(x(posS), 8); cx.lineTo(x(posS), h - 6); cx.stroke();
}
const penteMoy = s => { const a = surVoie(Math.max(0, s - 25)), b = surVoie(Math.min(LON, s + 25)); return Math.atan2(Math.abs(b.y - a.y), Math.hypot(b.x - a.x, b.z - a.z)) * 57.3; };
function majInfo() { const p = surVoie(posS); $('#info').textContent = `${Math.round(p.y)} m, pente ${Math.round(V.pts[Math.min(PTS.length - 1, Math.round(posS / V.pas))][3])}°`; $('#pnom').textContent = courant < 0 ? 'Voie du Goûter' : PASSAGES[courant].nom; profil(); redessine();
  if (marche) { let i = -1; PASSAGES.forEach((q, k) => { if (q.s <= posS + 60) i = k; }); if (i !== courant) { courant = i; onglet('passage'); $$('#liste button').forEach((b, k) => b.classList.toggle('on', k === i)); } } }
let tire = false; const glisse = e => { const r = cp.getBoundingClientRect(); posS = clamp((e.clientX - r.left - 8) / (r.width - 16), 0, 1) * LON; vol = null; if (pov) { if (duo) prends(); povPose(posS); } else if (!marche) { const p = surVoie(posS), d = cam.position.clone().sub(ctl.target); if (d.length() > 1500) d.setLength(700); ctl.target.copy(p); cam.position.copy(p).add(d); } majInfo(); };
cp.addEventListener('pointerdown', e => { tire = true; cp.setPointerCapture(e.pointerId); glisse(e); }); cp.addEventListener('pointermove', e => tire && glisse(e)); cp.addEventListener('pointerup', () => tire = false);

// ---------- panneaux ----------
const mem = (k, d) => { try { return JSON.parse(localStorage.getItem('mb-' + k)) ?? d; } catch { return d; } }, garde = (k, x) => localStorage.setItem('mb-' + k, JSON.stringify(x));
const esc = t => t.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`); let ong = 'passage';
function onglet(o) { ong = o; $$('#onglets [data-o]').forEach(b => b.setAttribute('aria-pressed', b.dataset.o === o)); fiche(); }
const duree = h => `${h | 0}h${String(Math.round((h % 1) * 60) % 60).padStart(2, '0')}`;
function temps(a, b, rythme) { let t = 0; const pas = 50, sens = a < b ? 1 : -1; for (let s = a; sens * (b - s) > 0; s += pas * sens) { const p = surVoie(s), q = surVoie(s + pas * sens), dz = q.y - p.y; t += (pas / 1000 + Math.abs(dz) / 100) / (rythme * (dz < 0 ? 1.7 : 1) * (p.y > 3800 ? .9 : 1) * (s > 8890 && s < 9640 ? .7 : 1)); } return t; }
const li = l => `<ul>${l.map(x => `<li>${x}</li>`).join('')}</ul>`;
const blocAcc = id => ZONES.filter(z => z.id === id).map(z => `<h2>Accidents ici : ${z.titre}</h2><ul>${z.txt.map(x => `<li>${x}</li>`).join('')}</ul><p class="src">${z.src.map(k => `<a href="${SRC[k][1]}" target="_blank" rel="noopener">${SRC[k][0]}</a>`).join(', ')}${z.n ? '. Étés seulement' : ''}</p>`).join('');
function plie() { $$('#corps > h2').forEach(t => { const d = document.createElement('details'), m = document.createElement('summary'); m.textContent = t.textContent; d.append(m); let n = t.nextSibling; t.before(d); t.remove(); while (n && n.nodeName !== 'H2') { const x = n.nextSibling; d.append(n); n = x; } }); }
function fiche() { remplit(); if (ong === 'infos' || ong === 'passage' && courant >= 0) plie(); }
function remplit() {
  const c = $('#corps'); c.scrollTop = 0;
  if (ong === 'passage') {
    if (courant < 0) { const dp = PTS.reduce((a, p, i) => i > 9 && i % 10 === 0 ? a + Math.max(0, p.y - PTS[i - 10].y) : a, 0);
      c.innerHTML = `<h1>La voie du Goûter en hiver</h1><p>Choisis un passage en bas à gauche, ou zoome n'importe où : le long de la voie, le relief est précis à 50 cm.</p><div class="faits"><div><b>${(LON / 1000).toFixed(1).replace('.', ',')} km</b><span>aller depuis Bellevue</span></div><div><b>${Math.round(dp / 10) * 10} m</b><span>de montée cumulée</span></div></div><h2>Se déplacer</h2><ul><li>Molette : avancer vers ce que tu vises, vite de loin, doucement à moins de 15 m</li><li>Double clic : voler jusqu'à cet endroit</li><li>ZQSD ou flèches : voler, E monte, A descend, Maj accélère</li><li>Clic gauche : tourner autour du point attrapé</li><li>Clic droit : glisser</li><li>▶ en bas : suivre la voie</li><li><b>POV</b> en bas : te balader à hauteur d'yeux (ZQSD ou flèches, souris pour regarder)</li><li><b>Vidéo</b> en bas : la POV à gauche, la vraie vidéo à droite</li><li><b>Vue</b> en bas : soleil, neige, pentes, accidents</li></ul><p class="src" style="margin-top:14px">La neige est simulée selon la pente. Le relief a été mesuré par avion, il ne montre ni la neige, ni les crevasses, ni les corniches du jour.</p>`; return; }
    const p = PASSAGES[courant], e = V.ensoleille[Math.min(V.ensoleille.length - 1, Math.round(p.s / 100))].filter(h => h <= 17), vids = mem('videos', {})[p.id] || []; let mx = 0; const a = Math.max(0, p.s - 200) / V.pas | 0; for (let i = a; i < Math.min(PTS.length, a + 80); i++) mx = Math.max(mx, V.pts[i][3]);
    c.innerHTML = `<h1>${p.nom}</h1><p>${p.texte}</p><div class="faits"><div><b>${Math.round(p.pos.y)} m</b><span>altitude</span></div><div><b>${mx}°</b><span>pente max du terrain à 200 m près</span></div><div><b>${e.length ? hm(e[0] * 60) : 'jamais'}</b><span>arrivée du soleil fin janvier, à 30 min près</span></div><div><b>${e.length ? hm(e[e.length - 1] * 60) : '–'}</b><span>dernier soleil</span></div></div>
    ${p.stop ? `<div class="stop"><b>Demi-tour si</b><br>${p.stop}<br><b style="display:inline-block;margin-top:6px">Où se replier</b><br>${TECH[p.id].sortie}</div>` : `<div class="stop"><b>Où se replier</b><br>${TECH[p.id].sortie}</div>`}
    ${VIDEOS[p.id] ? `<button class="act" id="voirv">POV et vidéo côte à côte</button>` : ''}<h2>Risques en hiver</h2>${li(p.hiver)}<h2>Techniques</h2>${li(TECH[p.id].tech)}<h2>À avoir sous la main</h2>${li(TECH[p.id].main)}
    ${blocAcc(p.id)}<h2>Vécu et infos sourcées</h2><ul>${TECH[p.id].vecu.map(([x, k]) => `<li>${x} <a class="src" href="${SRCT[k][1]}" target="_blank" rel="noopener">${SRCT[k][0]}</a></li>`).join('')}</ul>
    <h2>Vos vidéos ici</h2><div id="vids">${vids.map((x, i) => `<div class="vid"><a href="${esc(x)}" target="_blank" rel="noopener">${esc(x.replace(/^https?:\/\/(www\.)?/, ''))}</a><button data-i="${i}" aria-label="Retirer">✕</button></div>`).join('')}</div><input class="champ" id="lien" placeholder="Colle un lien YouTube (avec &t=…)" aria-label="Lien vidéo"><button class="act" id="ajv">Ajouter</button>`;
    const sauve = l => { const m = mem('videos', {}); m[p.id] = l; garde('videos', m); const y = c.scrollTop; fiche(); $('#vids').parentNode.open = true; c.scrollTop = y; };
    const aj = () => { const u = $('#lien').value.trim(); if (/^https?:\/\//.test(u)) sauve([...vids, u]); else $('#lien').placeholder = 'Il faut un lien qui commence par https://'; };
    if ($('#voirv')) $('#voirv').onclick = () => duoOn(p.id); $('#ajv').onclick = aj; $('#lien').onkeydown = e => e.key === 'Enter' && aj(); $$('#vids button').forEach(b => b.onclick = () => sauve(vids.filter((_, i) => i !== +b.dataset.i)));
  } else if (ong === 'planning') {
    const o = mem('plan2', { r: 4, d1: 9.5, d2: 5, nuit: 'gouter' });
    c.innerHTML = `<h1>Votre horaire</h1><p>Temps de marche sans pause, calculé sur le vrai relief.</p><h2>Rythme : <span id="rt"></span></h2><input type="range" id="r" min="1.5" max="5" step=".25" value="${o.r}" style="width:100%" aria-label="Rythme"><h2>Nuit au local d'hiver de</h2><div class="caps" style="background:rgba(255,255,255,.12)"><button data-n="tr">Tête Rousse</button><button data-n="gouter">Goûter</button></div><h2>Départ de Bellevue, jour 1</h2><input class="champ" type="time" id="d1" value="${String(o.d1 | 0).padStart(2, '0')}:${String(Math.round(o.d1 % 1 * 60)).padStart(2, '0')}"><h2>Départ du refuge, jour 2</h2><input class="champ" type="time" id="d2" value="${String(o.d2 | 0).padStart(2, '0')}:${String(Math.round(o.d2 % 1 * 60)).padStart(2, '0')}"><div id="res" style="margin-top:14px"></div><p class="src" style="margin-top:12px">Calé sur des récits d'hiver par bonnes conditions. Trace à faire, vent ou glace peuvent doubler ces temps. Ajoutez vos pauses.</p>`;
    const calc = () => { garde('plan2', o); $('#rt').textContent = o.r < 2.75 ? 'lent, trace à faire' : o.r < 3.75 ? 'prudent' : o.r < 4.5 ? 'bon rythme' : 'rapide'; c.querySelectorAll('[data-n]').forEach(b => b.setAttribute('aria-pressed', b.dataset.n === o.nuit));
      const nuit = PASSAGES.find(p => p.id === o.nuit), lig = (p, h) => `<div class="lig"><span>${p.nom}</span><b>${duree(h % 24)}${h % 24 < 7.6 || h % 24 > 18 ? ' (nuit)' : ''}</b></div>`; let t = '<h2>Jour 1</h2>';
      PASSAGES.filter(p => p.s <= nuit.s).forEach(p => t += lig(p, o.d1 + temps(0, p.s, o.r))); t += '<h2>Jour 2</h2>' + lig({ nom: 'Départ' }, o.d2);
      PASSAGES.filter(p => p.s > nuit.s).forEach(p => t += lig(p, o.d2 + temps(nuit.s, p.s, o.r))); const so = o.d2 + temps(nuit.s, LON, o.r); t += lig({ nom: 'Retour ' + nuit.nom }, so + temps(LON, nuit.s, o.r)); t += lig({ nom: 'Retour Bellevue' }, so + temps(LON, 0, o.r)); $('#res').innerHTML = t; };
    const lh = x => { const [a, b] = x.split(':'); return +a + b / 60; }; $('#r').oninput = e => { o.r = +e.target.value; calc(); }; $('#d1').onchange = e => { if (e.target.value) o.d1 = lh(e.target.value); calc(); }; $('#d2').onchange = e => { if (e.target.value) o.d2 = lh(e.target.value); calc(); }; c.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { o.nuit = b.dataset.n; calc(); }); calc();
  } else if (ong === 'matos') {
    const m = mem('matos', {}), tot = Object.values(MATOS).flat().length, nb = () => Object.values(m).filter(Boolean).length;
    c.innerHTML = `<h1>Matos</h1><p id="nb"></p>` + Object.entries(MATOS).map(([g, l]) => `<h2>${g}</h2>` + l.map(x => `<label class="ch"><input type="checkbox" data-x="${esc(x)}" ${m[x] ? 'checked' : ''}>${x}</label>`).join('')).join('');
    const maj = () => $('#nb').textContent = `${nb()} sur ${tot} prêts`; maj(); c.querySelectorAll('input').forEach(i => i.onchange = () => { m[i.dataset.x] = i.checked; garde('matos', m); maj(); });
  } else c.innerHTML = `<h1>Infos à garder</h1><h2>Secours</h2><p>112, partout, France et Italie.</p><h2>Conditions, juste avant</h2><p>La Chamoniarde : <a href="tel:+33450532208">04 50 53 22 08</a><br><a href="https://www.chamoniarde.com/" target="_blank" rel="noopener">chamoniarde.com</a></p><h2>Refuges en hiver</h2><p>Locaux d'hiver à Tête Rousse et au Goûter, 10 € la nuit, réservation obligatoire. Ni eau, ni gaz, ni chauffage. Prenez la confirmation et une pièce d'identité.</p><p><a href="https://montblanc.ffcam.fr/info-reservation-hors-gardiennage.html" target="_blank" rel="noopener">Réserver hors gardiennage (FFCAM)</a><br><a href="https://www.refuges.info/point/10586" target="_blank" rel="noopener">Fiche du refuge d'hiver du Goûter</a></p><h2>À caler avant de partir</h2><ul><li>Confirmer à la FFCAM que le local d'hiver du Goûter est utilisable : l'ancien refuge, juste à côté, a été démonté en juillet 2026</li><li>Être acclimatés : une ou deux nuits en altitude dans les jours d'avant</li><li>Un seul sommet de janvier trouvé de ce côté : une vidéo datée par ses auteurs du 11 janvier 2009. Les autres hivernales trouvées sont de décembre, février et mars</li><li>Refaire un mouflage à deux, dehors, avec les moufles</li><li>À -25 °C avec 40 km/h de vent, le ressenti est d'environ -41</li></ul><p class="src">Techniques et matos : règles générales d'alpinisme, à revoir avec un guide ou une formation. Les infos suivies d'un lien viennent de la source citée.</p><h2>Accès</h2><p>Tramway du Mont-Blanc jusqu'à Bellevue, annoncé du 12/12/2026 au 29/03/2027. À revérifier avant de partir.</p><h2>Ce modèle</h2><p class="src">Relief LiDAR HD de l'IGN à 50 cm autour de la voie, photos aériennes de l'IGN prises en été, tracé d'OpenStreetMap. Le tracé suit l'itinéraire d'été : en hiver, la bonne trace se choisit sur place. Les heures de soleil sont calculées pour le 28 janvier, sans compter les montagnes hors du modèle. Ne pas l'utiliser pour s'orienter.</p>`;
}
$('#liste').innerHTML = PASSAGES.map(p => `<button><i class="pt d${p.danger}"></i><span>${p.nom}</span><small>${Math.round(p.pos.y)} m</small></button>`).join('') + '<button id="tout"><i class="pt" style="visibility:hidden"></i>Toute la montagne</button>';
$$('#liste button').forEach((b, i) => b.onclick = () => { ouvre(0, '#liste', false); i < PASSAGES.length ? va(i) : ensemble(); });
$$('#onglets [data-o]').forEach(b => b.onclick = () => onglet(b.dataset.o));
const ouvre = (b, q, o = $(q).hidden) => { ['#liste', '#reglages'].forEach(k => $(k).hidden = k !== q || !o); $('#nom').setAttribute('aria-expanded', !$('#liste').hidden); $('#breg').setAttribute('aria-expanded', !$('#reglages').hidden); };
const details = o => { document.body.classList.toggle('det', o); $('#bdet').setAttribute('aria-pressed', o); taille(); };
$('#nom').onclick = () => ouvre(0, '#liste'); $('#breg').onclick = () => ouvre(0, '#reglages'); $('#ferme').onclick = () => details(false);
$('#bdet').onclick = () => { if (duo) duoOff(); details(!document.body.classList.contains('det')); };
ren.domElement.addEventListener('pointerdown', () => ouvre(0, '#liste', false));
// en POV ou en vidéo on reste dedans, sinon on vole vers le passage
function va(i) { i = clamp(i, 0, PASSAGES.length - 1); main = 0; libre = false; if (pov) { arretAuto(); povPose(PASSAGES[i].s); courant = i; videoSuit(); majInfo(); fiche(); } else aller(i); }
const ici = () => duo && vpass ? PASSAGES.findIndex(p => p.id === vpass) : courant; $('#prec').onclick = () => va(ici() - 1); $('#suiv').onclick = () => va(ici() + 1);
$('#chiver').onchange = e => { U.hiver.value = +e.target.checked; redessine(); };
$('#bpente').onchange = e => { U.pentes.value = +e.target.checked; $('#leg').style.display = e.target.checked ? 'flex' : 'none'; redessine(); };
$('#bacc').onchange = e => { accid.value = +e.target.checked; $('#lega').style.display = e.target.checked ? 'flex' : 'none'; redessine(); };
$('#bnoms').onchange = e => { noms = e.target.checked; redessine(); };
$('#hh').oninput = e => soleil(+e.target.value);

// ---------- boucle : on ne dessine que si quelque chose bouge ----------
const taille = () => { const [w, h] = dims(); if (duo) cam.fov = petit ? 60 : 76; finesse = petit ? 1.3 : pov ? 3.6 : 2.3; ren.setPixelRatio(nettete(pov)); ren.setSize(w, h, false); Object.assign(ren.domElement.style, { width: w + 'px', height: h + 'px' }); cam.aspect = w / h;
  // décale le centre optique vers la zone libre entre les panneaux
  if (pov) cam.setViewOffset(w, h, 0, duo && petit ? 0 : 40, w, h); else if (petit) cam.setViewOffset(w, h, 0, document.body.classList.contains('det') ? h * .28 : 50, w, h); else cam.setViewOffset(w, h, document.body.classList.contains('det') ? 175 : 0, 38, w, h);
  cam.updateProjectionMatrix(); ecran.value.set(w, h); profil(); redessine(); }; addEventListener('resize', taille);
ctl.surDouble = p => { const d = cam.position.clone().sub(p), l = d.length(); if (l < 4) return; d.setLength(Math.min(l * .5, Math.max(25, l * .06))); const q = p.clone().add(d); q.y = Math.max(q.y, sol(q.x, q.z) + 4); voler(q, p, 1400); };

// ---------- POV à gauche, vidéo à droite ----------
let vpass = null, vclip = 0;
const mss = t => `${t / 60 | 0}:${String(t % 60).padStart(2, '0')}`;
// état du lecteur YouTube, reçu par messages ; main = dernier instant où le visiteur a déplacé la POV lui-même
let yt = { id: null, t: 0, ts: 0, etat: -1, k: -1 }, main = 0, cherche0 = 0, libre = false; // libre : le visiteur marche, vidéo figée, la POV ne le ramène pas
const synchro = () => duo && (PLANS[yt.id] || P360[yt.id]), ytTemps = () => yt.t + (yt.etat === 1 ? Math.min(1.5, (performance.now() - yt.ts) / 1000) : 0);
const ytDit = (func, ...args) => $('#vcadre iframe')?.contentWindow.postMessage(JSON.stringify({ event: 'command', func, args }), '*');
addEventListener('message', e => { const f = $('#vcadre iframe'); if (!f || e.source !== f.contentWindow || typeof e.data !== 'string') return; let d; try { d = JSON.parse(e.data); } catch { return; } const n = d.info; if (!n || typeof n !== 'object') return; yt.vu = true;
  if (n.playerState !== undefined) { yt.t = ytTemps(); yt.ts = performance.now(); yt.etat = n.playerState; if (yt.etat === 1 && performance.now() - main > 800) libre = false; } if (n.currentTime !== undefined && performance.now() > (yt.saut || 0)) { yt.t = n.currentTime; yt.ts = performance.now(); } redessine(); });
setInterval(() => { if (duo && yt.id && !yt.vu) $('#vcadre iframe')?.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), '*'); }, 250);
function lance(id, t, fin, titre = '') { if (yt.id === id && yt.vu && (PLANS[id] || P360[id])) { ytSaute(t); ytDit('playVideo'); return; } yt = { id, t, ts: performance.now(), etat: -1, k: -1 };
  $('#vcadre').innerHTML = `<iframe title="${esc(titre)}" src="https://www.youtube-nocookie.com/embed/${id}?start=${t | 0}${fin && !PLANS[id] && !P360[id] ? `&end=${fin}` : ''}&autoplay=1&mute=1&rel=0&playsinline=1&cc_load_policy=1&hl=fr&enablejsapi=1&origin=${encodeURIComponent(location.origin)}" referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`; vise.a = null; if (P360[id] && pov) pov.regarde = false; }
function ytSaute(t) { yt.t = t; yt.ts = performance.now(); yt.saut = yt.ts + 500; yt.k = -1; ytDit('seekTo', t, true); }
const planA = (id, t) => { const L = PLANS[id]; let k = -1; while (k + 1 < L.length && L[k + 1][0] <= t) k++; return k; };
// la vidéo mène : la POV va où le plan est filmé et regarde du même côté
function suis(dt) { const k = planA(yt.id, ytTemps()), L = PLANS[yt.id], p = L[k]; if (!p) return; if (p[1] === null) { if (yt.etat === 1) ytDit('pauseVideo'); return; }
  const neuf = k !== yt.k; if (neuf) { yt.k = k; pov.regarde = false; pov.cale = false; etatPlan(p[4]); } if (yt.etat !== 1 && pov.cale) return;
  const n = L[k + 1], va = n?.[1] > p[1] ? Math.min(n[1] - p[1], (ytTemps() - p[0]) * .6) : 0; posS = Math.min(LON, p[1] + va); const q = surVoie(posS), a = surVoie(Math.min(LON, posS + 14)), b = surVoie(Math.max(0, posS - 14));
  const l = p[2] === null ? Math.atan2(a.x - b.x, -(a.z - b.z)) : p[2] * Math.PI / 180, t = p[3] * Math.PI / 180, loin = Math.hypot(q.x - pov.x, q.z - pov.z), f = 1 - Math.exp(-dt * 5);
  if (loin > 90) { pov.x = q.x; pov.z = q.z; pov.y = null; pov.lacet = l; pov.tang = t; } else { pov.x += (q.x - pov.x) * f; pov.z += (q.z - pov.z) * f; if (!pov.regarde) { const e = l - pov.lacet; pov.lacet += Math.atan2(Math.sin(e), Math.cos(e)) * f; pov.tang += (t - pov.tang) * f; pov.cale = Math.abs(Math.sin(e / 2)) < .004 && Math.abs(t - pov.tang) < .008 && loin < .3; } }
  let i = 0; PASSAGES.forEach((q, k) => { if (q.s <= posS + 60) i = k; }); if (i !== courant || neuf) { courant = i; listeClips(); } majInfo(); }
// ---------- vidéos 360 : la caméra de la vidéo tourne avec la POV (dans le lecteur YouTube, glisser à la souris ne tourne rien : ça met en pause) ----------
let choix = null; // extrait choisi à la main : dans ce passage on ne le remplace pas par une 360
const vise = { a: null, t: 0 }, RAD = Math.PI / 180, court = a => Math.atan2(Math.sin(a), Math.cos(a));
const plan360 = (id, t) => { const L = P360[id]; let k = 0; while (k + 1 < L.length && L[k + 1].d <= t) k++; return k; };
function a360(id, t) { const p = P360[id][plan360(id, t)], K = p.k; let i = 0; while (i < K.length - 2 && K[i + 1][0] <= t) i++; const a = K[i], b = K[Math.min(i + 1, K.length - 1)], u = b[0] > a[0] ? clamp((t - a[0]) / (b[0] - a[0]), 0, 1) : 0; return { p, s: Math.min(LON, a[1] + (b[1] - a[1]) * u), az: (a[2] + (b[2] - a[2]) * u) * RAD }; }
// après un clic dans la vidéo, le clavier reste chez YouTube : on le reprend dès que la souris revient sur la page
addEventListener('pointermove', () => { if (document.activeElement?.tagName === 'IFRAME' && !document.fullscreenElement) { document.activeElement.blur(); $('#bvid').focus({ preventScroll: true }); } });
// envoie au lecteur la direction de la POV ; même largeur de champ des deux côtés pour comparer
function tourne(t) { if (!yt.vu) return; const n = performance.now(); if (n - vise.t < 45) return; const yaw = -court(pov.lacet - a360(yt.id, t).az) / RAD, pitch = clamp(pov.tang / RAD, -89, 89), fov = clamp(2 * Math.atan(Math.tan(cam.fov * RAD / 2) * cam.aspect) / RAD, 30, 120), cle = [yaw, pitch, fov].map(v => v.toFixed(1)).join();
  if (cle === vise.a && n - vise.t < 1500) return; vise.a = cle; vise.t = n; ytDit('setSphericalProperties', { yaw: (yaw + 360) % 360, pitch, roll: 0, fov, enableOrientationSensor: false }); }
function suis360(dt) { const t = ytTemps(), L = P360[yt.id], k = plan360(yt.id, t); if (t >= L[L.length - 1].f) { if (yt.etat === 1) ytDit('pauseVideo'); return; }
  const { p, s } = a360(yt.id, t), neuf = k !== yt.k; if (neuf) { yt.k = k; etatPlan(p.sur); vise.a = null; }
  posS = s; const q = surVoie(s), a = surVoie(Math.min(LON, s + 20)), b = surVoie(Math.max(0, s - 20)), sens = p.sens < 0 ? -1 : 1, dir = Math.atan2((a.x - b.x) * sens, -(a.z - b.z) * sens), loin = Math.hypot(q.x - pov.x, q.z - pov.z), f = 1 - Math.exp(-dt * 5);
  if (loin > 90) { pov.x = q.x; pov.z = q.z; pov.y = null; if (!pov.regarde) { pov.lacet = dir; pov.tang = 0; } } else { pov.x += (q.x - pov.x) * f; pov.z += (q.z - pov.z) * f; }
  if (!pov.regarde) { pov.lacet += court(dir - pov.lacet) * (1 - Math.exp(-dt * 1.5)); pov.tang += (0 - pov.tang) * f; } tourne(t);
  let i = 0; PASSAGES.forEach((q, k) => { if (q.s <= posS + 60) i = k; }); if (i !== courant || neuf) { courant = i; listeClips(); } majInfo(); }
// le visiteur mène : on cherche le plan filmé le plus près et la vidéo y saute, en pause tant qu'il bouge
function prends(marche) { libre = marche; if (marche && yt.etat === 1) ytDit('pauseVideo'); main = performance.now(); if (!synchro() || main - cherche0 < 300) return; cherche0 = main; let m = 1e9, o = null;
  for (const id in PLANS) PLANS[id].forEach((p, k) => { if (p[1] === null) return; const d = Math.abs(p[1] - posS) + (id === yt.id ? 0 : marche ? 400 : 150) + (p[4] ? 0 : 15) + (p[0] > 1800 || id !== 'SQ0R1_G2Px8' && p[0] > 650 ? 60 : 0); if (d < m) { m = d; o = [id, k, p]; } });
  let ici = 0; PASSAGES.forEach((q, i) => { if (q.s <= posS + 60) ici = i; }); const en360 = !(choix && choix.ici === ici && !P360[choix.id]); if (en360) m += 150; for (const id in P360) { if (!en360 && id !== yt.id) continue; for (const p of P360[id]) for (let t = p.d; t < p.f; t += 2) { const e = Math.abs(a360(id, t).s - posS); if (e > 100) continue; const d = e + (id === yt.id ? 0 : 60) + (p.sens < 0 ? 40 : 0) + (p.sur ? 0 : 15) + (id === yt.id ? Math.min(15, Math.abs(t - yt.t) * .1) : 0); if (d < m) { m = d; o = [id, -1, [t, a360(id, t).s, 0, 0, p.sur]]; } } }
  if (o[0] !== yt.id) lance(o[0], o[2][0] + .3); else if (o[1] < 0) { if (Math.abs(o[2][0] - ytTemps()) > 3) { ytSaute(o[2][0]); ytDit('pauseVideo'); } } else if (o[1] !== yt.k) { ytSaute(o[2][0] + .3); yt.k = o[1]; ytDit('pauseVideo'); } etatPlan(o[2][4], Math.abs(o[2][1] - posS)); listeClips(true); }
function etatPlan(sur, ecart = 0) { const e = $('#vsync'); if (e) e.textContent = P360[yt.id] && ecart <= 60 ? (sur ? 'Même endroit. ' : 'Endroit estimé. ') + 'Tourne la vue 3D, la vidéo tourne avec' : !PLANS[yt.id] && !P360[yt.id] ? 'Explication, sans lieu filmé : la POV reste où tu es' : ecart > 60 ? `Plan filmé le plus proche, à ${Math.round(ecart / 10) * 10} m d'ici` : sur ? 'Même endroit, même direction' : 'Endroit estimé'; }
const clipCourant = () => { const l = VIDEOS[vpass] || [], t = ytTemps(); return yt.id && l[vclip]?.[0] === yt.id && !PLANS[yt.id] && !P360[yt.id] ? vclip : l.findIndex(c => c[0] === yt.id && t >= c[1] - 1 && (!c[2] || t < c[2])); };
function texte(c) { const id = c?.[0] ?? yt.id, t = c ? c[1] : ytTemps() | 0, q = Object.values(VIDEOS).flat().find(x => x[0] === id); $('#vtxt').innerHTML = `<b>${c ? c[3] : PASSAGES.find(p => p.id === vpass).nom}</b><br><span id="vsync"></span><br>${(c || q)[4]}. <a href="https://www.youtube.com/watch?v=${id}&t=${t}s" target="_blank" rel="noopener">YouTube</a>`; }
function listeClips(moi) { if (!duo) return; const id = PASSAGES[courant].id; if (VIDEOS[id] && (moi || clipCourant() < 0)) vpass = id; const l = VIDEOS[vpass] || [], n = clipCourant(), cle = vpass + n + yt.id; if (listeClips.cle === cle) return; listeClips.cle = cle; const w = $('#vsync')?.textContent; dessineClips(l, n); texte(l[n]); if (w) $('#vsync').textContent = w; }
function dessineClips(l, n) { $('#vclips').innerHTML = l.map((c, i) => `<button data-i="${i}" aria-pressed="${i === n}"><i class="g ${c[5]}">${GENRE[c[5]]}</i>${c[3]}</button>`).join(''); $$('#vclips button').forEach(b => b.onclick = () => { vclip = +b.dataset.i; choix = { id: l[vclip][0], ici: courant }; main = 0; libre = false; clips(); }); }
function clips() { const l = VIDEOS[vpass], c = l[vclip]; arretAuto(); listeClips.cle = ''; dessineClips(l, vclip);
  if (c[7]) { yt = { id: null, t: 0, ts: 0, etat: -1, k: -1 }; $('#vcadre').innerHTML = `<p>Cette chaîne bloque la lecture ici.<br><a class="act" href="https://www.youtube.com/watch?v=${c[0]}&t=${c[1]}s" target="_blank" rel="noopener">Ouvrir sur YouTube à ${mss(c[1])}</a></p>`; texte(c); return; }
  lance(c[0], c[1], c[2], c[3]); texte(c); etatPlan(P360[c[0]] ? P360[c[0]][plan360(c[0], c[1])].sur : PLANS[c[0]]?.[planA(c[0], c[1])]?.[4]); }
function arretAuto() { if (pov?.auto) { pov.auto = false; $('#lire').textContent = '▶'; } }
function videoSuit() { if (!duo) return; const id = PASSAGES[courant].id; if (id === vpass || !VIDEOS[id]) return; if (synchro() && performance.now() - main < 1000) return listeClips(true); vpass = id; vclip = 0; clips(); }
function duoOn(id) { arretMarche(); duo = true; vpass = null; document.body.classList.add('duo'); $('#bvid').setAttribute('aria-pressed', true); if (id) posS = PASSAGES.find(p => p.id === id).s; if (!pov) povOn(); else { povPose(clamp(posS, 0, LON)); taille(); majInfo(); } if (!vpass) videoSuit(); if (!vpass) { vpass = 'lachat'; clips(); } }
function duoOff() { $('#vclips').innerHTML = ''; duo = false; vpass = null; $('#vcadre').innerHTML = ''; yt = { id: null, t: 0, ts: 0, etat: -1, k: -1 }; listeClips.cle = ''; cam.fov = 66; document.body.classList.remove('duo'); $('#bvid').setAttribute('aria-pressed', false); taille(); }
$('#bvid').onclick = () => duo ? duoOff() : duoOn(courant < 0 ? 'couloir' : 0);
let tAv = performance.now();
function boucle(t) {
  requestAnimationFrame(boucle); for (let k = tours.length > 60 ? 4 : 2; k-- && tours.length;) tours.shift()(); const dt = Math.min(.1, (t - tAv) / 1000); tAv = t;
  if (vol) { const k = clamp((t - vol.t0) / vol.t, 0, 1), e = smooth(smooth(k)); cam.position.lerpVectors(vol.a, vol.b, e); cam.position.y += Math.sin(Math.PI * e) * vol.arc; ctl.target.lerpVectors(vol.ca, vol.cb, e); if (k >= 1) vol = null; redessine(); }
  if (marche) { posS += dt * 28; if (posS >= LON) { posS = LON; poseMarche(); arretMarche(); } else poseMarche(); majInfo(); } else if (pov) povPas(dt); else if (!vol) ctl.update(dt, touches); else cam.lookAt(ctl.target);
  if (touches.size && pov || pov?.auto) redessine();
  if (sale <= 0 && !file.length && !actifs) return; sale--;
  const g = sol(cam.position.x, cam.position.z) + (marche ? 3 : 2); if (!pov && cam.position.y < g) { cam.position.y = g; cam.lookAt(ctl.target); }
  cam.near = pov ? .3 : clamp(ctl.proche() * .3, .3, 60); cam.updateProjectionMatrix(); ciel.position.copy(cam.position);
  const p = surVoie(posS); grimpeur.position.copy(p); grimpeur.position.y += 1.5; grimpeur.scale.setScalar(Math.max(.8, cam.position.distanceTo(p) * .006)); grimpeur.visible = !marche && !pov;
  majTuiles(); ombresNettes(cam.position.y - sol(cam.position.x, cam.position.z), scene.children.filter(o => o.renderOrder || o === grimpeur)); ren.render(scene, cam); majEtiq();
}
cam.position.set(-7200, 6100, -5600); ctl.target.set(1300, 2900, 1000); taille(); soleil(930); majInfo(); fiche(); requestAnimationFrame(boucle);
const att = setInterval(() => { if (cache.get('0_0_0')?.etat === 2) { clearInterval(att); $('#charge').style.opacity = 0; setTimeout(() => $('#charge').remove(), 500); const id = location.hash.slice(1); if (PASSAGES.some(p => p.id === id)) duoOn(id); // lien direct : #couloir, #bosses…
  } }, 60);
window.__mb = { redessine, az360: () => P360[yt.id] ? a360(yt.id, ytTemps()).az : NaN, dit: ytDit, lance360: (id, t) => { if (!duo) duoOn(); main = 0; libre = false; pov.regarde = false; lance(id, t); }, yt: () => ({ ...yt, tt: ytTemps() }), posS: () => posS, voie: s => surVoie(s), cam, ctl, cache, aller, ren, sol, vol: () => vol, pov: () => pov, etat: () => ({ file: file.length, actifs, vis: [...cache.values()].filter(t => t.mesh?.visible).length, max: Math.max(...[...cache.values()].filter(t => t.mesh?.visible).map(t => t.l)) }), va: s => { posS = s; majInfo(); } };
