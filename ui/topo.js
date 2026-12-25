// Interface « Topo » : une page de guide à gauche, la voie dessinée de bas en haut à la bonne altitude.
// Avec la vidéo 360 (ou sur un écran bas) la page se replie en bande étroite. Sur téléphone debout : panneau en bas.
const $ = q => document.querySelector(q), NIV = ['', 'Peu exposé', 'Exposé', 'Passage dangereux'];
const m = x => Math.round(x).toLocaleString('fr-FR') + ' m', txt = (e, t) => { if (e.textContent !== t) e.textContent = t; }, on = (e, c, v) => { if (e.classList.contains(c) !== !!v) e.classList.toggle(c, !!v); };
function el(html, ou = document.body) { const t = document.createElement('template'); t.innerHTML = html.trim(); const e = t.content.firstElementChild; ou.append(e); return e; }
export default A => {
  const C = document.body.classList, tel = () => innerWidth < 900 && innerHeight > innerWidth, bande = d => !tel() && (d || innerHeight < 560);
  const p = el(`<section id="topo"><header><button data-a="avant" aria-label="Passage précédent">‹</button><div><h1></h1><p class="ch"></p></div><button data-a="apres" aria-label="Passage suivant">›</button></header>
    <div id="voie"><svg></svg></div><div id="film"></div>
    <div class="act1"><button data-a="marcher"></button><button data-a="video"></button></div>
    <div class="act2"><button data-a="suivre"></button><button data-a="dangers">Dangers et conseils</button><button data-a="son"></button><button data-a="reglages">Réglages</button></div></section>`);
  $('#film').append($('#vtxt'), $('#vclips')); $('#reglages').insertAdjacentHTML('afterbegin', '<b>Réglages</b>'); $('#paide').textContent = 'Glisse pour regarder, clic droit ou ZQSD pour te déplacer, molette pour la vitesse';
  const retour = document.createElement('button'); retour.id = 'retour'; retour.textContent = '← Fermer'; $('#fiche').prepend(retour); retour.onclick = () => A.details(false);
  const T = { marcher: () => $('#bpov').click(), video: () => $('#bvid').click(), suivre: () => $('#lire').click(), son: () => A.son(!A.etat().son), reglages: () => $('#reglages').hidden = !$('#reglages').hidden, avant: () => $('#prec').click(), apres: () => $('#suiv').click(),
    dangers: () => { const o = !C.contains('det'); if (o) A.onglet('passage'); A.details(o); } };
  p.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) { T[b.dataset.a](); b.blur(); A.redessine(); } });
  // place de la 3D ; la vidéo prend exactement la même taille à côté (ou dessous sur téléphone)
  A.MISE.marge = 20; A.MISE.rect = d => { const w = innerWidth, h = innerHeight; on(document.body, 'bande', bande(d)); on(document.body, 'tel', tel());
    if (tel()) { const b = h - (d ? 208 : 204), v = d ? Math.floor((b - 3) / 2) : b; vide(0, v + 3, w, v); return [0, 0, w, v]; }
    const g = C.contains('det') ? C.contains('large') && !d ? Math.min(880, Math.max(392, w * .58)) : Math.min(392, w * .45) : bande(d) ? 184 : 392, l = d ? Math.floor((w - g - 3) / 2) : w - g; document.body.style.setProperty('--g', g + 'px'); vide(g + l + 3, 0, l, h); return [g, 0, l, h]; };
  const geste = el('<div id="geste" role="group" aria-label="Ce que fait la souris"><button data-g="" aria-pressed="true">Tourner</button><button data-g="1" aria-pressed="false">Déplacer</button></div>');
  geste.onclick = e => { const b = e.target.closest('button'); if (!b) return; A.main(!!b.dataset.g); for (const x of geste.children) x.setAttribute('aria-pressed', x === b); b.blur(); };
  const vide = (x, y, w, h) => Object.assign($('#video').style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px', right: 'auto', bottom: 'auto' });
  const V = $('#voie'), sv = V.querySelector('svg'), h1 = p.querySelector('h1'), ch = p.querySelector('.ch'), bt = {}; p.querySelectorAll('[data-a]').forEach(b => bt[b.dataset.a] = b);
  let B = [], X, Y, der = -1;
  function dessine() { const h = V.clientHeight, w = V.clientWidth; if (h < 60) { X = null; return; } const et = C.contains('bande'), e = et ? 44 : 84, g = et ? 20 : 26, lab = et ? 78 : 132; X = s => g + s / A.LON * e; Y = z => h - 20 - (z - 1700) / 3150 * (h - 44); der = -1;
    let d = '', c = ''; A.PTS.forEach((q, i) => { if (i % 4 === 0) d += `${i ? 'L' : 'M'}${X(i * A.pas).toFixed(1)} ${Y(q.y).toFixed(1)}`; }); for (let z = 2000; z <= 4800; z += 400) c += `<path class="cn" d="M0 ${Y(z)}H${w}"/><text class="cz" x="${w - 12}" y="${Y(z) - 4}" text-anchor="end">${z}</text>`;
    sv.setAttribute('viewBox', `0 0 ${w} ${h}`); sv.innerHTML = `${c}<path class="mont" d="${d}L${X(A.LON)} ${h}L${g} ${h}Z"/><path class="tr" d="${d}"/><path class="fait"/>`;
    // noms écartés pour ne jamais se chevaucher
    const pas = Math.min(27, (h - 28) / (A.P.length - 1)), v = A.P.map(q => Y(q.pos.y)), L = v.slice(); for (let k = 0; k < 80; k++) { for (let i = 1; i < L.length; i++) { const r = pas - (L[i - 1] - L[i]); if (r > 0) { L[i - 1] += r / 2; L[i] -= r / 2; } } L[0] = Math.min(L[0], h - 14); L[L.length - 1] = Math.max(L.at(-1), 14); }
    B.forEach(b => b.remove()); B = A.P.map((q, i) => { const R = q.danger === 3 ? ' d' : ''; sv.insertAdjacentHTML('beforeend', `<path class="lien" d="M${X(q.s)} ${v[i]}L${lab} ${L[i]}"/><circle class="pt${R}" cx="${X(q.s)}" cy="${v[i]}" r="4"/>`);
      const b = el(`<button class="lieu${R}" style="top:${L[i]}px;height:${pas}px;left:${lab + 2}px"><span>${q.nom}</span>${A.videos[q.id] ? '<small>360</small>' : ''}</button>`, V); b.onclick = () => { A.va(i); b.blur(); }; return b; });
    sv.insertAdjacentHTML('beforeend', '<circle class="moi" r="7"/>'); maj(); }
  function maj() { const e = A.etat(), q = A.P[e.i]; txt(h1, q ? q.nom : 'La voie du Goûter'); txt(ch, q ? `${m(e.alt)}, pente ${Math.round(e.pente)}°. ${NIV[q.danger]}` : tel() ? 'Avance avec les flèches' : 'Clique un endroit pour y aller'); on(ch, 'd', q?.danger === 3);
    txt(bt.marcher, e.pov ? 'Revoir de haut' : 'Marcher dedans'); txt(bt.video, e.duo ? 'Fermer la vidéo' : 'Vidéo 360'); txt(bt.suivre, e.auto ? 'Pause' : e.duo ? 'Lecture' : 'Avancer tout seul'); txt(bt.son, e.son ? 'Couper le son' : 'Mettre le son'); on(bt.marcher, 'actif', e.pov); on(bt.dangers, 'actif', C.contains('det')); on(bt.reglages, 'actif', !$('#reglages').hidden);
    B.forEach((b, i) => on(b, 'ici', i === e.i)); if (!X || der === e.s) return; der = e.s; const c = sv.querySelector('.moi'); c.setAttribute('cx', X(e.s)); c.setAttribute('cy', Y(e.alt)); let f = ''; for (let i = 0; i * A.pas <= e.s; i += 4) f += `${i ? 'L' : 'M'}${X(i * A.pas).toFixed(1)} ${Y(A.PTS[i].y).toFixed(1)}`; sv.querySelector('.fait').setAttribute('d', f || 'M0 0'); }
  // glisser le long de la voie : on va au point le plus proche de la souris
  let y0 = null, tire = false; const vers = e => { const r = V.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let k = 0, n = 1e9; for (let i = 0; i < A.PTS.length; i += 2) { const d = Math.abs(Y(A.PTS[i].y) - y) + Math.abs(X(i * A.pas) - x) * .15; if (d < n) { n = d; k = i; } } A.sauter(k * A.pas); };
  V.addEventListener('pointerdown', e => { if (!X) return; y0 = e.clientY; tire = false; if (!e.target.closest('.lieu')) { tire = true; V.setPointerCapture(e.pointerId); vers(e); } }); V.addEventListener('pointermove', e => { if (y0 === null) return; if (!tire && Math.abs(e.clientY - y0) > 5) { tire = true; V.setPointerCapture(e.pointerId); } if (tire) vers(e); });
  for (const t of ['pointerup', 'pointercancel']) V.addEventListener(t, () => y0 = null);
  A.MISE.trame = maj; new ResizeObserver(dessine).observe(V); A.taille(); document.fonts?.ready.then(A.redessine);
};
