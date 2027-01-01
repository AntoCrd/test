# Récap 2026 (Remotion)

Un petit film de 47 à 52 s sur une année (selon le tempo), à 60 fps en H.264, pensé pour le vertical. La composition (`Recap`) est paramétrée par `format` et sait aussi sortir un horizontal :

- `out/recap-2026-vertical.mp4` : 1080×1920 (Reels, TikTok, Stories)
- `out/recap-2026-horizontal.mp4` : 1920×1080 (YouTube, LinkedIn)

Le fil rouge est le calendrier iOS, seul texte de la vidéo :

1. il défile de janvier au 31 décembre, et le 31 s'ouvre sur l'année ;
2. les photos et vidéos s'enchaînent dans l'ordre des dates, en coupes franches sur la musique, sans zoom ni effet. Entre deux grands moments, la photo se range dans son jour, le calendrier défile jusqu'à une autre semaine ou un autre mois, et on plonge dans la photo suivante ;
3. la dernière image se referme sur le 31 décembre ;
4. l'année 2026, remplie de photos, devient 2027, vide ;
5. au choix (`ENDING`) : les jours de 2027 s'allument un par un, sur le rythme, jusqu'à remplir l'année (`days`), ou le 1er janvier s'ouvre sur un écran verrouillé noir, à 00:00 (`lock`). Puis noir, et la musique se coupe.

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
| `npm run render -- vertical` | Rend le vertical dans `out/` |
| `npm run render` | Rend les deux formats, l'un après l'autre |
| `npm run render -- vertical --audio` | Refait seulement le son d'une vidéo déjà rendue (rapide, images inchangées) |
| `npm run render -- --no-music` | Sans musique (`out/*-sans-musique.mp4`), pour ajouter un son dans l'appli |
| `REMOTION_BPM=140 npm run render -- vertical --no-music --name=x` | Idem, avec tout le montage réglé sur le tempo du titre qui sera ajouté dans l'appli (ici 140 BPM) |

Après une modification : `npm run check-photos`, `npm run stills`, regarder les images, puis `npm run render -- vertical`.

## Les images ne sont pas dans le dépôt

Le dépôt est public : `public/media/` (photos, vidéos, vignettes, sons réels) et les rendus `out/*.mp4` sont ignorés par git. Garde une copie de `public/media/` chez toi, sans elle la vidéo ne peut pas être rendue.

```
public/media/photos/<id>.jpg     photos (3000 px maximum)
public/media/videos/<id>.mp4     extraits courts, H.264, sans son
public/media/thumbs/MM-JJ.jpg    vignettes du calendrier (240×320), une par jour
public/media/amb/<id>.wav        vrais sons de certaines vidéos
```

`src/media.generated.ts` liste ces fichiers : `MEDIA` donne le chemin et la taille de chaque image, `DAYS_WITH_PHOTO` les jours qui ont une vignette.

## Tout se règle dans `src/config.ts`

### L'histoire : `STORY`
Une liste de plans, dans l'ordre. Un plan :

```ts
{ id: "a004", beats: 2, c: [0.5, 0.5], ch: [0.5, 0.6] }
```

- `id` : l'image, telle que dans `MEDIA` ;
- `beats` : la durée. 1 beat = 0,48 s (125 BPM) ;
- `c` : le point à garder au centre en vertical (0 à 1, de gauche à droite et de haut en bas) ; `ch` : pareil en horizontal (sinon `c`). À régler avant de rendre l'horizontal ;
- `speed` : vitesse d'une vidéo.

Un passage par le calendrier entre deux plans : `{ from: "05-14", to: "05-23", beats: 3 }` (mois-jour).

**Changer une photo** : remplace le fichier dans `public/media/photos/` en gardant son nom. Si ses dimensions changent, mets-les à jour dans `src/media.generated.ts`, puis ajuste `c` et `ch`. Pense aussi à la vignette du jour.

**Ajouter une photo** : dépose le fichier, ajoute une ligne dans `MEDIA`, puis un plan dans `STORY`.

**Ajouter une vidéo** : convertis d'abord un extrait un peu plus long que le plan, par exemple
`ffmpeg -ss 5 -t 3 -i IMG_1234.MOV -an -vf "scale=1080:-2,fps=60" -c:v libx264 -crf 18 -pix_fmt yuv420p public/media/videos/x.mp4`

### Les timings : `TIMELINE`
Le début (`open`) est à 3 s. La fin se calcule toute seule à partir de la durée de `STORY`. La musique, elle, est composée pour ce découpage précis : si tu changes la durée totale d'une partie de `STORY`, garde le même nombre de beats, ou adapte `music_peps` (ou `music_film`) dans `scripts/demo-audio.py`.

### Les textes : `CALENDAR`
Année, noms des mois, jours de la semaine. La fin affiche l'année suivante. `ENDING` choisit ce qui se passe ensuite (ou `REMOTION_END=days|lock` au rendu) ; les textes de l'écran verrouillé sont dans `LOCK`, les moments dans `TIMELINE` (`wake`, `notif`, `off`).

### Le son
- `MUSIC` : fichier dans `public/music/`, volume, coupure de fin (`fadeOut`, à partir de `TIMELINE.off`). Trois vraies musiques de fête libres (licence Mixkit : vidéos sur les réseaux autorisées, sans crédit) sont récupérées et calées sur le montage par `python3 scripts/mixkit.py` ; elles ne sont pas dans le dépôt. Deux instrus trap (`speed`, `trizzy`) sont à 140 BPM : rendre avec `REMOTION_BPM=140` et `--music=music/mixkit-speed.mp3`. Deux musiques originales sont aussi fournies, synthétisées par `scripts/demo-audio.py` (aucun sample, aucun droit) : `peps.mp3`, dansante (`BPM = 132` dans `config.ts`), et `film.mp3`, plus cinématique (`BPM = 120`). Pour les régénérer : `python3 scripts/demo-audio.py peps` ou `film` (numpy, scipy et ffmpeg nécessaires).
- `AMBIENCE` : les vrais sons, calés sur leur plan. `volume: 0` pour en couper un.
- `SFX.volume` : les bruitages (0 = aucun). Ils sont placés dans `src/components/Sound.tsx` et suivent les timings.

### Les couleurs
`COLORS`. Les photos ne sont pas étalonnées, elles gardent leurs couleurs.

## Zones sûres
En vertical, aucun texte important dans les 250 px du haut et du bas. Les tailles et positions sont dans `src/layout.ts`.
