# Récap 2026 (Remotion)

Vidéo « récap de mon année » de 30 s, 60 fps, H.264, en deux formats issus d'une seule composition (`Recap`, paramétrée par `format`) :

- `out/recap-2026-vertical.mp4` : 1080×1920 (Reels / TikTok / Stories)
- `out/recap-2026-horizontal.mp4` : 1920×1080 (YouTube / LinkedIn)

> Un « inside ma vie » en film, quasiment sans texte : le calendrier iOS défile jusqu'au 31 décembre, le 31 s'ouvre sur les photos, qui s'enchaînent avec des transitions variées en accélérant, un mur 3D de toutes les photos, puis une dernière photo qui se referme sur le 1er janvier 2027. Version actuelle : **sans photos**, remplacées par des fonds flous (effet bokeh) pré-générés dans `public/placeholders/`. Le son est une **musique de démo et des bruitages** composés pour ce montage (voir plus bas).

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
   - `placeholder` ne sert que tant que `src` vaut `null`. Tu peux le laisser. Si tu ajoutes une entrée sans photo, lance `npm run placeholders`.
3. Tu peux ajouter autant d'entrées que tu veux (`concert`, `plage2`…) et les utiliser ailleurs dans la config.

Où chaque photo apparaît :
- `SEQUENCE` : toutes les photos du film, dans l'ordre. Une même photo peut revenir ;
- `FINAL_PHOTO` : la dernière photo, celle qui se referme sur le 1er janvier ;
- le mur 3D reprend toutes les photos de `SEQUENCE`.

**Photos trop petites ou floues** : `npm run check-photos` signale toute photo dont le petit côté fait moins de 1080 px, ou dont la netteté est trop faible. Les photos signalées ne sont pas utilisées en grand (la grande photo garde alors le visuel de remplacement). Le rendu rappelle la liste au démarrage.

### Changer les transitions
`TRANSITIONS` : la liste des transitions utilisées à tour de rôle selon la durée du plan (`slow`, `medium`, `fast`). Au choix : `zoom`, `mask`, `slide`, `blur`, `whip`, `whipV`, `strips`, `cut`. `firstShot` et `lastShot` règlent l'accélération (durée relative du premier et du dernier plan).

Le seul texte de la vidéo est celui du calendrier : `CALENDAR` (année et noms des mois). La fin affiche automatiquement l'année suivante.

### Changer les timings
`TIMELINE` donne l'instant de début de chaque partie, en secondes (`open`, `wall`, `final`, `close`, `end`).

Les coupes : par défaut, les photos se partagent `open` → `wall` en accélérant. `CUTS.sequenceCuts` permet de forcer tes propres instants (un par photo de `SEQUENCE`).

### Musique de démo et bruitages
- `public/music/demo.mp3` : morceau original de 30 s à 120 BPM, synthétisé par `scripts/demo-audio.py` (aucun sample, aucun droit). Il suit le montage : nappe pendant le calendrier, la musique démarre quand le 31 s'ouvre, ça monte avec un roulement jusqu'au mur de photos (le « drop » à 19 s), respiration sur la dernière photo, cloche quand le rond devient le 1er janvier.
- `public/sfx/` : bruitages courts (tics de molette du calendrier, whooshes, déclencheur photo, cloche…). `src/components/SoundEffects.tsx` les place automatiquement à chaque transition : si tu changes les photos ou les timings, ils suivent.
- `SFX.volume` dans `config.ts` règle les bruitages (0 = aucun) ; `MUSIC.volume` la musique.
- Pour régénérer l'audio de démo : `python3 scripts/demo-audio.py` (nécessite numpy et scipy).

### Ajouter la musique
1. Mets le fichier dans `public/music/` (MP3, M4A ou WAV). Il remplace la musique de démo.
2. Dans `MUSIC`, renseigne `src: "music/mon-son.mp3"` et `startFrom` (début de l'extrait, en secondes). Tu peux aussi régler le volume et les fondus.
3. Lance `npm run beats` (il remplace la grille de la musique de démo) : il détecte le tempo et les beats de l'extrait et écrit `src/beats.generated.ts`. Avec `CUTS.snapToBeats: true`, chaque coupe se déplace sur le beat le plus proche.
4. `npm run render`.

### Couleurs et typo
`COLORS` (fond noir, gris sombres iOS…) et `FONT_FAMILY`. La police Inter est embarquée dans `public/fonts/`.

## Déroulé
1. **0–3 s** : l'app Calendrier en mode sombre défile de janvier au 31 décembre, qui se remplit d'un rond blanc ; la caméra plonge dedans.
2. **3–20,4 s** : le rond s'ouvre sur la première photo. Les photos s'enchaînent, d'abord en plans lents avec des transitions douces (zoom, ouverture au centre, glissé vers le haut, fondu flou), puis plus vite (glissés rapides, bandes), jusqu'à des coupes sèches sur le beat.
3. **20,4–23,2 s** : la caméra recule et révèle un mur 3D de toutes les photos, qui défile.
4. **23,2–24,8 s** : respiration sur une dernière photo, plan lent.
5. **24,8–30 s** : elle se referme en rond blanc, qui devient le 1er janvier 2027 dans le calendrier ; la caméra recule. Fondu au noir et retour au début (la vidéo boucle).

## Mise en page par format
`src/layout.ts` : réglages du calendrier et taille des tuiles du mur. Seul le calendrier contient du texte, et en vertical il reste hors des 250 px du haut et du bas.

## Structure

```
src/config.ts            ← tes données
src/layout.ts            ← mise en page vertical / horizontal
src/Recap.tsx            ← enchaînement des scènes + musique
src/scenes/              ← Calendar (ouverture et fin), Reel (photos + transitions), Grid (mur 3D), Final (dernière photo)
src/components/          ← Photo
scripts/make-placeholders.ts ← génère les visuels de remplacement
scripts/render.ts        ← rendu des MP4 et des stills
scripts/beats.ts         ← analyse des beats
scripts/check-photos.ts  ← contrôle taille/netteté
```

Le rendu utilise le Chromium installé dans `/opt/pw-browsers` s'il existe, sinon celui de Remotion. Tu peux en imposer un autre avec la variable `REMOTION_BROWSER`.
