# ABYSS BALL : Mare Nostrum

Sport-RPG subaquatique jouable directement dans le navigateur : on mène la **Légion d'Ostia** dans des bassins sphériques en 2.5D, entre phases de nage en temps réel et duels au tour par tour, à la manière des jeux de football tactique des années 90 (croix directionnelle, choc des techniques, caméra de tir).

**Jouer en ligne : https://abyss-ball-mare-nostrum.vercel.app**

## Le principe

- **Mode Aventure** : campagne en cinq chapitres, plus un sixième chapitre d'après-partie (*Le Trône de Neptune*), avec dialogues entre les matchs. Le butin d'un chapitre n'est versé qu'une fois ; le rejouer rapporte la prime d'un match amical.
- **Coupe des Abysses** : tournoi éliminatoire en trois tours (quarts, demies, finale). Une défaite renvoie au premier tour, un match nul se rejoue.
- **Match amical** : six adversaires de niveau croissant, du Rang I au Rang VI.
- **Gestion d'équipe** : vestiaire, formations tactiques, mercato calibré au niveau, armurerie.
- **Seize joueurs latins** (Cassius, Aurelius, Lucius, Valerius, Severus, Octavius…), chacun avec ses statistiques, son poste et ses techniques.
- **Trois strates de profondeur** (Surface, Médian, Profond) : on change de strate pour échapper au marquage ou couper une passe.
- **Duels** : à l'approche d'un adversaire, le jeu se fige et la croix tactique propose Tirer, Dribbler, Passer ou une Technique. Au tir, la caméra bascule dans le couloir de tir puis dans la cage, avec trois dénouements : but, arrêt capté, ou ballon repoussé (flèche de rebond à suivre).
- Progression unique : l'expérience et les Deniers gagnés comptent pour tous les modes. Sauvegarde dans le navigateur.
- Bruitages synthétisés en direct (Web Audio API), sans aucun fichier audio.

## Comment jouer

Au premier match, quatre bulles s'affichent sur l'écran de jeu (la cage à viser, le nageur dirigé, la passe, le tir). Quatre autres arrivent au premier duel, puis au premier tir adverse (le choix du gardien). Le jeu est entièrement figé pendant les bulles, on peut les passer, et le texte suit l'appareil utilisé (clavier et souris, manette, tactile).

- Bouton **Comment jouer** de l'accueil : présentation du jeu, et l'aide à l'écran revient au prochain match.
- Entrée **Comment jouer** du menu pause : revoir tout de suite les bulles de la situation en cours.

## Commandes

| Action | Clavier | Manette | Tactile |
|---|---|---|---|
| Nager | Z Q S D ou flèches | stick gauche ou croix | pavé à l'écran |
| Passe sur la carte | clic gauche (coéquipier ou espace libre) | A, viseur au stick, A pour valider, B pour annuler | bouton Passe |
| Ouvrir le duel tactique (avec le ballon) | Espace | Y | bouton Duel |
| Choix dans le duel | flèches ou touches 1 à 4 | croix ou stick | toucher le choix |
| Changer de strate | R (vers la surface) / E (vers le fond) | LB / RB | boutons Z |
| Dialogues, fin de match | Entrée ou Espace | A | toucher |
| Menus, vestiaire, boutique | souris | croix ou stick, A valide, B revient, LB / RB changent d'onglet | toucher |
| Pause et réglages | Échap | Start | bouton pause en haut à droite |
| Plein écran | F | - | bouton ⛶ |

## Pause et réglages

Le menu commun de la salle de jeux met le match entièrement en pause (nage, chronomètre, cinématiques). On y règle le volume des bruitages, la difficulté (Facile, Normal, Difficile : les statistiques de l'adversaire sont réduites ou augmentées d'environ 12 %), le plein écran, et on y retrouve les commandes, le retour au titre et la salle de jeux. Les réglages et l'état du bouton Audio sont mémorisés. Quitter un match en cours demande confirmation : il n'est pas enregistré.

