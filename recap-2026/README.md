# Récap 2026 (Remotion)

Vidéo « récap de mon année » de 30 s, 60 fps, H.264, en deux formats issus d'une seule composition (`Recap`, paramétrée par `format`) :

- `out/recap-2026-vertical.mp4` : 1080×1920 (Reels / TikTok / Stories)
- `out/recap-2026-horizontal.mp4` : 1920×1080 (YouTube / LinkedIn)

> Un « inside ma vie » en film, quasiment sans texte : le calendrier iOS défile jusqu'au 31 décembre, le 31 s'ouvre sur les photos, qui s'enchaînent avec des transitions variées en accélérant, un drop où tes meilleures photos passent en plein écran sur le beat, puis une dernière photo qui se referme sur le 31 décembre ; le calendrier passe au 1er janvier 2027 et dézoome sur la vue Année « 2027 ». Version actuelle : **sans photos**, remplacées par des fonds flous (effet bokeh) pré-générés dans `public/placeholders/`. Le son est une **musique de démo et des bruitages** composés pour ce montage (voir plus bas).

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
| `npm run render -- --no-music` | Versions sans musique (`out/*-sans-musique.mp4`), bruitages gardés : pour ajouter un son depuis la bibliothèque Instagram/TikTok |

Ordre conseillé après une modification : `npm run check-photos && npm run beats && npm run stills`, vérifier les images, puis `npm run render`.

## Tout se règle dans `src/config.ts`

### Look « film »
- **Étalonnage** : `bash scripts/grade-media.sh` applique le même étalonnage ciné (noirs un peu relevés, ombres bleu-vert, hautes lumières chaudes) aux originaux de `public/media-src/photos` et `public/media-src/videos`, et écrit les versions utilisées dans `public/photos` et `public/videos`. Relance-le après avoir ajouté une image.
- **`FILM`** dans `config.ts` : grain (`grain`, 0 = aucun), vignettage, bandes cinéma 2.39:1 en horizontal (`bars`), vitesse des vidéos (`videoSpeed`, 0.6 = ralenti).
- Transitions : zoom traversant, surexposition chaude (`flash`), fondu flou, whip ; coupes sèches avec secousse de caméra à la fin ; au drop, flash chaud, secousse et éclat de lumière à chaque coupe.

