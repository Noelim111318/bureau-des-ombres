# Conception — Le Bureau des ombres trouvées, chapitre 1

**Pourquoi.** Retrouver le plaisir des jeux d'aventure des années 90, avec une histoire originale, jouable au doigt sur un téléphone.
**Public.** Tout public, dès 10 ans environ (choix par défaut, non précisé à la commande).

## Règles du jeu
- Deux personnages : **Odile** parle et porte les objets ; **l'Ombre** passe sous les portes et n'emporte que l'ombre des choses.
- L'Ombre rejoint Odile quand Odile change de lieu ; l'inverse est faux.
- Ni mort ni blocage : vérifié par `tests/histoire.test.js`, qui joue cent parties au hasard.
- Indices en 3 temps dans le carnet. Sauvegarde dès que le jeu rend la main.

## Approches envisagées
1. Tout en DOM/SVG : accessible, mais lourd pour du pixel art animé.
2. **Canvas basse définition pour l'image, DOM pour le texte et les boutons (retenue)** : pixels nets, texte lisible.
3. Moteur externe (Phaser, AdventureJS) : dépendance et poids inutiles, contraires au « sans build ».

## Fichiers
| Fichier | Rôle |
|---|---|
| `data.js` | l'histoire : lieux, objets, dialogues, indices (`APP_DATA`) |
| `game.js` | les règles, sans affichage (`Aventure`) |
| `art.js` | décors, personnages, icônes dessinés par le code (`Art`) |
| `son.js` | musique et bruitages (`Son`) |
| `app.js` | écran, doigt, bulles, animations |

## Énigmes
1. Ouvrir le carton (coupe-papier). 2. Lanterne + bougie du gâteau + poêle, pour apprivoiser l'Ombre.
3. Ombre de la clé pour sortir. 4. Faire taire le juke-box (Ombre) → encre. 5. Lunettes de Soizic (indice : photo).
6. Formulaire tamponné et signé. 7. Ombre du chat contre le goéland. 8. Aimant + ficelle pour repêcher la clé.
9. Nom de la lentille. 10. Bouteille « à celui qui allume ». 11. Ombre de la manivelle. 12. Rallumer avec la lanterne.
Après l'énigme 3, deux branches se jouent dans l'ordre voulu : 4-5-6 et 7-8.