**Records** (dans le même menu) : victoires, nuls et défaites, victoires et plus large écart par difficulté, buts marqués, plus longue série sans défaite, Coupes gagnées (dont en difficile). Seuls les matchs terminés comptent, au niveau le plus facile réellement joué pendant le match (ou pendant les trois tours d'une Coupe). L'écran de fin annonce un « Nouveau record ! ». Réinitialiser la sauvegarde du club n'efface pas les records.

**Sauvegarde** : un code (à copier ou à télécharger) transporte le club, les records et les réglages d'un appareil à l'autre. L'importer remplace la sauvegarde de l'appareil.

Sur un écran large et bas (Steam Deck en 1280x800, 720p), le match s'ajuste à la hauteur pour tenir sans défilement.

La manette suit la norme du navigateur (Xbox, PlayStation, Switch Pro, Steam Deck). Sur Steam Deck, choisir le modèle de commandes « Manette » de Steam. Toutes les manettes branchées sont lues ensemble pour les menus, les dialogues et le choix des techniques : deux personnes peuvent choisir chacune avec la leur (le match reste à un seul joueur). Au lancement, deux signatures (FloMilio, puis Waitoz) passent d'une touche, d'un clic ou d'un bouton de manette ; `?nointro` dans l'adresse les supprime, le menu Pause permet de les couper (« Écrans d'ouverture »).

## Installer comme une application

Le jeu est une application web progressive (PWA) : il s'installe et fonctionne ensuite hors ligne.

- **Ordinateur** (Chrome, Edge) : icône d'installation dans la barre d'adresse.
- **iPhone** (Safari) : Partager puis « Sur l'écran d'accueil ».
- **Android** (Chrome) : menu ⋮ puis « Installer l'application ».

## Lancer en local

Aucune dépendance pour jouer, aucune étape de compilation.

```bash
git clone https://github.com/Louis75011/abyss-ball-mare-nostrum.git
cd abyss-ball-mare-nostrum
python3 -m http.server 8080
# puis ouvrir http://localhost:8080
```

Ouvrir `index.html` directement (`file://`) fonctionne aussi, mais sans l'installation ni le mode hors ligne.

## Structure

```
index.html              la page : écrans (intro, menu, préparation, vestiaire, match) et styles propres au jeu
css/tailwind.css        feuille Tailwind compilée (plus de dépendance au CDN)
js/intro.js             signatures d'ouverture (FloMilio, Waitoz)
js/socle.js             menu pause, réglages, records et code de sauvegarde communs à la salle de jeux (copie à l'identique)
js/jeu.js               le moteur : audio, données (joueurs, équipes, techniques), sauvegarde, aventure, match, croix tactique, caméra de tir, rendu
js/extras.js            plein écran, numéro de version, service worker
manifest.webmanifest    métadonnées d'installation
sw.js                   service worker (mode hors ligne)
icons/icon.svg          icône de l'application
vercel.json             en-têtes d'hébergement
outils/controle_salle.mjs   contrôle (node) des signatures, des deux manettes et du bouton Pause
```

### Recompiler la feuille Tailwind

Seulement si de nouvelles classes Tailwind apparaissent dans `index.html` ou `js/jeu.js` :

```bash
npx tailwindcss@3 -i <(printf '@tailwind base;@tailwind components;@tailwind utilities;') \
  -o css/tailwind.css --content "index.html,js/jeu.js" --minify
```

## Déploiement

Le dépôt est relié à Vercel : chaque `git push` sur `main` met le jeu en ligne automatiquement. Le site est purement statique et se déplace sans modification vers GitHub Pages, Netlify ou Cloudflare Pages.

Après une modification, incrémenter `VERSION` dans `js/extras.js` (affichée en bas à droite) et dans `sw.js`, pour que les joueurs ayant installé l'application reçoivent la nouvelle version.

## Pistes d'évolution

- Second joueur humain (manette 2) ou duel en ligne, sur le modèle de [Bataille des Champions](https://github.com/Louis75011/bataille-champions)
- Découpage de `js/jeu.js` en modules thématiques

## Licence

[MIT](LICENSE) - Louis Rouanet, [arx-systema.fr](https://www.arx-systema.fr)
