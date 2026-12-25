// Vidéos 360 par passage, rien d'autre (choix du 25/12/2026) : [YouTube, début, fin, titre, quand]. Calage dans pistes360.js
const H = '2XnL61iWss0', C = 'bBlRwLoTEvk', S = 'GUH-u1XiuMU', G = 'ZrpL6pBshNU';
const h = 'Juin 2026, en été', c = '28 mai 2024, couloir bien enneigé', s = 'Mise en ligne en novembre 2023, couloir sec', g = 'Mise en ligne en juin 2026';
export const VIDEOS = {
  couloir: [[C, 0, 317, 'Tout le couloir enneigé', c], [S, 0, 490, 'Le couloir sec, sans neige', s]],
  gouter: [[G, 0, 39, 'L\'ancien refuge et l\'arête', g], [H, 2401, 2522, 'Retour au refuge par l\'arête', h]],
  dome: [[H, 1035, 2401, 'Du Dôme vers le refuge, en descente', h]],
  vallot: [[H, 0, 235, 'Montée vers les Bosses', h]],
  bosses: [[H, 28, 757, 'Toute l\'arête des Bosses', h], [G, 39, 290, 'Les Bosses et le passage sous le sérac', g]],
  tournette: [[H, 733, 1002, 'De la Tournette au sommet', h], [G, 254, 440, 'Les rochers de la Tournette', g]],
  sommet: [[H, 1002, 1035, 'Au sommet', h], [G, 440, 506, 'Le tour d\'horizon du sommet', g]]
};
