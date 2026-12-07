# Hassan Hajjaj · My Rock Stars : l'étoffe

Storyscrolling pour l'exposition *Hassan Hajjaj, My Rock Stars* (Musée de la musique, Philharmonie de Paris, 22/09/2026 – 25/04/2027).
Projet étudiant, workshop LISAA, décembre 2026. **Usage strictement pédagogique.**

## Concept
Des tissus marocains en soie ondulent dans une lumière dorée et suivent le scroll. Puis le tissu se déploie et devient le décor tendu derrière les œuvres, comme les fonds textiles des portraits de Hajjaj. Le site suit les 5 scènes du brief et pousse vers la billetterie (bouton fixe en haut, appels à l'action dans la galerie et en fin de page).

1. **Accroche sensorielle** : sur fond nuit, une grande étoffe de soie passe devant et derrière le mot géant HAJJAJ, puis la lumière monte ; « Entrer avec le son » lance la création d'Acid Arab.
2. **Manifeste** : « le Andy Warhol de Marrakech », Andy Wahloo ; le tissu principal passe à un monogramme de luxe détourné (« HH », inventé).
3. **Anatomie d'un portrait** (interactive) : le tissu se déploie en natte rose, Keziah Jones apparaît devant ; 5 points cliquables (décor, modèle, stylisme, cadre, séance). Puis cinq rock stars, chacune sur un décor textile accordé à ses couleurs.
4. **Rencontre sonore** : la nuit tombe, les étoffes prennent les couleurs des esprits gnawa et battent avec la musique.
5. **Infos pratiques** : dates, lieu, horaires, tarifs, « Réserver mon billet ».

## Technique
- HTML, CSS, JavaScript sans framework ; GSAP + ScrollTrigger, Lenis, Three.js (dossier `js/vendor`).
- `js/patterns.js` dessine les tissus dans un canvas (aucune image textile copiée).
- `js/fabric.js` : une seule grande étoffe de soie (MeshPhysicalMaterial + sheen, trame en normal map, ombres portées sur elle-même, creux assombris) déformée dans le vertex shader, et le mot HAJJAJ posé dans la scène 3D ; le déploiement, la vague de transition et les changements de motif sont pilotés par un état unique.
- `js/main.js` calcule cet état (`window.G`) à partir de la position de scroll par images-clés, puis le lisse : le texte et le tissu suivent les mêmes repères.
- Musique : lecteur YouTube officiel d'Acid Arab, visible et crédité, jamais en lecture automatique.
- GitHub Pages met en cache CSS/JS : changer `?v=` dans `index.html` à chaque modification.
