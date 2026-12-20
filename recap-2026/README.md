# Récap 2026 (Remotion)

Vidéo « récap de mon année » de 30 s, 60 fps, H.264, en deux formats issus d'une seule composition (`Recap`, paramétrée par `format`) :

- `out/recap-2026-vertical.mp4` : 1080×1920 (Reels / TikTok / Stories)
- `out/recap-2026-horizontal.mp4` : 1920×1080 (YouTube / LinkedIn)

> Direction : sombre, moderne et rythmée. Le calendrier iOS d'ouverture, puis un gros « 2026 » rempli de photos, des cartes qui s'empilent en 3D, un montage façon bande-annonce, un mur de photos incliné avec les chiffres de l'année, et le 6 qui roule en 7. Typo unique : Inter (très gras pour les titres). Version actuelle : **sans photos ni musique**. Les photos sont remplacées par des fonds flous (effet bokeh), pré-générés dans `public/placeholders/`, et la vidéo est muette.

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
- dans les gros chiffres « 2026 » du début et de la fin (elles y défilent) ;
- `CARDS` : une carte par mois, qui arrive et s'empile sur les autres ;
- `MONTAGE.photos` : le montage façon bande-annonce (une coupe par beat) ;
- le mur de photos en 3D les reprend toutes.

**Photos trop petites ou floues** : `npm run check-photos` signale toute photo dont le petit côté fait moins de 1080 px, ou dont la netteté est trop faible. Les photos signalées ne sont pas utilisées en grand (la grande photo garde alors le visuel de remplacement). Le rendu rappelle la liste au démarrage.

### Changer les textes
- `TEXTS` : `kicker` (« UN FILM DE TON NOM », au-dessus du « 2026 » d'ouverture), `title` (« 2026 »), `next` (« 2027 », l'année vers laquelle les chiffres roulent), `endKicker` (« LA SUITE EN ») et `handle` (ta signature à la fin, ex. ton @).
- `CARDS` : pour chaque carte, la photo, le gros mot derrière (`label`, ex. « Janvier » ou « Marseille ») et le lieu en petit (`place`), affiché « CHAPITRE 05 · FRANCE ».
- `MONTAGE.titles` : les cartons noirs de la bande-annonce (« Une année », « Douze chapitres », « Un seul film »). `at` = position du carton dans la suite de photos (0 = avant la 1re). `titleWeight` règle leur durée par rapport à une photo.
- `STATS` : les chiffres sur le mur de photos (365 jours, 8 760 heures, 525 600 minutes). Tu peux mettre les tiens : concerts, km, villes…
- `CALENDAR` : année et noms des mois du calendrier d'ouverture.

### Changer les timings
`TIMELINE` donne l'instant de début de chaque partie, en secondes (`open`, `cards`, `montage`, `grid`, `finale`, `roll`, `outro`, `end`). Les animations internes sont relatives à ces repères.

Les coupes sont dans `CUTS` :
- par défaut, elles sont régulières : les cartes se partagent `cards` → `montage`, les photos et cartons du montage se partagent `montage` → `grid` (les cartons durent plus longtemps) ;
- `cardCuts` et `montageCuts` permettent de forcer tes propres instants (une valeur par carte, ou par photo ou carton du montage).

### Ajouter la musique
1. Mets le fichier dans `public/music/` (MP3, M4A ou WAV).
2. Dans `MUSIC`, renseigne `src: "music/mon-son.mp3"` et `startFrom` (début de l'extrait, en secondes). Tu peux aussi régler le volume et les fondus.
3. Lance `npm run beats` : il détecte le tempo et les beats de l'extrait et écrit `src/beats.generated.ts`. Avec `CUTS.snapToBeats: true`, chaque coupe se déplace sur le beat le plus proche.
4. `npm run render`.

### Couleurs et typo
`COLORS` (fond noir, gris sombres iOS…) et `FONT_FAMILY`. La police Inter est embarquée dans `public/fonts/`.

## Déroulé
1. **0–3 s** : l'app Calendrier en mode sombre défile de janvier au 31 décembre, qui se remplit d'un rond blanc ; la caméra plonge dedans.
2. **3–5,6 s** : le rond se rétracte, « UN FILM DE TON NOM », « 2026 » monte en très gros, rempli de photos qui défilent. Puis la caméra plonge dans les chiffres jusqu'à la première photo.
3. **5,6–13 s** : les 12 mois en cartes. Chaque carte arrive d'un coup sec et pousse les autres vers le fond. Le nom du mois est écrit en énorme derrière, avec « CHAPITRE 05 · FRANCE » dessous.
4. **13–18,2 s** : montage façon bande-annonce : coupes en « whip » sur le beat, entrecoupées de cartons noirs (« UNE ANNÉE », « DOUZE CHAPITRES », « UN SEUL FILM »).
5. **18,2–22 s** : dézoom sur un mur de toutes les photos, incliné en 3D. Les chiffres de l'année défilent par-dessus.
6. **22–28 s** : « 2026 » revient, rempli de photos ; le 6 roule en 7, « LA SUITE EN 2027 » et ta signature.
7. **28–30 s** : les chiffres sortent, retour au calendrier (la vidéo boucle).

## Mise en page par format
`src/layout.ts` : taille et position des gros chiffres (`type`), des cartes et du mot derrière (`card`), des cartons du montage, du mur (`grid`), des chiffres (`stat`) et de la signature.
- **vertical** : aucun texte dans les 250 px du haut et du bas. Les cartons du montage passent à la ligne mot par mot.
- **horizontal** : tout est centré, les cartons du montage tiennent sur une ligne.

## Structure

```
src/config.ts            ← tes données
src/layout.ts            ← mise en page vertical / horizontal
src/Recap.tsx            ← enchaînement des scènes + musique
src/scenes/              ← Calendar, Intro (gros 2026), Cards, Montage, Grid (mur + chiffres), Finale (2026 → 2027)
src/components/          ← Photo, TypeLine (chiffres remplis de photos)
scripts/make-placeholders.ts ← génère les visuels de remplacement
scripts/render.ts        ← rendu des MP4 et des stills
scripts/beats.ts         ← analyse des beats
scripts/check-photos.ts  ← contrôle taille/netteté
```

Le rendu utilise le Chromium installé dans `/opt/pw-browsers` s'il existe, sinon celui de Remotion. Tu peux en imposer un autre avec la variable `REMOTION_BROWSER`.
