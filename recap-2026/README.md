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

Où chaque photo apparaît :
- `MOMENTS` : les photos de la partie « app Photos », une à la fois, plein écran ;
- `SCENE_PHOTOS.bestOf` : le montage rapide (une coupe par beat). La dernière photo devient une tuile du mur ;
- `SCENE_PHOTOS.wall` : le mur de photos ;
- `LOCKSCREEN.wallpaper` : le fond d'écran de verrouillage de la fin.

**Photos trop petites ou floues** : `npm run check-photos` signale toute photo dont le petit côté fait moins de 1080 px, ou dont la netteté est trop faible. Les photos signalées restent dans les vignettes et le mur, mais ne sont plus utilisées en grand (la grande photo garde alors le visuel de remplacement). Le rendu rappelle la liste au démarrage.

### Changer les textes
- `MOMENTS` : la date et le lieu affichés en haut de chaque photo (« 14 juillet 2026 », « France »). `favorite: true` fait se remplir le cœur sur cette photo.
- `LOCKSCREEN` : les dates et heures de l'écran de verrouillage (« jeudi 31 décembre », 23:59 → « vendredi 1 janvier », 00:00).
- `CALENDAR` : année et noms des mois du calendrier d'ouverture.

### Changer les timings
`TIMELINE` donne l'instant de début de chaque scène, en secondes. Les animations internes sont relatives à ces repères : décaler `wall` de 0,5 s décale toute la scène.

Les coupes de photos sont dans `CUTS` :
- par défaut, elles sont régulières : les moments se partagent `photos` → `bestOf`, et les photos du best-of se partagent `bestOf` → `wall` ;
- `momentCuts` et `bestOfCuts` permettent de forcer tes propres instants (une valeur par photo).

### Ajouter la musique
1. Mets le fichier dans `public/music/` (MP3, M4A ou WAV).
2. Dans `MUSIC`, renseigne `src: "music/mon-son.mp3"` et `startFrom` (début de l'extrait, en secondes). Tu peux aussi régler le volume et les fondus.
3. Lance `npm run beats` : il détecte le tempo et les beats de l'extrait et écrit `src/beats.generated.ts`. Avec `CUTS.snapToBeats: true`, chaque coupe se déplace sur le beat le plus proche.
4. `npm run render`.

### Couleurs et typo
`COLORS` (fond noir, gris sombres iOS…) et `FONT_FAMILY`. La police Inter est embarquée dans `public/fonts/`.

## Déroulé
1. **0–3 s** : l'app Calendrier en mode sombre défile de janvier au 31 décembre, qui se remplit d'un rond blanc.
2. **3–15,2 s** : le rond s'ouvre sur l'app Photos. Une photo plein écran à la fois, avec la date et le lieu en haut, la pellicule et les outils en bas. On passe à la suivante comme d'un coup de doigt.
3. **15,2–18 s** : l'interface disparaît ; best-of rapide, une photo par beat.
4. **18–20,2 s** : dézoom sur le mur de toutes les photos, puis zoom sur le fond d'écran.
5. **20,2–28,3 s** : écran de verrouillage « jeudi 31 décembre, 23:59 ». L'heure roule jusqu'à 00:00 et la date passe à « vendredi 1 janvier ».
6. **28,3–30 s** : déverrouillage, puis retour au calendrier (la vidéo boucle).

## Mise en page par format
`src/layout.ts` contient les positions et tailles propres à chaque format :
- **vertical** : textes et boutons hors des 250 px du haut et du bas ; seules les photos vont jusqu'aux bords.
- **horizontal** : calendrier en colonne centrée, outils de l'app Photos sur la ligne de la pellicule, écran de verrouillage façon iPad.

## Structure

```
src/config.ts            ← tes données
src/layout.ts            ← mise en page vertical / horizontal
src/Recap.tsx            ← enchaînement des scènes + musique
src/scenes/              ← Calendar, Viewer (app Photos), Wall (best-of + mur), Lock (écran de verrouillage)
scripts/render.ts        ← rendu des MP4 et des stills
scripts/beats.ts         ← analyse des beats
scripts/check-photos.ts  ← contrôle taille/netteté
```

Le rendu utilise le Chromium installé dans `/opt/pw-browsers` s'il existe, sinon celui de Remotion. Tu peux en imposer un autre avec la variable `REMOTION_BROWSER`.
