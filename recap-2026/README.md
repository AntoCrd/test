# Récap 2026 (Remotion)

Vidéo « récap de mon année » de 30 s, 60 fps, H.264, en deux formats issus d'une seule composition (`Recap`, paramétrée par `format`) :

- `out/recap-2026-vertical.mp4` : 1080×1920 (Reels / TikTok / Stories)
- `out/recap-2026-horizontal.mp4` : 1920×1080 (YouTube / LinkedIn)

> Direction artistique sombre (fond noir, style iOS en mode sombre). Version actuelle : **sans photos ni musique**. Les photos sont remplacées par des paysages simples générés dans le code, et la vidéo est muette.

## Installation

```bash
cd recap-2026
npm install
```

## Commandes

| Commande | Effet |
|---|---|
| `npm run studio` | Aperçu interactif dans le navigateur (choisir `format` dans les props) |
| `npm run check-photos` | Vérifie la taille et la netteté des photos (voir plus bas) |
| `npm run beats` | Analyse la musique et cale les coupes sur les beats |
| `npm run stills` | Une image toutes les 2 s, dans les deux formats → `out/stills/` |
| `npm run stills -- --at=3.5,16.8` | Images à des instants précis |
| `npm run render` | Rend les deux MP4 dans `out/` |
| `npm run render -- vertical` | Rend un seul format |

Ordre conseillé après une modification : `npm run check-photos && npm run beats && npm run stills`, vérifier les images, puis `npm run render`.

## Tout se règle dans `src/config.ts`

### Changer les photos
1. Copie tes fichiers dans `public/photos/`.
2. Dans `PHOTOS`, remplace `src: null` par le chemin, par exemple :
   ```ts
   jan: { src: "photos/ski-janvier.jpg", focal: { x: 0.5, y: 0.3 }, placeholder: {...} },
   ```
   - `focal` est le point focal pour le recadrage (`object-fit: cover`). `x` et `y` vont de 0 à 1 : `{0.5, 0.5}` = centre (valeur par défaut), `y: 0.3` = garder plutôt le haut.
   - `placeholder` ne sert que tant que `src` vaut `null`. Tu peux le laisser.
3. Tu peux ajouter autant d'entrées que tu veux (`concert`, `plage2`…) et les utiliser ailleurs dans la config.

Une photo par mois dans `MONTHS` (champ `photo`) : ce sont les cartes du carrousel. Les autres photos se règlent ailleurs :
- `SCENE_PHOTOS.pop` : la photo qui sort du 31 décembre (par défaut, celle de janvier) ;
- `BENTO.photos` : les petites tuiles photo de la grille de widgets ;
- `SCENE_PHOTOS.mosaic` : le mur de photos de la fin.

**Photos trop petites ou floues** : `npm run check-photos` signale toute photo dont le petit côté fait moins de 1080 px, ou dont la netteté est trop faible. Les photos signalées restent dans les vignettes et la mosaïque, mais ne sont plus utilisées en grand (la grande photo garde alors le visuel de remplacement). Le rendu rappelle la liste au démarrage.

### Changer les widgets (chiffres de l'année)
`BENTO.stats` contient les tuiles chiffres. Par défaut : 365 jours, 52 semaines, 12 mois. Mets les tiens, par exemple `{ value: 1240, label: "km parcourus" }` ou `{ value: 14, label: "concerts" }`. Les chiffres comptent de 0 jusqu'à la valeur. `BENTO.title` est le titre de la grille (« Mon année »). La grande tuile reprend la carte de Décembre du carrousel.

### Changer les textes
- `ENDING` : les cartes de texte de fin (« JANVIER – DÉCEMBRE / 2026 », « Merci pour cette année. », « En route vers 2027 »), avec un mot surligné en option (`highlight`).
- `SIGNATURE` : ton pseudo, affiché discrètement sous la dernière carte.
- `CALENDAR` : année et noms des mois du calendrier d'ouverture.
- `MONTHS` : noms longs (barre horizontale) et courts (bande verticale).

### Changer les timings
`TIMELINE` donne l'instant de début de chaque scène, en secondes. Les animations internes sont relatives à ces repères : décaler `mosaic` de 0,5 s décale toute la scène.

Les coupes de photos sont dans `CUTS` :
- par défaut, elles sont régulières (12 mois répartis entre `months + monthsLead` et `bento`) ;
- `monthCuts: [4.3, 4.9, …]` (12 valeurs) pour forcer tes propres instants.

### Ajouter la musique
1. Mets le fichier dans `public/music/` (MP3, M4A ou WAV).
2. Dans `MUSIC`, renseigne `src: "music/mon-son.mp3"` et `startFrom` (début de l'extrait, en secondes). Tu peux aussi régler le volume et les fondus.
3. Lance `npm run beats` : il détecte le tempo et les beats de l'extrait et écrit `src/beats.generated.ts`. Avec `CUTS.snapToBeats: true`, chaque coupe se déplace sur le beat le plus proche.
4. `npm run render`.

### Couleurs et typo
`COLORS` (fond noir, surfaces gris sombre iOS, surligneur jaune…) et `FONT_FAMILY`. La police Inter est embarquée dans `public/fonts/`.

## Mise en page par format
`src/layout.ts` contient les positions et tailles propres à chaque format :
- **vertical** : calendrier pleine largeur, grandes cartes du carrousel avec les voisines qui dépassent, widgets sur 2 colonnes, titres plus gros. Rien d'important dans les 250 px du haut et du bas, sauf la mosaïque, qui est volontairement plein cadre.
- **horizontal** : calendrier en colonne centrée, carrousel avec 2 voisines visibles de chaque côté, widgets sur 4 colonnes, mosaïque 6×4.

## Structure

```
src/config.ts            ← tes données
src/layout.ts            ← mise en page vertical / horizontal
src/Recap.tsx            ← enchaînement des scènes + musique
src/scenes/              ← Calendar (défilement janv. → 31 déc.), Carousel (12 mois), Bento (widgets), Mosaic, Ending (textes de fin)
scripts/render.ts        ← rendu des MP4 et des stills
scripts/beats.ts         ← analyse des beats
scripts/check-photos.ts  ← contrôle taille/netteté
```

Le rendu utilise le Chromium installé dans `/opt/pw-browsers` s'il existe, sinon celui de Remotion. Tu peux en imposer un autre avec la variable `REMOTION_BROWSER`.
