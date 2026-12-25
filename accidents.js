// Chiffres : étude Petzl / PGHM, 1990-2017, été seulement, secteur Tête Rousse - refuge du Goûter
export const SRC = {
  petzl: ['Étude Petzl et PGHM, 1990-2017', 'https://api.unil.ch/iris/server/api/core/bitstreams/13527bf0-f395-489a-a980-730003f9097e/content'],
  nhess: ['Étude des chutes de pierres, 2022', 'https://nhess.copernicus.org/articles/22/445/2022/'],
  igedd: ["Rapport de l'État (IGEDD)", 'https://www.igedd.developpement-durable.gouv.fr/IMG/pdf/014866-01_rapport_publie_cle56af1c.pdf'],
  dome17: ['France 3, septembre 2017', 'https://france3-regions.franceinfo.fr/auvergne-rhone-alpes/haute-savoie/chamonix/mont-blanc-alpiniste-roumain-se-tue-apres-chute-dome-du-gouter-1328949.html'],
  dome11: ['Forum Camptocamp, juillet 2011', 'https://forum.camptocamp.org/t/deux-alpinistes-coinces-sur-le-dome-du-gouter/113061'],
  oct18: ['ICI, octobre 2018', 'https://www.ici.fr/infos/faits-divers-justice/le-corps-d-un-alpiniste-disparu-retrouve-dans-le-mont-blanc-1540476780'],
  vallot15: ['Le Matin, avril 2015', 'https://www.lematin.ch/story/deux-alpinistes-bloques-trois-jours-sur-le-mont-blanc-217229009697']
};
// n = morts comptés ; cas = accidents mortels documentés sans total ; couleur de la voie
export const ZONES = [
  { id: 'couloir', s0: 8890, s1: 9000, n: 31, coul: [1, .55, .02], titre: '31 morts, 85 blessés', src: ['petzl', 'nhess'],
    txt: ["122 secours en 28 étés, sur 100 m de traversée", "Les chutes de pierres sont la première cause ici", "Moitié à la montée, moitié à la descente", "Conseil des études : passer entre 2h et 6h, au plus tard avant midi"] },
  { id: 'arete', s0: 9000, s1: 9620, n: 50, coul: [.92, .02, .05], titre: '50 morts, 73 blessés', src: ['petzl', 'igedd'],
    txt: ["La zone qui tue le plus du secteur, plus que le couloir", "On y meurt surtout en dévissant, et 7 fois sur 10 à la descente", "Dans les cas récents où on le sait, 83 % des victimes n'étaient pas encordées", "Une corde mal gérée aggrave aussi : il faut la passer derrière le rocher ou s'assurer"] },
  { id: 'dome', s0: 11000, s1: 12500, n: 0, coul: [.62, .2, .95], titre: 'Des morts, pas de total connu', src: ['dome11', 'dome17', 'oct18'],
    txt: ["Juillet 2011 : deux morts de froid, perdus au Dôme dans la tempête", "Septembre 2017 : chute mortelle en crevasse à la descente, un alpiniste séparé de ses compagnons", "Octobre 2018 : un mort en crevasse vers 3900 m, sur glace très dure"] },
  { id: 'vallot', s0: 12500, s1: 12900, n: 0, coul: [.62, .2, .95], titre: 'Piège à mauvais temps', src: ['vallot15'],
    txt: ["Avril 2015 : deux alpinistes bloqués trois jours à Vallot avant les secours"] },
  { id: 'bosses', s0: 12900, s1: 13600, n: 0, coul: [.62, .2, .95], titre: 'Des morts, pas de total connu', src: ['oct18', 'igedd'],
    txt: ["Octobre 2018 : un mort en descendant l'arête", "Le rapport de l'État la cite comme exposée, à cause du vent et de la glace"] }
];
