// Horaire calé sur de vraies cordées (Camptocamp), pauses comprises. Entre deux repères, le temps est réparti selon le relief.
const C = 'https://www.camptocamp.org/outings/';
// durées de base en heures : médianes arrondies des sorties sans train jusqu'au Nid d'Aigle
const BASE = { m: [4.5, 3.5, 4.75], d: [2.5, 2, 2.5] };
const PLANS = [
  { id: '3a', nom: '3 jours, sommet depuis Tête Rousse', vu: "On dort au Goûter en redescendant : pas de course contre la dernière benne", d: [9.25, 3.75, 8], j: [['bas', 'tr'], ['tr', 'haut', 'gouter'], ['gouter', 'bas']] },
  { id: '3b', nom: '3 jours, sommet depuis le Goûter', vu: "Le sommet le plus court, mais tout le retour le même jour", d: [9.25, 9, 4], j: [['bas', 'tr'], ['tr', 'gouter'], ['gouter', 'haut', 'bas']] },
  { id: '2t', nom: '2 jours par Tête Rousse', vu: "Fait en mars 2025, à ski à la descente. Tenté à pied en décembre 2013", d: [9.25, 3.75], j: [['bas', 'tr'], ['tr', 'haut', 'bas']] },
  { id: '2g', nom: '2 jours par le Goûter', vu: "Le plus fréquent en été et en novembre. En janvier, on arrive juste avant la nuit, sans marge", d: [9.25, 4], j: [['bas', 'gouter'], ['gouter', 'haut', 'bas']] },
  { id: '1', nom: "D'une traite, sans refuge", vu: "Départ vers minuit, à pied depuis Les Houches. Courant à la belle saison, vu jusqu'en novembre. Aucune trouvée de décembre à mars", d: [0], pied: 2, j: [['bas', 'haut', 'bas']] }];
const VRAIES = [
  ['Mars 2025, sommet, seul, à ski', 1747969, 'Bellevue 12h30, Tête Rousse 17h. Départ 7h30, Goûter 10h30, Dôme 12h45, sommet 15h30, Nid d\'Aigle 19h'],
  ['Mars 2023, sommet, seul', 1515192, '3 jours, des Houches aux Houches : vendredi 9h, dimanche 15h'],
  ['Février 2023, demi-tour à Vallot, premier alpinisme', 1511361, 'Les Houches 10h30, Tête Rousse 17h. Départ 8h, Goûter 12h, Vallot 15h. Lendemain : Goûter 8h30, Les Houches 13h'],
  ['Décembre 2014, demi-tour sous le Dôme', 582954, 'Nid d\'Aigle 8h, Tête Rousse 10h, puis 3h30 jusqu\'au Goûter. Départ 5h, froid extrême'],
  ['Décembre 2013, demi-tour à la Tournette', 478584, 'Bionnassay 10h30, Tête Rousse 17h. Départ 6h, Tournette 11h40, Tête Rousse 15h30'],
  ['Novembre 2025, sommet', 1834282, 'Tête Rousse 12h, Goûter 16h30. Départ 4h45, Vallot 6h45, sommet 9h15, Goûter 12h, Tête Rousse 14h, Nid d\'Aigle 15h15'],
  ['Novembre 2024, sommet', 1747734, 'Goûter 3h, sommet vers 9h30, parking 20h'],
  ['Novembre 2024, sommet, descente assurée à la corde', 1738019, 'Goûter 2h30, sommet 7h30, 3h rien que pour descendre jusqu\'au couloir, parking 19h'],
  ['Novembre 2015, sommet', 694063, 'Bellevue 8h, Goûter 14h30. Lendemain : départ 8h, sommet 12h, voiture 18h']];
const hm = h => { const m = Math.round(h * 12) * 5; return `${(m / 60 | 0) % 24}h${String(m % 60).padStart(2, '0')}`; }, champ = h => `${String(h | 0).padStart(2, '0')}:${String(Math.round(h % 1 * 60)).padStart(2, '0')}`, dur = h => { const m = Math.round(h * 12) * 5; return m < 60 ? m + ' min' : `${m / 60 | 0}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}`; };
export function calculs(P, LON, relief) { const s = id => id === 'bas' ? 0 : id === 'haut' ? LON : P.find(p => p.id === id).s, B = [0, s('tr'), s('gouter'), LON];
  const reel = (a, b, k) => { const haut = b > a, lo = Math.min(a, b), hi = Math.max(a, b); let t = 0; for (let i = 0; i < 3; i++) { const x = Math.max(lo, B[i]), y = Math.min(hi, B[i + 1]); if (y <= x) continue; const f = haut ? relief(x, y, 4) / relief(B[i], B[i + 1], 4) : relief(y, x, 4) / relief(B[i + 1], B[i], 4); t += (haut ? BASE.m[i] : BASE.d[2 - i]) * f; } return t * k; };
  return { s, reel }; }
