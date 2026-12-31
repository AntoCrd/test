# Récap 2026 (Remotion)

Un petit film de 60 s sur une année, à 60 fps en H.264, en deux formats issus d'une seule composition (`Recap`, paramétrée par `format`) :

- `out/recap-2026-vertical.mp4` : 1080×1920 (Reels, TikTok, Stories)
- `out/recap-2026-horizontal.mp4` : 1920×1080 (YouTube, LinkedIn)

Le fil rouge est le calendrier iOS, seul texte de la vidéo :

1. il défile de janvier au 31 décembre, et le 31 s'ouvre sur un prologue ;
2. l'année se rembobine, puis se revit dans l'ordre, par chapitres. Entre deux chapitres, la photo se range dans son jour, le calendrier défile, on plonge dans un autre jour ;
3. on revient au lieu du prologue, et la dernière image se referme sur le 31 décembre ;
4. l'année 2026, remplie de photos, devient 2027, vide.

## Installation

```bash
cd recap-2026
npm install
```

## Commandes

| Commande | Effet |
|---|---|
| `npm run studio` | Aperçu interactif dans le navigateur (choisir `format` dans les props) |
| `npm run check-photos` | Vérifie que chaque image existe et qu'elle est assez grande |
| `npm run stills` | Une image toutes les 2 s, dans les deux formats, dans `out/stills/` |
| `npm run stills -- vertical --at=3.5,16.8` | Un format, à des instants précis |
| `npm run render` | Rend les deux MP4 dans `out/` |
| `npm run render -- vertical` | Rend un seul format |
| `npm run render -- --no-music` | Sans musique (`out/*-sans-musique.mp4`), pour ajouter un son dans l'appli |

Après une modification : `npm run check-photos`, `npm run stills`, regarder les images, puis `npm run render`.

## Les images ne sont pas dans le dépôt

Le dépôt est public : `public/media/` (photos, vidéos, vignettes, sons réels) et les rendus `out/*.mp4` sont ignorés par git. Garde une copie de `public/media/` chez toi, sans elle la vidéo ne peut pas être rendue.

```
public/media/photos/<id>.jpg     photos (3000 px maximum)
public/media/depth/<id>.png      profondeur des photos (blanc = proche), pour la caméra 3D
public/media/videos/<id>.mp4     extraits courts, H.264, sans son
public/media/thumbs/MM-JJ.jpg    vignettes du calendrier (240×320), une par jour
public/media/amb/<id>.wav        vrais sons de certaines vidéos
```

`src/media.generated.ts` liste ces fichiers : `MEDIA` donne le chemin et la taille de chaque image, `DAYS_WITH_PHOTO` les jours qui ont une vignette.

## Tout se règle dans `src/config.ts`

### L'histoire : `STORY`
Une liste de plans, dans l'ordre. Un plan :

```ts
{ id: "a004", beats: 3, c: [0.5, 0.5], ch: [0.5, 0.6], move: "in" }
```

- `id` : l'image, telle que dans `MEDIA` ;
- `beats` : la durée. 1 beat = 0,5 s ;
- `c` : le point à garder au centre en vertical (0 à 1, de gauche à droite et de haut en bas) ; `ch` : pareil en horizontal ;
- `to` : la caméra glisse de `c` à `to`, pour une photo large en vertical ;
- `move` : `in` (la caméra avance), `out` (recule), `left` / `right` (glisse), `punch` (se pose sur le beat), `rush` (fonce), `still` (fixe) ;
- `depth` : force du relief (1 = normal, 0 = photo à plat). À baisser si une photo se déforme ;
- `aim` : point visé par la caméra, si ce n'est pas le centre du cadre ;
- `screen` : la photo montre un écran, le plan suivant y est projeté et la caméra entre dedans ;
- `speed` : vitesse d'une vidéo.

Un passage par le calendrier : `{ from: "05-14", to: "05-23", beats: 3 }` (mois-jour).

**Changer une photo** : remplace le fichier dans `public/media/photos/` en gardant son nom. Si ses dimensions changent, mets-les à jour dans `src/media.generated.ts`, puis ajuste `c` et `ch`. Pense aussi à la vignette du jour.

**Ajouter une photo** : dépose le fichier, ajoute une ligne dans `MEDIA`, puis un plan dans `STORY`.

**Ajouter une vidéo** : convertis d'abord un extrait un peu plus long que le plan, par exemple
`ffmpeg -ss 5 -t 3 -i IMG_1234.MOV -an -vf "scale=1080:-2,fps=60" -c:v libx264 -crf 18 -pix_fmt yuv420p public/media/videos/x.mp4`

**Après un changement de photo**, recalcule sa profondeur : voir `scripts/depth.py`.

### Les bandes cinéma : `LETTERBOX`
Hauteur des bandes noires, par format (0 = plein écran). Elles s'ouvrent au début du plan `openAt` et reviennent au plan `closeAt`.

### Les timings : `TIMELINE`
Le début (`open`) est à 3 s. La fin se calcule toute seule à partir de la durée de `STORY`. La musique, elle, est composée pour ce découpage précis : si tu changes la durée totale d'un chapitre, garde le même nombre de beats, ou adapte `music_film` dans `scripts/demo-audio.py`.

### Les textes : `CALENDAR`
Année, noms des mois, jours de la semaine. La fin affiche l'année suivante.

### Le son
- `MUSIC` : fichier dans `public/music/`, volume, fondu de fin. `film.mp3` est une musique originale à 120 BPM, synthétisée par `scripts/demo-audio.py` (aucun sample, aucun droit). Pour la régénérer : `python3 scripts/demo-audio.py film` (numpy, scipy et ffmpeg nécessaires).
- `AMBIENCE` : les vrais sons, calés sur leur plan. `volume: 0` pour en couper un.
- `SFX.volume` : les bruitages (0 = aucun). Ils sont placés dans `src/components/Sound.tsx` et suivent les timings.

### Les couleurs
`COLORS`. Les photos ne sont pas étalonnées, elles gardent leurs couleurs.

## Zones sûres
En vertical, aucun texte important dans les 250 px du haut et du bas. Les tailles et positions sont dans `src/layout.ts`.
