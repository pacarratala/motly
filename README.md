# Motly

Application personnelle pour enrichir son vocabulaire : 12 modules, 60 leçons, 300 mots. Chaque leçon enchaîne cinq fiches, un point de méthode, un quiz et une mise en situation. Suivent des révisions espacées (1, 3, 7, 16, 35, 90 et 180 jours), un bilan par module, un suivi et un carnet de mots personnels. Un atelier apprend à développer une idée sans perdre le fil, à l'écrit puis à l'oral, et un exercice court fait travailler les enchaînements logiques. Elle s'installe sur Android depuis Chrome et fonctionne hors ligne.

- `js/cours/` : le contenu, un fichier par module. `js/mots.js` les assemble. Ajouter un nouveau module à la fin, puis le déclarer dans `js/mots.js` et `sw.js`.
- `js/progression.js` : calcul des révisions.
- `js/quiz.js` : fabrication des questions.
- `js/formes.js` : accords et conjugaisons, pour que les réponses d'une phrase à trou aient la forme attendue. Un nouveau verbe du 3e groupe s'ajoute à `IRREGULIERS`.
- `js/idees.js` : recherche par idée, du mot banal vers les mots du programme.
- `js/atelier.js` : « Développer une idée » (sujets, étapes, formules, relances).
- `js/relier.js` : « Relier » (enchaînements logiques, raisonnements à remettre dans l'ordre).
- `js/rappel.js` : rendez-vous quotidien dans l'agenda.
- `js/app.js` : écrans.
- `style.css` : habillage façon dictionnaire (papier blanc, encre noire, filets fins, un seul rouge). Couleurs et polices sont définies en tête de fichier.

Après chaque modification :

    node outils/version.mjs
    node --test

La première commande signale aux téléphones qu'il y a une nouvelle version. Sans elle, ils gardent l'ancienne.

Pour essayer sur l'ordinateur : `python -m http.server 8123 --bind 127.0.0.1`, puis http://localhost:8123.
