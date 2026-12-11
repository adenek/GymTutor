# GymTutor

Tuteur local de mathématiques, physique, chimie, biologie et littérature tchèque pour le gymnázium tchèque. Les notions sont classées par thèmes et par cycle, sans imposer une progression année par année. Les explications sont en français avec le vocabulaire scolaire tchèque ; les noms d’auteurs et les titres des œuvres conservent leur orthographe tchèque.

Les cinq matières proposent des cours compacts, des exemples expliqués et trois niveaux d’exercices corrigés localement. Chacun des 82 chapitres possède un schéma pédagogique local : graphique, dessin scientifique, schéma de raisonnement ou repères littéraires. Les modèles interactifs permettent de modifier les paramètres utiles. Les nouvelles matières suivent le même parcours adaptatif et conservent leurs progrès dans la même base locale.

Le catalogue comprend **82 chapitres, 246 exercices de départ et 214 formules scientifiques référencées** : 25 chapitres de mathématiques, 22 de physique, 11 de chimie, 12 de biologie et 12 de littérature tchèque. Chaque chapitre possède ses prérequis, son lexique et des variantes d’exercices dans les trois niveaux. Les formules sont ajoutées là où elles servent effectivement au cours ; l’analyse littéraire reste fondée sur les indices du texte.

En **chimie**, on travaille les modèles de la matière, les réactions et les calculs, puis les solutions, l’acidité, l’oxydoréduction et la chimie organique. En **biologie**, les cours relient cellules, diversité du vivant, fonctionnement du corps, génétique, évolution et écologie. En **littérature tchèque**, les repères historiques accompagnent l’analyse des genres, de la narration et de la poésie. Les exercices de littérature vérifient des repères et le raisonnement sur de courts passages originaux ; une analyse rédigée se discute avec le tuteur, qui demande des indices textuels et n’attribue pas automatiquement une réussite.

Dans **Comprendre**, **L’essentiel** et une courte introduction donnent le point de départ. Le cours se lit en cartes numérotées : la première est ouverte, les suivantes se déplient au besoin, avec **Continuer**, ou toutes ensemble avec **Tout déplier**. La relation propre à chaque étape s’affiche auprès de l’explication ; le mémo complet conserve les conditions, symboles et unités. L’exemple distingue l’énoncé, le raisonnement et le résultat. Le visuel de chacun des 82 chapitres est intégré à la section qu’il explique ; **Le schéma** ouvre directement cette carte, même repliée. Puis **Passer aux exercices** mène à la zone d’entraînement. Lire ou déplier une carte ne valide aucun acquis.

Seize schémas supplémentaires accompagnent les notions qui demandent une autre représentation : soluté, solvant et solution, conservation des atomes, formation des ions, échelle microscopique, réplication de l’ADN, réfraction, demi-vies, signes, égalité, angles dans un cercle, patron du cylindre, valeur absolue, fonction carré, triangle rectangle, triangle de Pascal et distinction entre indices et déductions. Ils sont dessinés localement en SVG dans `static/section-diagrams*.js`, avec une légende et une description accessible. Sur petit écran, seul le dessin défile horizontalement pour conserver des étiquettes lisibles ; la légende reste dans la largeur de lecture.

En physique et en chimie, **61 schémas supplémentaires** complètent ces illustrations : chacune des trois étapes théoriques des 33 chapitres possède désormais son visuel, soit **99 étapes illustrées**. Les dessins montrent notamment les systèmes étudiés, les forces, les circuits, les transferts d’énergie, les particules et les liaisons. Une légende explique ce qu’il faut lire et les limites du modèle. Ces ajouts sont répartis dans `static/section-diagrams-physics-foundations.js`, `static/section-diagrams-physics-advanced.js` et `static/section-diagrams-chemistry.js` ; ils conservent les modèles interactifs existants et fonctionnent hors connexion.

