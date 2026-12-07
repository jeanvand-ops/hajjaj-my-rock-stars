# Hassan Hajjaj · My Rock Stars : Face A / Face B

Storyscrolling autour de l'exposition *Hassan Hajjaj, My Rock Stars* (Musée de la musique, Philharmonie de Paris, 22/09/2026 – 25/04/2027).
Projet étudiant, workshop LISAA, décembre 2026. **Usage strictement pédagogique.**

Concept « Le sound system » : la page est une mixtape. Chaque scène est une piste de la tracklist fixe en haut,
le scroll fait office de tête de lecture et sa vitesse fait monter le tempo (BPM) des animations et du son.

## Scènes
1. Intro : un vinyle tourne au scroll et s'ouvre sur *Billie Eilish, 2019/1440*.
2. Andy Wahloo : « Warhol » bascule en « Wahloo », flyers des années sound system.
3. Anatomie : *Keziah Jones, 2011/1432* se construit en 4 couches (fond, modèle, stylisme, cadre), pilotées par 4 faders.
4. Acid Arab : forme d'onde au BPM, qraqeb, tbel, guembri et machines entrent un par un.
5. Billets : la pochette, les infos pratiques et le bouton de réservation.

## Lancer en local
Ouvrir `index.html` dans un navigateur, ou `python3 -m http.server` puis http://localhost:8000.

## Stack
HTML, CSS, JavaScript, [GSAP](https://gsap.com) + ScrollTrigger (copiés dans `js/vendor/`). Aucune installation.
Le son est une boucle générée en Web Audio, à remplacer par un extrait d'Acid Arab si disponible.

## À faire
- [ ] Scène 3 : vrais calques détourés de Keziah Jones (PNG dans `assets/img/anatomie/`)
- [ ] Vérifier les crédits de chaque photo
- [ ] Lien billetterie exact de l'expo
- [ ] Extrait sonore Acid Arab

## Crédits
Photographies © Hassan Hajjaj. Acid Arab © Julien Mignot. Textes et visuels : dossier de presse de l'exposition, Philharmonie de Paris.
