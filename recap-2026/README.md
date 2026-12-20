# Récap 2026 (Remotion)

Vidéo « récap de mon année » de 30 s, 60 fps, H.264, en deux formats issus d'une seule composition (`Recap`, paramétrée par `format`) :

- `out/recap-2026-vertical.mp4` : 1080×1920 (Reels / TikTok / Stories)
- `out/recap-2026-horizontal.mp4` : 1920×1080 (YouTube / LinkedIn)

> Un mini-film : ouverture sur le calendrier iOS en mode sombre, puis un film en bandes cinéma (2.39:1 en horizontal, 4:5 en vertical), étalonnage doux, grain argentique et titres en Instrument Serif. Version actuelle : **sans photos ni musique**. Les photos sont remplacées par des fonds flous (effet bokeh) générés dans le code, et la vidéo est muette.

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
- `SHOTS` : un plan par mois, plein cadre, avec une lente poussée caméra. Le premier plan porte aussi le titre d'ouverture ;
- `SCENE_PHOTOS.montage` : le montage rapide (une coupe par beat) ;
- `SCENE_PHOTOS.midnight` : l'image de nuit derrière l'horloge de minuit et le carton de fin.

**Photos trop petites ou floues** : `npm run check-photos` signale toute photo dont le petit côté fait moins de 1080 px, ou dont la netteté est trop faible. Les photos signalées ne sont pas utilisées en grand (la grande photo garde alors le visuel de remplacement). Le rendu rappelle la liste au démarrage.

### Changer les textes
- `FILM` : le générique. `presents` (« TON NOM PRÉSENTE »), `title` (« 2026 »), `tagline` (« UNE ANNÉE EN FRANCE »), les dates et heures de minuit (`before` / `after`), `endTitle` (« 2027 »), `endLine` (« À SUIVRE ») et `credit` (ta signature en bas du carton de fin).
- `SHOTS` : pour chaque plan, la photo, la légende en italique (`caption`, ex. « Janvier » ou « Mariage de Léa ») et le lieu (`place`). Le numéro 01, 02… est automatique.
- `CALENDAR` : année et noms des mois du calendrier d'ouverture.

### Changer le rendu image
`GRADE` : `contrast`, `saturation`, `brightness` (étalonnage appliqué à toutes les photos), `grain` (0 = aucun), `vignette` (0 = aucune) et `letterbox` (bandes noires haut et bas).

### Changer les timings
`TIMELINE` donne l'instant de début de chaque partie, en secondes (`open`, `shots`, `montage`, `midnight`, `newYear`, `endCard`, `outro`, `end`). Les animations internes sont relatives à ces repères.

Les coupes sont dans `CUTS` :
- par défaut, elles sont régulières : les plans se partagent `shots` → `montage`, les photos du montage se partagent `montage` → `midnight` ;
- `shotCuts` et `montageCuts` permettent de forcer tes propres instants (une valeur par photo).

### Ajouter la musique
1. Mets le fichier dans `public/music/` (MP3, M4A ou WAV).
2. Dans `MUSIC`, renseigne `src: "music/mon-son.mp3"` et `startFrom` (début de l'extrait, en secondes). Tu peux aussi régler le volume et les fondus.
3. Lance `npm run beats` : il détecte le tempo et les beats de l'extrait et écrit `src/beats.generated.ts`. Avec `CUTS.snapToBeats: true`, chaque coupe se déplace sur le beat le plus proche.
4. `npm run render`.

### Couleurs et typo
`COLORS` (fond noir, gris sombres iOS…) et `FONT_FAMILY`. `SERIF` pour les titres. Inter et Instrument Serif sont embarquées dans `public/fonts/`.

## Déroulé
1. **0–3 s** : l'app Calendrier en mode sombre défile de janvier au 31 décembre, qui se remplit d'un rond blanc ; la caméra plonge dedans.
2. **3–6 s** : le rond s'ouvre comme un iris sur le premier plan. Les bandes cinéma entrent, générique « TON NOM PRÉSENTE / 2026 / UNE ANNÉE EN FRANCE », puis « Janvier ».
3. **6–15,8 s** : un plan par mois, fondus courts, légende en italique et « 02 — FRANCE ».
4. **15,8–19 s** : montage rapide, coupes sèches sur le beat, puis noir.
5. **19–24,8 s** : sur une image de nuit, « 31 DÉCEMBRE 2026, 23:59 ». L'heure roule jusqu'à 00:00.
6. **24,8–30 s** : carton de fin « 2027 — À SUIVRE », fondu au noir, retour au calendrier (la vidéo boucle).

## Mise en page par format
`src/layout.ts` : bandes cinéma (`bars`), position des légendes (`caption`) et tailles du générique (`card`).
- **vertical** : image 4:5 entre deux bandes de 285 px, donc aucun texte dans les 250 px du haut et du bas ; légende en bas à gauche dans l'image.
- **horizontal** : format scope 2.39:1, légende centrée dans la bande du bas, comme un sous-titre.

## Structure

```
src/config.ts            ← tes données
src/layout.ts            ← mise en page vertical / horizontal
src/Recap.tsx            ← enchaînement des scènes + musique
src/scenes/              ← Calendar (ouverture), Film (générique, plans, montage), Midnight (minuit + fin)
src/components/          ← Photo, Texture (étalonnage, grain, vignette), Bars (bandes cinéma)
scripts/render.ts        ← rendu des MP4 et des stills
scripts/beats.ts         ← analyse des beats
scripts/check-photos.ts  ← contrôle taille/netteté
```

Le rendu utilise le Chromium installé dans `/opt/pw-browsers` s'il existe, sinon celui de Remotion. Tu peux en imposer un autre avec la variable `REMOTION_BROWSER`.