Le mémo compact **Formules à connaître** est placé en haut du cours et s’épingle en haut de la page pendant le défilement. Toutes les relations du chapitre s’affichent ensemble, sans défilement interne ; les formules longues occupent davantage de largeur si nécessaire. Cliquer sur une formule ouvre sa notation complète, ses conditions, ses symboles et ses unités. Le titre du mémo permet de le replier ou de le déplier ; ce choix est conservé pour chaque chapitre pendant la session. Les 214 références sont conservées. Les cours sans formules n’affichent aucun panneau vide.

Le guide latéral suit la section visible et donne accès au lexique français–tchèque, aux prérequis et à l’historique. Sur mobile, les références restent sous le cours. Chaque passage dispose d’un bouton **Réexpliquer** : le tuteur peut changer de méthode, donner un exemple concret, détailler les étapes ou poser une question de compréhension.

L’en-tête de chaque chapitre présente une couverture abstraite : formes géométriques, couleurs franches et texture imprimée, avec le titre sur un panneau blanc. Les compositions varient selon la notion et la matière. Elles sont dessinées localement en SVG ; les graphiques et schémas pédagogiques restent dans la leçon.

Les grands titres apparaissent mot par mot, avec un léger mouvement vers le haut et une rotation qui s’efface. Les titres de section se dévoilent à leur arrivée dans l’écran. Les mises à jour du parcours et les changements d’onglet d’un même chapitre ne relancent pas l’animation. La préférence système **Réduire les animations** est respectée ; le texte reste lisible quand l’animation n’est pas disponible.

Cette animation est gérée par `static/text-motion.js` et `static/text-motion.css`, sans bibliothèque supplémentaire.

Les formules se lisent comme dans un manuel : fractions avec une barre, racines groupées, puissances, indices et vecteurs distincts. Les relations longues sont réparties sur plusieurs lignes. Les charges et les nombres d’atomes restent distincts dans les formules chimiques. Les 214 références et les 140 équations du cours possèdent une notation préparée explicitement ; le texte original reste disponible pour la compatibilité des anciennes versions. Quelques formules ont aussi une courte explication de lecture.

La composition utilise KaTeX et ses polices incluses dans le dossier de l’application, sans CDN ni installation supplémentaire. La licence et la provenance sont dans `static/vendor/katex/`. Les expressions mathématiques du tuteur délimitées par `\(...\)` ou `\[...\]` bénéficient de la même mise en forme.

Sur l’accueil, **Ton prochain pas** propose un parcours à partir des exercices réellement travaillés : reprendre une erreur, consolider une réussite accompagnée, réviser ou découvrir une notion. Le niveau évolue avec les réponses et les prérequis restent accessibles dans le cours. **Personnaliser**, ou le bouton **A** en haut, permet de choisir un objectif, un rythme, une manière d’expliquer et le temps disponible. Ces préférences sont modifiables et conservées dans SQLite ; elles ne définissent pas une capacité ni un style d’apprentissage fixe. Le parcours local fonctionne sans clé IA.

Le bouton **Le tuteur** permet aussi de commencer directement par un énoncé ou une photo. Le choix entre OpenAI et Gemini se fait dans **Changer** ou dans les réglages du tuteur. Chaque fournisseur utilise sa propre conversation dans l'onglet ; changer de fournisseur ne transmet pas automatiquement l'ancienne conversation au nouveau.

Chaque photo envoyée au tuteur lance aussi la recherche de leçons dans les cinq matières. Les cours pertinents s’affichent sous sa réponse, avec une courte justification et **Ouvrir le cours**. Une image ambiguë entraîne une demande de précision. Si la recherche échoue, la réponse du tuteur reste disponible.

Le tuteur peut aussi tracer des fonctions et des courbes directement dans la conversation, avec OpenAI comme avec Gemini. Demander par exemple « Trace f(x) = x² − 2 et g(x) = 2x sur [−3 ; 3] » ou « Dessine le cercle x(t) = 2 cos(t), y(t) = 2 sin(t) ». Les graphiques affichent les axes, l’échelle, la légende et les points utiles ; ils restent visibles dans les explications enregistrées de **Comprendre**. Le tracé se fait localement en SVG à partir d’expressions mathématiques, sans service d’image ni bibliothèque distante. Sur petit écran, le dessin défile horizontalement si nécessaire. Les fonctions sont échantillonnées : le graphique aide à comprendre, et les valeurs exactes se vérifient par le calcul.