export function onglet(c, { P, LON, relief, mem, garde }) {
  const { s, reel } = calculs(P, LON, relief), o = mem('plan3', { k: 1, p: '3a', d: {} });
  const rend = () => { const pl = PLANS.find(p => p.id === o.p), D = pl.d.map((x, i) => o.d[o.p]?.[i] ?? x); garde('plan3', o);
    c.innerHTML = `<h1>Votre horaire</h1><p>Calé sur de vraies cordées sans le train du haut, pauses comprises.</p><h2>Votre plan</h2><div class="plans">${PLANS.map(p => `<button data-p="${p.id}" aria-pressed="${p.id === o.p}">${p.nom}</button>`).join('')}</div><p class="src">${pl.vu}</p>
    <h2>Rythme : <span id="rt"></span></h2><input type="range" id="r" min="0.7" max="2" step=".05" value="${o.k}" style="width:100%" aria-label="Rythme"><div id="res"></div>
    <h2>À quelle heure ils partent</h2><ul><li><b>D'une traite depuis la vallée</b> : 20 cordées, la plupart autour de minuit</li><li><b>Du refuge du Goûter</b> : 12 sur 14 entre 2h45 et 3h45</li><li><b>De Tête Rousse</b> : entre 2h et 6h</li><li><b>De novembre à mars</b> : 2h30 à 8h du Goûter, 4h à 8h de Tête Rousse</li></ul><p class="src">Les trois premiers : 55 sorties récentes de mai à octobre, lues sur Camptocamp. Partir plus tôt laisse de la marge, mais l'attente du soleil au sommet est plus froide.</p>
    <h2>Les vraies cordées</h2><p>579 sorties publiées sur cette voie sur Camptocamp. De décembre à mars, 5 trouvées avec celles du Dôme : 2 sommets, 3 demi-tours. Aucune en janvier.</p>${VRAIES.map(([n, i, t]) => `<div class="vraie"><a href="${C}${i}" target="_blank" rel="noopener">${n}</a><br>${t}</div>`).join('')}
    <h2>Monter à Bellevue</h2><p>Benne des Houches de 8h45 à 16h30, dernière descente 16h15 (du 19 décembre au 5 février). Tramway : premier départ du Fayet 9h, dernier retour de Bellevue 16h45. À revérifier la veille.</p>`;
    const res = c.querySelector('#res'), calc = () => { c.querySelector('#rt').textContent = o.k < .88 ? 'rapide, bien acclimatés' : o.k <= 1.12 ? 'comme la plupart' : o.k <= 1.5 ? 'tranquille, ou neige molle' : 'trace à faire'; let t = '', av = [];
      pl.j.forEach((et, i) => { let h = D[i], x = s(et[0]); const l = (n, h, q = '') => t += `<div class="lig"><span>${n}</span><b>${hm(h)}${h % 24 < 7.5 || h > 17.9 ? ' <small>nuit</small>' : ''}${q}</b></div>`, dep = h; if (pl.pied && !i) h += pl.pied * o.k; t += `<div class="jr"><h2>Jour ${i + 1}</h2><label>Départ <input class="champ" type="time" data-j="${i}" value="${champ(D[i])}" aria-label="Départ jour ${i + 1}"></label></div>`; if (pl.pied && !i) l('Bellevue, à pied', h);
        for (const e of et.slice(1)) { const y = s(e), h0 = h; if (y > x) P.filter(p => p.s > x + 1 && Math.min(LON, p.s) <= y).forEach(p => l(p.nom, h0 + reel(x, Math.min(LON, p.s), o.k))); else for (const [id, n] of [['gouter', 'Goûter, à la descente'], ['tr', 'Tête Rousse, à la descente'], ['bas', 'Bellevue']]) if (s(id) < x && s(id) >= y) l(n, h0 + reel(x, s(id), o.k)); h = h0 + reel(x, y, o.k); if (e === 'haut' && h > 12) av.push(`Sommet à ${hm(h)} : c'est tard. En décembre 2013, un alpiniste a fait demi-tour pour ne pas y être après midi`); x = y; }
        t += `<p class="src">${dur(h - dep)} dehors</p>`; if (h > 17.9) av.push(`Jour ${i + 1} : arrivée de nuit, vers ${hm(h)}`); if (et.at(-1) === 'bas' && h > 16.25) av.push(h > 16.75 ? `Bellevue à ${hm(h)} : plus de benne ni de tramway, il faut finir à pied` : `Bellevue à ${hm(h)} : benne fermée, il reste le tramway de 16h45`); });
      res.innerHTML = (av.length ? `<div class="alertes"><b>À surveiller</b>${av.map(a => `<p>${a}</p>`).join('')}</div>` : '<div class="alertes ok"><b>Ça tient dans la journée</b></div>') + t; res.querySelectorAll('[data-j]').forEach(b => b.onchange = () => { const [a, m] = b.value.split(':'); if (!b.value) return; D[+b.dataset.j] = +a + m / 60; o.d[o.p] = [...D]; garde('plan3', o); calc(); }); };
    c.querySelector('#r').oninput = e => { o.k = +e.target.value; garde('plan3', o); calc(); }; c.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { o.p = b.dataset.p; rend(); }); calc(); };
  rend();
}
