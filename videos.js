// Extraits par passage : [YouTube, début, fin, titre, qui / quand, genre, s sur la voie (option), 1 = pas intégrable]
// genre : hiver, froid (hors hiver mais neige et froid), pro, danger. Repères vérifiés sur les images et sous-titres le 25/12/2026.
const SOLO = 'SQ0R1_G2Px8', ELIO = '4QSZKmWy-pI', FEV = 'hR9XEke2Ves', G1 = 'kMXCx9-Q-AM', G2 = 'yrzC4ZBQp4I';
const solo = 'Bartek Wnęk, seul en hiver, mis en ligne en mars 2026. En polonais', elio = 'Elio, sommet en novembre 2025, conditions d\'hiver', fev = 'No Expiry Date, tentative de février 2025', guide = 'Pavlos Tsiantos, guide IFMGA, décembre 2026. En anglais';
export const VIDEOS = {
  lachat: [[SOLO, 476, 575, 'La voie du tramway sous la neige', solo, 'hiver'], [SOLO, 575, 640, 'Dans le tunnel', solo, 'hiver'], [FEV, 237, 400, 'Trace et entrée du tunnel enneigée', fev, 'hiver', 0, 1]],
  nid: [[SOLO, 612, 700, 'Sortie du tunnel, chercher la trace', solo, 'hiver'], [FEV, 395, 530, 'Arrivée au soir, puis risque de plaque', fev, 'hiver', 0, 1]],
  rognes: [[SOLO, 672, 765, 'Montée dans la neige, raccourci d\'hiver', solo, 'hiver'], ['M0oMcuJns0U', 0, 0, 'Chercher une victime d\'avalanche', 'ENSA Chamonix, janvier 2020', 'pro'], [FEV, 515, 690, 'Pentes chargées vers Tête Rousse', fev, 'hiver', 0, 1]],
  tr: [[SOLO, 760, 850, 'Dernière arête et local d\'hiver', solo, 'hiver'], [FEV, 690, 850, 'Tête Rousse, puis demi-tour', fev, 'hiver', 0, 1]],
  couloir: [[SOLO, 1022, 1065, 'Traversée du couloir en hiver', solo, 'hiver', 8890], [G1, 15, 375, 'Comment un guide décide de traverser', guide, 'pro', 8890], [G1, 181, 310, 'Un crampon qui lâche dans le couloir', guide, 'pro', 8890], ['yuCqZm0zvsw', 12, 0, 'Pourquoi on y meurt, et quoi faire', 'Fondation Petzl, 2020', 'pro'], ['hhQRiwFeCqc', 0, 0, 'Grosse chute de pierres', '31 juillet 2024, été', 'danger'], [ELIO, 220, 305, 'De nuit, entre Tête Rousse et l\'arête', elio, 'froid', 8890]],
  arete: [[SOLO, 1065, 1135, 'La montée en mixte, câbles et échelle', solo, 'hiver', 9120], [SOLO, 1826, 1912, 'La descente, là où on tombe le plus', solo, 'hiver', 9500], [G2, 15, 238, 'Grimper l\'arête, le rythme', guide, 'pro', 9120], [G2, 617, 772, 'La descente et la fatigue', guide, 'pro', 9500], [ELIO, 330, 398, 'Le haut de l\'arête au lever du jour', elio, 'froid', 9400]],
  gouter: [[SOLO, 1135, 1265, 'Le local d\'hiver et l\'arête du refuge', solo, 'hiver'], [ELIO, 388, 415, 'Le refuge d\'hiver, puis on repart', elio, 'froid']],
  dome: [[SOLO, 1538, 1645, 'Crevasse cachée sous la trace', solo, 'hiver'], [SOLO, 1446, 1540, 'Neige profonde, doigts gelés', solo, 'hiver'], ['z93_oX7fjM8', 0, 0, 'Encordement et sortie de crevasse', 'ENSA Chamonix, 2015', 'pro'], [G2, 238, 399, 'Du Goûter à Vallot', guide, 'pro'], [ELIO, 402, 450, 'La montée au Dôme', elio, 'froid']],
  vallot: [[SOLO, 1670, 1790, 'Demi-tour à 10 h, et pourquoi', solo, 'hiver'], [G2, 772, 0, 'Quand un guide fait demi-tour', guide, 'pro'], [ELIO, 455, 490, 'L\'arrivée à l\'abri Vallot', elio, 'froid']],
  bosses: [[ELIO, 490, 560, 'L\'arête des Bosses', elio, 'froid', 13275], [G2, 399, 617, 'Neige, corniches, glace et crampons', guide, 'pro']],
  tournette: [[ELIO, 530, 570, 'La fin de l\'arête', elio, 'froid'], [G2, 463, 617, 'Ce qui change sur l\'arête', guide, 'pro']],
  sommet: [[ELIO, 565, 650, 'Au sommet', elio, 'froid'], [ELIO, 650, 690, 'Début de la descente', elio, 'froid'], ['ekksbVDK-Xk', 0, 0, 'Sommet le 11 janvier 2009', 'Jelea, Luca et Rata, image ancienne', 'hiver', 0, 1]]
};
export const GENRE = { hiver: 'Hiver', froid: 'Novembre', pro: 'Pro', danger: 'Été' };