Depuis le programme, **Cours depuis une photo** permet de retrouver une leçon à partir d'un exercice. Choisir une photo JPEG, PNG ou WebP, ajouter une précision si utile, puis lancer la recherche. Le fournisseur sélectionné propose jusqu'à trois cours avec une courte justification ; cliquer sur un résultat ouvre **Comprendre**. L'énoncé lu reste consultable pour vérifier les symboles. Si la photo est ambiguë, l'application demande une précision. La recherche nécessite la clé du fournisseur et ne conserve pas la photo.

Dans la recherche par photo comme dans le tuteur, une seconde vérification compare l’énoncé au contenu des leçons trouvées. Si une notion manque, l’application propose un brouillon pour compléter une leçon apparentée ou en créer une. **Lire le contenu proposé** permet de vérifier les explications, l’exemple guidé et le lexique avant de choisir **Confirmer l’ajout**, **Confirmer la création** ou **Non, garder les cours actuels**. Aucun cours n’est modifié sans confirmation. Les brouillons expirent après 30 minutes ou au redémarrage. Les ajouts confirmés sont conservés dans SQLite, dans le profil local, et restent présents après une mise à jour ; les cours fournis avec l’application sont conservés. Une leçon créée contient un exemple guidé et l’accès au tuteur, sans exercices corrigés automatiquement ni progrès attribués. La vérification transmet uniquement les cours pertinents au fournisseur choisi, sans l’historique des tentatives ni leurs corrigés.

Dans **Cours depuis une photo** et **Le tuteur**, **Ajouter une photo** ouvre une fenêtre avec deux choix : **Depuis mon téléphone**, dont le QR code est visible directement, et **Depuis cet ordinateur**, avec le bouton **Choisir un fichier**. Lorsqu’une photo est déjà présente, **Remplacer la photo** ouvre la même fenêtre. Pour le téléphone, connecter les deux appareils au même réseau Wi-Fi, scanner le code, puis prendre une photo ou en choisir une dans la galerie. Vérifier l’aperçu sur le téléphone et toucher **Envoyer à l’ordinateur** : la photo rejoint le brouillon ouvert sur l’ordinateur. La recherche ou la question au tuteur se lance ensuite depuis l’ordinateur. Les grandes photos sont réduites automatiquement avant le transfert.

Le lien est valable cinq minutes et accepte une seule photo. Fermer le dialogue annule le transfert ; **Créer un nouveau lien** permet de recommencer après expiration. Un relais réseau dédié fonctionne seulement pendant ce transfert : les cours, les progrès, les réglages et les clés API restent réservés à l’ordinateur. La photo est gardée temporairement en mémoire, sans sauvegarde sur disque. Le transfert lui-même n’utilise aucun service externe ; une analyse lancée ensuite transmet la photo au fournisseur IA choisi, comme pour une photo ajoutée depuis l’ordinateur.

Si le téléphone ne peut pas ouvrir la page, vérifier que les deux appareils utilisent le même réseau et, si Windows le demande, autoriser Node.js sur les **réseaux privés**. Dans **Ouvrir le lien autrement**, le lien peut être copié ; si plusieurs interfaces réseau sont proposées, sélectionner celle du Wi-Fi utilisé. Un réseau invité qui isole les appareils peut empêcher le transfert.

## Démarrer sous Windows