### Vidéos
Une entrée de `PHOTOS` peut être une vidéo : `src: "videos/x.mp4"`. Mets dans `public/media-src/videos/` un extrait court (3 s, H.264), il est joué sans son, depuis son début, à chaque fois que le plan apparaît. Les vidéos iPhone (HEVC) doivent être converties, par exemple : `ffmpeg -ss 5 -t 3.2 -i IMG_1234.MOV -an -vf "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=30" -c:v libx264 -crf 18 -pix_fmt yuv420p public/media-src/videos/x.mp4` puis `bash scripts/grade-media.sh` (`-ss` = où commence l'extrait).

Le dépôt est public : `public/media-src/`, `public/photos/`, `public/videos/` et les rendus `out/*.mp4` sont ignorés par git pour ne pas publier tes images.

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
- le drop (19–23 s) passe les photos de `DROP_PHOTOS`, une par beat (la première tient un peu plus longtemps, sur l'impact).

**Photos trop petites ou floues** : `npm run check-photos` signale toute photo dont le petit côté fait moins de 1080 px, ou dont la netteté est trop faible. Les photos signalées ne sont pas utilisées en grand (la grande photo garde alors le visuel de remplacement). Le rendu rappelle la liste au démarrage.

### Changer les transitions
`TRANSITIONS` : la liste des transitions utilisées à tour de rôle selon la durée du plan (`slow`, `medium`, `fast`). Au choix : `zoom`, `mask`, `slide`, `blur`, `whip`, `whipV`, `strips`, `cut`. `firstShot` et `lastShot` règlent l'accélération (durée relative du premier et du dernier plan).

Le seul texte de la vidéo est celui du calendrier : `CALENDAR` (année et noms des mois). La fin affiche automatiquement l'année suivante.

### Changer les timings
`TIMELINE` donne l'instant de début de chaque partie, en secondes (`open`, `wall`, `final`, `close`, `newYear`, `yearView`, `end`). Avec la musique de démo, `open`, `wall`, `final` et `close` tombent sur des débuts de mesure.

Les coupes : par défaut, les photos se partagent `open` → `wall` en accélérant. `CUTS.sequenceCuts` permet de forcer tes propres instants (un par photo de `SEQUENCE`).

### Musique de démo et bruitages
- `public/music/demo.mp3` : musique originale de 30 s à 120 BPM, synthétisée par `scripts/demo-audio.py` (aucun sample, aucun droit). Par défaut, ambiance cinématique moderne, sans orchestre ni chœurs : drone grave et tic-tac d'horloge qui accélère avec le défilement du calendrier, impact grave quand le 31 s'ouvre, pulsation de synthé en doubles croches qui s'ouvre peu à peu, batterie hybride dense dès 3 s (grosse caisse syncopée, claps larges, charlestons en doubles croches, roulements de toms), montée en triples croches, drop en quatre temps avec nappes larges (19 s), respiration où le groove continue sur la dernière photo, retour du tic-tac avant minuit, impact sur le « 2027 ».
- Autres ambiances : `python3 scripts/demo-audio.py rapinsta` (rap mélodique), `garage` (UK garage / house), `dreamy` (chill), `jeune` (jersey club), `rap` (trap sombre), `pop` (dance).
- `public/sfx/` : bruitages courts (tics du calendrier, ouverture, montée vers le drop, fermeture, passage au 1er janvier, vue Année). `src/components/SoundEffects.tsx` les place automatiquement : si tu changes les timings, ils suivent. Les whooshes entre chaque photo sont désactivés par défaut (`SFX.transitions: false`).
- `SFX.volume` dans `config.ts` règle les bruitages (0 = aucun) ; `MUSIC.volume` la musique.
- Pour régénérer l'audio de démo : `python3 scripts/demo-audio.py` (cinématique), ou avec `rapinsta`, `garage`, `dreamy`, `jeune`, `rap`, `pop` (nécessite numpy et scipy).

### Ajouter la musique
1. Mets le fichier dans `public/music/` (MP3, M4A ou WAV). Il remplace la musique de démo.
2. Dans `MUSIC`, renseigne `src: "music/mon-son.mp3"` et `startFrom` (début de l'extrait, en secondes). Tu peux aussi régler le volume et les fondus.
3. Lance `npm run beats` (il remplace la grille de la musique de démo) : il détecte le tempo et les beats de l'extrait et écrit `src/beats.generated.ts`. Avec `CUTS.snapToBeats: true`, chaque coupe se déplace sur le beat le plus proche.
4. `npm run render`.

### Couleurs et typo
`COLORS` (fond noir, gris sombres iOS…) et `FONT_FAMILY`. La police Inter est embarquée dans `public/fonts/`.

## Déroulé
1. **0–3 s** : l'app Calendrier en mode sombre défile de janvier au 31 décembre, qui se remplit d'un rond blanc ; la caméra plonge dedans.
2. **3–19 s** : le rond s'ouvre sur la première photo. Les photos s'enchaînent, d'abord en plans lents avec des transitions douces (zoom, ouverture au centre, glissé vers le haut, fondu flou), puis plus vite (glissés rapides, bandes), jusqu'à des coupes sèches sur le beat.
3. **19–23 s** : le drop : flash blanc sur l'impact, puis les meilleures photos (`DROP_PHOTOS`) en plein écran, une par beat, chacune avec un petit zoom qui claque.
4. **23–25 s** : respiration sur une dernière photo, plan lent.
5. **25–27,4 s** : elle se referme en rond blanc sur le 31 décembre 2026. La caméra recule, le calendrier défile jusqu'à « Janvier 2027 », l'année roule de 2026 à 2027 en haut et le rond glisse du 31 au 1er.
6. **27,4–30 s** : dézoom sur la vue Année avec le grand « 2027 », puis fondu au noir et retour au début (la vidéo boucle).

## Mise en page par format
`src/layout.ts` : réglages du calendrier (les tuiles `grid` ne servent plus). Seul le calendrier contient du texte, et en vertical il reste hors des 250 px du haut et du bas.

## Structure

```
src/config.ts            ← tes données
src/layout.ts            ← mise en page vertical / horizontal
src/Recap.tsx            ← enchaînement des scènes + musique
src/scenes/              ← Calendar (ouverture), EndCalendar (passage à 2027 + vue Année), Reel (photos + transitions), Drop (meilleures photos sur le drop), Final (dernière photo)
src/components/          ← Photo
scripts/make-placeholders.ts ← génère les visuels de remplacement
scripts/render.ts        ← rendu des MP4 et des stills
scripts/beats.ts         ← analyse des beats
scripts/check-photos.ts  ← contrôle taille/netteté
```

Le rendu utilise le Chromium installé dans `/opt/pw-browsers` s'il existe, sinon celui de Remotion. Tu peux en imposer un autre avec la variable `REMOTION_BROWSER`.
