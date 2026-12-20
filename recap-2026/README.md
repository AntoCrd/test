# Récap 2026 (Remotion)

Vidéo « récap de mon année » de 43 s (calée sur le morceau rap), 60 fps, H.264, en deux formats issus d'une seule composition (`Recap`, paramétrée par `format`) :

- `out/recap-2026-vertical.mp4` : 1080×1920 (Reels / TikTok / Stories)
- `out/recap-2026-horizontal.mp4` : 1920×1080 (YouTube / LinkedIn)

> Un « inside ma vie » en film, quasiment sans texte : le calendrier iOS défile jusqu'au 31 décembre, le 31 s'ouvre sur les photos, qui s'enchaînent avec des transitions variées en accélérant, un mur 3D de toutes les photos, puis une dernière photo qui se referme sur le 31 décembre ; le calendrier passe au 1er janvier 2027 et dézoome sur la vue Année « 2027 ». Version actuelle : **sans photos**, remplacées par des fonds flous (effet bokeh) pré-générés dans `public/placeholders/`. Le son : **ta voix rappée posée sur un beat trap** composé pour ce montage, plus quelques bruitages (voir plus bas).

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
`TIMELINE` donne l'instant de début de chaque partie, en secondes (`open`, `wall`, `final`, `close`, `newYear`, `yearView`, `end`). Ils sont calés sur le morceau rap (1 mesure = 3,2 s = 1 ligne de texte) et doivent rester identiques aux repères en haut de `scripts/rap-mix.py`.

Les coupes : par défaut, les photos se partagent `open` → `wall` en accélérant. `CUTS.sequenceCuts` permet de forcer tes propres instants (un par photo de `SEQUENCE`).

### Musique : la voix rappée + le beat
- `public/music/voix.mp3` : la voix rappée (générée avec ElevenLabs), sans instru.
- `scripts/rap-mix.py` découpe la voix en phrases (liste `LINES` : début/fin de chaque phrase dans le fichier), pose chaque ligne sur le premier temps d'une mesure d'un beat trap synthétisé à 75 BPM (la mineur, 808, charlestons, piano, cloches), accélère très légèrement les lignes trop longues, baisse un peu le beat quand la voix parle, et écrit `public/music/recap-rap.mp3` (-14 LUFS) et la grille de beats `src/beats.generated.ts`.
- Structure : intro « Douze mois… » sur le calendrier, couplet (8 lignes) sur les photos, refrain = drop + mur de photos, outro (« Dernière image… minuit », « Deux-mille-vingt-sept… ») sur la dernière photo et le passage à 2027.
- Pour changer de voix : remplace `public/music/voix.mp3`, ajuste `LINES` (et les repères) dans le script, puis `python3 scripts/rap-mix.py` et `npm run render`. Ne lance pas `npm run beats` : le script écrit déjà la grille exacte.

### Ancienne musique de démo et bruitages
- `public/music/demo.mp3` (plus utilisée, calée sur l'ancien montage de 30 s) : instru rap/trap originale de 30 s à 120 BPM (la mineur, 808, charlestons en rafales, piano et cloche, sans paroles), synthétisée par `scripts/demo-audio.py` (aucun sample, aucun droit). Elle suit le montage : intro piano pendant le calendrier, le beat tombe quand le 31 s'ouvre, montée jusqu'au mur de photos (le « drop » à 19 s), respiration sur la dernière photo, 808 et crash sur le « 2027 ». Une version pop/dance existe aussi : `python3 scripts/demo-audio.py pop`.
- `public/sfx/` : bruitages courts (tics du calendrier, ouverture, montée vers le mur, fermeture, passage au 1er janvier, vue Année). `src/components/SoundEffects.tsx` les place automatiquement : si tu changes les timings, ils suivent. Les whooshes entre chaque photo sont désactivés par défaut (`SFX.transitions: false`).
- `SFX.volume` dans `config.ts` règle les bruitages (0 = aucun) ; `MUSIC.volume` la musique.
- Pour régénérer l'audio de démo : `python3 scripts/demo-audio.py` (instru rap) ou `python3 scripts/demo-audio.py pop` (nécessite numpy et scipy).

### Ajouter la musique
1. Mets le fichier dans `public/music/` (MP3, M4A ou WAV). Il remplace la musique de démo.
2. Dans `MUSIC`, renseigne `src: "music/mon-son.mp3"` et `startFrom` (début de l'extrait, en secondes). Tu peux aussi régler le volume et les fondus.
3. Lance `npm run beats` (il remplace la grille de la musique de démo) : il détecte le tempo et les beats de l'extrait et écrit `src/beats.generated.ts`. Avec `CUTS.snapToBeats: true`, chaque coupe se déplace sur le beat le plus proche.
4. `npm run render`.

### Couleurs et typo
`COLORS` (fond noir, gris sombres iOS…) et `FONT_FAMILY`. La police Inter est embarquée dans `public/fonts/`.

## Déroulé
1. **0–3,2 s** : « Douze mois… on rembobine ». L'app Calendrier en mode sombre défile de janvier au 31 décembre, qui se remplit d'un rond blanc ; la caméra plonge dedans.
2. **3,2–28,8 s** : le beat tombe avec le couplet. Le rond s'ouvre sur la première photo. Les photos s'enchaînent, d'abord en plans lents avec des transitions douces (zoom, ouverture au centre, glissé vers le haut, fondu flou), puis plus vite (glissés rapides, bandes), jusqu'à des coupes sèches sur le beat.
3. **28,8–35,2 s** : le refrain, le drop : la caméra recule et révèle un mur 3D de toutes les photos, qui défile.
4. **35,2–36,3 s** : « Dernière image… » : une dernière photo, plan lent.
5. **36,3–40 s** : « …minuit » : elle se referme en rond blanc sur le 31 décembre 2026. Sur « Deux-mille-vingt-sept », le calendrier défile jusqu'à « Janvier 2027 », l'année roule de 2026 à 2027 en haut et le rond glisse du 31 au 1er.
6. **40–43,2 s** : 808 et crash, dézoom sur la vue Année avec le grand « 2027 », puis fondu au noir et retour au début (la vidéo boucle).

## Mise en page par format
`src/layout.ts` : réglages du calendrier et taille des tuiles du mur. Seul le calendrier contient du texte, et en vertical il reste hors des 250 px du haut et du bas.

## Structure

```
src/config.ts            ← tes données
src/layout.ts            ← mise en page vertical / horizontal
src/Recap.tsx            ← enchaînement des scènes + musique
src/scenes/              ← Calendar (ouverture), EndCalendar (passage à 2027 + vue Année), Reel (photos + transitions), Grid (mur 3D), Final (dernière photo)
src/components/          ← Photo
scripts/make-placeholders.ts ← génère les visuels de remplacement
scripts/render.ts        ← rendu des MP4 et des stills
scripts/beats.ts         ← analyse des beats
scripts/check-photos.ts  ← contrôle taille/netteté
```

Le rendu utilise le Chromium installé dans `/opt/pw-browsers` s'il existe, sinon celui de Remotion. Tu peux en imposer un autre avec la variable `REMOTION_BROWSER`.