`run.bat` vérifie automatiquement la présence de Node.js 22.13 ou plus récent et le fonctionnement de SQLite intégré. Si nécessaire, il télécharge une version LTS compatible depuis [le site officiel de Node.js](https://nodejs.org/dist/), vérifie son empreinte SHA256 et l'installe dans `%LOCALAPPDATA%\GymTutor\runtime`, sans droits administrateur. Cette installation nécessite une connexion Internet ; elle est réutilisée aux lancements suivants, y compris hors connexion. Une installation Node.js déjà compatible est utilisée directement.

Il n'y a aucun paquet supplémentaire à installer : le serveur utilise les modules intégrés de Node, dont SQLite. Python n'est plus nécessaire pour lancer cette version. Les clés API du tuteur restent facultatives et se configurent séparément.

1. Ouvrir le dossier `GymTutor`.
2. Double-cliquer sur `run.bat`.
3. Le navigateur ouvre `http://127.0.0.1:8765`. Garder la fenêtre du serveur ouverte pendant le travail.

Pour arrêter, revenir dans la fenêtre du serveur et appuyer sur Ctrl+C. Pour reprendre, double-cliquer de nouveau sur `run.bat`.

## Mettre à jour sur un autre ordinateur

Le bouton **Mettre à jour** télécharge une version publiée sur Internet, puis redémarre GymTutor sur l’ordinateur où il est installé. L’ordinateur de développement n’a pas besoin de rester allumé. Le lancement par `run.bat` ou `npm start` active le redémarrage automatique ; en développement ou avec `node server.mjs`, les versions restent consultables mais ne peuvent pas être installées.

Le dépôt officiel [adenek/GymTutor](https://github.com/adenek/GymTutor) est configuré par défaut. Dans **Mettre à jour → Adresse des versions**, on peut renseigner l’URL d’un autre dépôt GitHub **public**, ou l’adresse HTTPS du fichier `gymtutor-update.json`. On peut aussi définir `GYMTUTOR_UPDATE_URL` dans `.env`. L’adresse enregistrée dans l’application prend priorité. Ne choisir qu’une source de confiance : ses fichiers deviennent le programme exécuté sur cet ordinateur. Les dépôts privés ne sont pas pris en charge par cet updater.

Choisir **Vérifier les mises à jour**, puis **Installer et redémarrer**. Le téléchargement est vérifié par SHA256. GymTutor arrête le serveur et ferme SQLite avant de modifier les fichiers du programme. **Les progrès ne sont jamais réinitialisés : le dossier `data`, les réglages et `.env` ne font pas partie des fichiers de version.** Une sauvegarde des fichiers remplacés et des données est conservée dans `data/updates/backups/`. Si la nouvelle version ne démarre pas, le lanceur restaure l’ancienne version ainsi que les données d’avant cette tentative, y compris si une migration a commencé. Une installation interrompue est restaurée au lancement suivant. La page se recharge après le redémarrage et conserve les brouillons de la session.

Pour une ancienne copie qui ne possède pas encore ce bouton, arrêter GymTutor, sauvegarder son dossier, puis remplacer une première fois les fichiers de programme avec cette version, **en conservant son dossier `data` et son fichier `.env`**. Les mises à jour suivantes se feront avec le bouton. Ne pas remplacer un profil existant par le dossier `data` d’un autre ordinateur.

### Publier une version et son code sur GitHub

Un même dépôt peut contenir le code et ses versions téléchargeables. Créer un dépôt vide, sans initialiser de README, de licence ni de `.gitignore`, puis y envoyer le dépôt local. `.env`, `data/` et les fichiers de version générés sont exclus de Git. Vérifier également l’historique avant de rendre un dépôt public ; un `.gitignore` ne retire pas un ancien secret déjà enregistré.

Le workflow `.github/workflows/release.yml` teste le code envoyé sur `main`, construit les fichiers sans données personnelles et publie automatiquement une release si ce numéro de version n’existe pas encore. Pour une nouvelle mise à jour, augmenter `version` dans `package.json`, puis envoyer le code sur `main`. Les anciennes releases ne sont jamais remplacées. Le bouton **Run workflow** de GitHub Actions permet de relancer cette préparation si nécessaire. Les étapes manuelles ci-dessous restent utilisables sur un autre hébergement.

1. Modifier le numéro `version` dans `package.json` (format `majeur.mineur.correctif`, par exemple `2.0.2`). Les versions publiées doivent avoir un numéro supérieur à la version installée.
2. Lancer `npm test`, puis `npm run release -- --notes "Description de cette version"`.
3. Créer une release GitHub avec un tag tel que `v2.0.2`, puis joindre **les deux fichiers** de `releases/2.0.2/` : `gymtutor-update.json` et `gymtutor-2.0.2.json`. Publier la release comme version stable, sans l’option pre-release. L’archive source générée automatiquement par GitHub ne remplace pas ces fichiers.
4. Les autres ordinateurs peuvent désormais trouver cette version avec **Mettre à jour**.

Pour un hébergement HTTPS partagé, publier les mêmes deux fichiers côte à côte et utiliser l’adresse de `gymtutor-update.json`. `npm run release -- --base-url https://exemple.fr/gymtutor/` permet d’inscrire une adresse absolue pour le fichier de version. Les paquets sont des documents JSON contrôlés par l’updater ; ils ne contiennent ni données personnelles ni clés API.

En ligne de commande : `npm start` ou `node server.mjs --no-browser`. Si le port prévu est occupé, GymTutor essaie automatiquement les ports suivants. L’adresse affichée dans la fenêtre indique celui utilisé.

## Aperçu en direct et débogage

Double-cliquer sur `dev.bat`, ou lancer `npm run dev`, puis ouvrir l’adresse affichée : `http://127.0.0.1:3000`. L’aperçu suit les modifications enregistrées :

- Une modification CSS met la feuille de style à jour sans recharger la page.
- Une modification de l'interface JavaScript, du HTML ou des fiches du programme recharge automatiquement la page après enregistrement.
- Une modification du serveur Node provoque son redémarrage ; l'aperçu se reconnecte et recharge la page.

Le mode développement n’ouvre pas de nouvel onglet à chaque redémarrage du serveur. Pour déboguer le serveur avec les outils Node : `node --inspect=127.0.0.1:9229 --watch server.mjs --dev --port 3000 --no-browser`. Pour le JavaScript de l'interface, ouvrir les outils de développement du navigateur (F12).

Les fichiers principaux à modifier sont `static/app.js` (interface), `static/style.css`, `static/learning.css` et `static/adaptive.css` (styles de base), `static/theme.css` et `static/learning-theme.css` (habillage visuel), `static/lesson-studio.css` (lecture et navigation des leçons), `static/chapter-covers.js` (couvertures abstraites), `curriculum/*.json` (cours et repères), les fichiers `static/*visuals.js` (schémas et modèles), `static/lesson-support.js` (exemples et choix du visuel), `server.mjs` (API), `learning.mjs` (parcours) et les cinq fichiers `*-exercises.mjs` (nouveaux exercices).

L’interface reprend les grands caractères, les boutons en pilule, le bleu vif et les formes géométriques de SuperHi. La navigation principale est dans l’en-tête ; les cinq matières restent accessibles juste dessous. Les deux feuilles de thème sont chargées en dernier pour habiller aussi les cours, exercices, progrès et réglages. Elles ne nécessitent aucune police ni image distante.

Le mode normal (`run.bat` ou `npm start`) n'injecte aucun outil d'aperçu. Les fichiers de cours et les données restent les mêmes entre les deux modes.

## Cours, exercices et progrès

Le catalogue s'appuie sur les cadres officiels RVP ZV (cycle inférieur) et RVP G (cycle supérieur), avec des références disciplinaires indiquées par matière. Chaque chapitre contient un mini-cours, un exemple expliqué, un schéma légendé, un lexique français–tchèque et une première série d'exercices. Les schémas, leurs légendes et les calculs des contrôles fonctionnent sans réseau. Leur état peut accompagner une question au tuteur ; leurs limites et hypothèses sont indiquées. Les sources sont accessibles dans l'application et dans les fichiers `curriculum/*.json`.

Cette version propose une carte des notions et des fiches de révision. Elle ne remplace pas un manuel complet, les expériences de physique ou le programme détaillé du professeur. Une série de trois exercices n'établit pas à elle seule une maîtrise durable de tout un chapitre.

Les réponses aux exercices sont corrigées localement, sans IA. Après une erreur, la réponse reste modifiable et le corrigé est caché : réessayer, demander un indice ou choisir **Voir le corrigé**. **Aide du tuteur** prépare une demande avec l’énoncé et la tentative de l’élève. Le niveau suivant est proposé après une réussite autonome. Pour une réponse numérique, écrire le nombre seul dans l'unité demandée : `2,5`, `2.5`, `3/4` ou `1e3`. La tolérance d'arrondi est indiquée dans les questions concernées. Un choix multiple se corrige par le choix exact.

Le suivi distingue les exercices travaillés, les réussites avec aide et les réussites autonomes. Le statut « autonome » nécessite au moins trois exercices distincts réussis sans indice. Une erreur corrigée par l’élève sans indice ni affichage du corrigé peut compter comme une réussite autonome. Les indices et les corrigés consultés sont enregistrés sur le serveur : recharger la page ne les efface pas. Une réponse recopiée dans les 24 heures après affichage du corrigé n'ajoute pas de réussite autonome. Une nouvelle tentative sans aide est possible après ce délai. Une erreur ultérieure retire l'exercice des réussites autonomes jusqu'à une nouvelle réussite sans aide. Une révision est proposée trois jours après la dernière réussite autonome. Ce statut décrit ces exercices, pas une certification générale de maîtrise.

Seule la correction locale peut valider une réussite. Une aide conversationnelle reçue pour un exercice est enregistrée comme accompagnement pendant 24 heures ; elle ne crée aucune tentative ni réussite. Préparer une question sans l’envoyer, ou recevoir une erreur de connexion, ne compte pas comme une aide reçue.

Le bouton de nouvel exercice propose des questions locales à trois difficultés, sans appel à une IA. Chaque matière possède son générateur `*-exercises.mjs` : calculs paramétrés et/ou banques de questions conceptuelles selon la notion. Les banques sont finies ; une question déjà travaillée peut revenir, sans multiplier les preuves d’autonomie pour un même énoncé. Chaque question créée est conservée dans SQLite, avec son corrigé privé, pour retrouver les tentatives après fermeture. La correction et le suivi fonctionnent comme pour les exercices initiaux.

## Retrouver les versions de Comprendre

Les fiches de cours sont archivées automatiquement quand leur contenu change. Les explications du tuteur demandées dans Comprendre sont également enregistrées, avec le passage concerné, l'approche demandée et le fournisseur utilisé. Les versions précédentes restent consultables : elles ne sont pas remplacées par la suivante.

La première migration peut importer `data/understanding-baseline.json`, contenant les anciennes fiches, avant de capturer les nouvelles. Cet import n'est effectué qu'une fois. Une modification limitée aux exercices ne crée pas de nouvelle version de cours.

## Connecter le tuteur IA et les photos

Les cours, les exemples et les exercices fonctionnent sans clé et sans accès Internet. Pour le dialogue et l'analyse de photos, choisir **OpenAI** ou **Google Gemini** dans les réglages du tuteur. Chaque fournisseur nécessite sa propre clé API ainsi qu'un accès Internet.

1. Copier `.env.example` et nommer la copie `.env` (sans `.txt` à la fin).
2. Ouvrir `.env` dans un éditeur de texte.
3. Ajouter la clé du fournisseur souhaité après `OPENAI_API_KEY=` ou `GEMINI_API_KEY=`. Les deux peuvent être configurés. Pour OpenAI, utiliser une **nouvelle** clé : celle de l'ancienne archive MathTutor figurait en clair.
4. Enregistrer et redémarrer GymTutor.
5. Dans les réglages du tuteur, sélectionner OpenAI ou Gemini. L'état « configuré » indique qu'une clé existe ; la connexion est vérifiée lors du premier message.

| Fournisseur | Clé | Modèle configurable | Modèle par défaut |
| --- | --- | --- | --- |
| OpenAI | `OPENAI_API_KEY` | `OPENAI_MODEL` | `gpt-4.1-mini` |
| Gemini | `GEMINI_API_KEY` | `GEMINI_MODEL` | `gemini-3.8-flash` |

Ces modèles acceptent le texte et les images. Vérifier que le compte API peut utiliser le modèle choisi. Le catalogue des fournisseurs peut évoluer ; changer le nom du modèle dans `.env` si nécessaire. L'usage de l'API peut entraîner une facturation sur le compte du fournisseur sélectionné. Un abonnement ChatGPT n'est pas une clé API.

`AI_PROVIDER=openai` ou `AI_PROVIDER=gemini` fixe le choix initial. Le choix réalisé ensuite dans l'interface est conservé dans `data/settings.json` et prend priorité au prochain démarrage. Ce fichier contient seulement le nom du fournisseur. Les messages suivants utilisent ce fournisseur ; un message déjà en cours reste chez celui avec lequel il a commencé. Si sa clé manque, le tuteur demande de la configurer sans basculer automatiquement vers un autre service.

Les clés restent sur le serveur local ; elles ne sont jamais transmises à l'interface. Ne pas partager `.env` ni l'ajouter dans une archive. Les variables d'environnement correspondantes prennent priorité sur les valeurs du fichier `.env`.

Lors d'un envoi au tuteur, le message, l'éventuelle photo, un historique limité de la discussion, le chapitre sélectionné (ou les thèmes de la matière en discussion générale), les préférences pédagogiques et jusqu’à huit tentatives récentes pertinentes, avec leurs réponses et corrigés, sont envoyés **uniquement au fournisseur sélectionné**. Cela lui permet de partir d’une erreur concrète et de poser une question ciblée à la fois. Les photos doivent être au format JPEG, PNG ou WebP, sous 6 Mo. Le tuteur peut mal lire un énoncé ou faire une erreur : confirmer les données ambiguës et vérifier les étapes importantes avec le cours.

Documentation de l'intégration : [OpenAI Chat Completions](https://developers.openai.com/api/reference/resources/chat), [GPT-4.1 mini](https://developers.openai.com/api/docs/models/gpt-4.1-mini), [Gemini generateContent](https://aistudio.google.com/api-reference/generate-content/generate-content) et [Gemini 3.8 Flash](https://aistudio.google.com/docs/models/gemini-3.8-flash).

## Données locales et sauvegarde

Les tentatives, les exercices créés et les versions de Comprendre sont conservés dans `data/progress.sqlite3`. Ce fichier est créé au premier démarrage ou repris directement depuis l'ancienne version Python. Les anciennes tentatives ne sont ni effacées ni réinitialisées. Le choix du fournisseur IA est enregistré à côté, dans `data/settings.json`, sans aucune clé. Le serveur écoute uniquement sur `127.0.0.1` : cet outil est conçu pour un usage personnel sur cet ordinateur.

Le bouton de sauvegarde de l'application télécharge les tentatives, les exercices créés, les versions et le suivi au format JSON. Pour une sauvegarde complète avant de changer d'ordinateur, arrêter GymTutor puis copier le dossier `data` et le dossier de l'application. Conserver `.env` séparément et ne pas le partager.

Le serveur ne conserve pas les photos. Il archive les demandes et réponses textuelles du tuteur en mode Comprendre ; les autres conversations ne sont pas archivées dans SQLite. Les sources et contenus pédagogiques sont des fichiers JSON lisibles et modifiables dans `curriculum`.

## Vérification

Depuis ce dossier : `npm test`. Les tests utilisent des profils temporaires et des réponses de fournisseur simulées : aucune clé réelle et aucun appel API payant. Ils vérifient notamment la migration des anciennes données, les corrections, les versions, les fournisseurs et l'aperçu en direct.

Références Node : [SQLite intégré](https://nodejs.org/download/release/v22.13.1/docs/api/sqlite.html), [fetch natif](https://nodejs.org/download/release/v22.13.1/docs/api/globals.html#fetch) et [mode de surveillance](https://nodejs.org/api/cli.html#--watch).

Pour vérifier l'interface avec des réponses simulées et une base temporaire : `node tests/ui-preview.mjs`, puis ouvrir `http://127.0.0.1:8766`. Cet aperçu de test n'appelle aucun fournisseur. Le programme normal se lance avec `run.bat` ou `npm start`.
