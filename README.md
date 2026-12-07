# ABYSS BALL : Mare Nostrum

Sport-RPG subaquatique jouable directement dans le navigateur : on mène la **Légion d'Ostia** dans des bassins sphériques en 2.5D, entre phases de nage en temps réel et duels au tour par tour, à la manière des jeux de football tactique des années 90 (croix directionnelle, choc des techniques, caméra de tir).

**Jouer en ligne : https://abyss-ball-mare-nostrum.vercel.app**

## Le principe

- **Mode Aventure** : campagne en cinq chapitres, plus un sixième chapitre d'après-partie (*Le Trône de Neptune*), avec dialogues entre les matchs.
- **Coupe des Abysses** : tournoi éliminatoire en trois tours (quarts, demies, finale).
- **Match amical** : six adversaires de niveau croissant, du Rang I au Rang VI.
- **Gestion d'équipe** : vestiaire, formations tactiques, mercato calibré au niveau, armurerie.
- **Seize joueurs latins** (Cassius, Aurelius, Lucius, Valerius, Severus, Octavius…), chacun avec ses statistiques, son poste et ses techniques.
- **Trois strates de profondeur** (Surface, Médian, Profond) : on change de strate pour échapper au marquage ou couper une passe.
- **Duels** : à l'approche d'un adversaire, le jeu se fige et la croix tactique propose Tirer, Dribbler, Passer ou une Technique. Au tir, la caméra bascule dans le couloir de tir puis dans la cage, avec trois dénouements : but, arrêt capté, ou ballon repoussé (flèche de rebond à suivre).
- Progression unique : l'expérience et les Deniers gagnés comptent pour tous les modes. Sauvegarde dans le navigateur.
- Bruitages synthétisés en direct (Web Audio API), sans aucun fichier audio.

## Commandes

| Action | Clavier | Manette | Tactile |
|---|---|---|---|
| Nager | Z Q S D ou flèches | stick gauche ou croix | pavé à l'écran |
| Passe sur la carte | clic gauche (coéquipier ou espace libre) | A, viseur au stick, A pour valider, B pour annuler | bouton Passe |
| Ouvrir le duel tactique | Espace | Y ou Start | bouton Tactique |
| Choix dans le duel | flèches ou touches 1 à 4 | croix | toucher le choix |
| Changer de strate | R (vers la surface) / E (vers le fond) | LB / RB | boutons Z |
| Dialogues, fin de match | Entrée ou Espace | A | toucher |
| Plein écran | F | - | bouton ⛶ |

La manette suit la norme du navigateur (Xbox, PlayStation, Switch Pro, Steam Deck). Sur Steam Deck, choisir le modèle de commandes « Manette » de Steam.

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
js/jeu.js               le moteur : audio, données (joueurs, équipes, techniques), sauvegarde, aventure, match, croix tactique, caméra de tir, rendu
js/extras.js            plein écran, numéro de version, service worker
manifest.webmanifest    métadonnées d'installation
sw.js                   service worker (mode hors ligne)
icons/icon.svg          icône de l'application
vercel.json             en-têtes d'hébergement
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

- Navigation des menus à la manette (aujourd'hui, la manette agit pendant les matchs)
- Second joueur humain (manette 2) ou duel en ligne, sur le modèle de [Bataille des Champions](https://github.com/Louis75011/bataille-champions)
- Découpage de `js/jeu.js` en modules thématiques
- Tableau des meilleurs scores

## Licence

[MIT](LICENSE) - Louis Rouanet, [arx-systema.fr](https://www.arx-systema.fr)
