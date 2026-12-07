# Hassan Hajjaj · My Rock Stars : Face A / Face B

Storyscrolling autour de l'exposition *Hassan Hajjaj, My Rock Stars* (Musée de la musique, Philharmonie de Paris, 22/09/2026 – 25/04/2027).
Projet étudiant, workshop LISAA, décembre 2026. **Usage strictement pédagogique.**

Concept « Le sound system » : la page est une mixtape. Chaque scène est une piste de la tracklist fixe en haut,
le scroll fait office de tête de lecture et sa vitesse fait monter le tempo (BPM) des animations et du son.

## Scène 3a : la galerie
Les six portraits arrivent en pile, s'ouvrent en éventail (tags colorés), passent en cascade pour être feuilletés un par un, puis Keziah Jones s'affiche en grand, sans recadrage, avant la scène « Anatomie ».

## Direction artistique : poster noir + bidon détourné
Fond noir, gros titres blancs (Inter Tight), annotations au feutre vert fluo (Reenie Beanie) et mots barrés. Le fil rouge est un bidon d'huile bleu recyclé en gobelet, comme les bidons que Hajjaj récupère pour ses cadres et ses tabourets (`js/glass3d.js`, Three.js r170) : vide pendant l'exil, il tombe au moment du racisme, se couvre de stickers pendant le manifeste, puis se remplit de thé à la menthe versé de haut (scène « La recette »).

Aucun logo réel n'est utilisé : l'étiquette est une marque détournée inventée, « والو / WAHLOO » (walou = rien, clin d'œil à Andy Wahloo), avec un emblème original à trois arcs.

## Scènes (V1, d'après le storyboard)
Fil rouge : *andi walou*, « je n'ai rien du tout ». Une canette jetée grandit au fil du scroll jusqu'à devenir le cadre de ses portraits.
1. Andi walou, l'exil : Larache, Londres en noir et blanc, le racisme des années 1970, la canette écrasée.
2. La tribu : sound system de Kentish Town, Camden, « Andy Wahloo », retour du gnawa.
3. La séance : *Keziah Jones, 2011/1432* en 4 couches (fond, modèle, stylisme, cadre), puis le flash.
4. La nuit : la lila gnawa, qraqeb, tbel, guembri, puis Acid Arab et les portraits.
5. Le salon est ouvert : un cadre de canettes vide, « Ta place », infos pratiques, « Prendre ma place ».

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
