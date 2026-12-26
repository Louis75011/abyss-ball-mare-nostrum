/*
 * Bande-annonce : des vues du jeu, mises en mouvement par le lecteur commun (bande.js).
 */
if (window.SalleBande) {
  window.SalleBande.init(Object.assign({
    "titre": "ABYSS BALL : Mare Nostrum",
    "album": {
      "lignes": [
        "ABYSS BALL",
        "Mare Nostrum"
      ],
      "devise": "Duc in altum",
      "vues": [
        [
          "img/bande/2.jpg",
          "Morsure du Tigre Marin : duel devant la cage"
        ],
        [
          "img/bande/3.jpg",
          "Rencontre ! Tirer, dribbler, passer ou technique spéciale"
        ],
        [
          "img/bande/4.jpg",
          "But de Cassius face aux Spectres de Parthénope"
        ],
        [
          "img/bande/5.jpg",
          "Mercato : dix recrues à engager en Deniers"
        ],
        [
          "img/bande/6.jpg",
          "Alerte cage : capter, repousser ou Arrêt Léviathan"
        ],
        [
          "img/bande/7.jpg",
          "Mode Aventure : six chapitres jusqu'au Trône de Neptune"
        ]
      ]
    }
  },
  { titreVisible: '#menu-btn-howto, #intro-btn-skip' }));
}
