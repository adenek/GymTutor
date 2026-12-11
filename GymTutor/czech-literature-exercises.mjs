// Questions originales de lecture et de culture littéraire. Banque finie :
// une question répétée garde exactement son énoncé, pour ne pas créer une fausse preuve d’autonomie.
const q = (question, answer, distractors, reason, hint) => ({ question, answer, choices: [answer, ...distractors],
  hints: [hint, 'Écarte les réponses que le texte ou le repère historique ne permet pas de justifier.'],
  solution: [reason] });

const bank = {
  'l-lire': {
    1: [
      q('Dans un récit, comment nomme-t-on la voix qui raconte les événements ?', 'Le narrateur (vypravěč)', ['L’auteur réel dans tous les cas', 'L’éditeur'], 'Le narrateur est une instance du récit ; il ne se confond pas automatiquement avec son auteur.', 'Distingue la personne qui écrit de la voix construite dans le récit.'),
      q('Que désigne le thème (téma) d’un texte ?', 'Un sujet ou une question que le texte explore', ['Le nombre de pages', 'Le nom de son imprimeur'], 'Le thème est ce dont traite le texte : mémoire, liberté, solitude, par exemple.', 'Cherche de quoi le texte parle au-delà du résumé des actions.'),
    ],
    2: [
      q('Texte original : « Petr zavřel dopis. Ruce se mu třásly. » Quel indice soutient le mieux l’idée que Petr est ému ?', 'Ses mains tremblent', ['Le texte donne son âge', 'Une lettre est nécessairement heureuse'], 'Ruce se mu třásly signifie que ses mains tremblaient : c’est un indice observable, sans préciser à lui seul l’émotion exacte.', 'Ruce signifie mains ; třást se signifie trembler.'),
      q('Texte original : « Čekala jsem do večera. Nikdo nepřišel. » Quelle observation est sûre ?', 'La narratrice raconte à la première personne', ['L’autrice réelle raconte nécessairement sa vie', 'Le récit révèle les pensées de tous les personnages'], 'Čekala jsem marque la première personne ; cela ne suffit pas à identifier la narratrice à l’autrice.', 'Repère le verbe et le pronom implicite de la voix qui raconte.'),
    ],
    3: [
      q('Texte original : « Tvrdil, že se nebojí. Přesto třikrát zkontroloval zámek. » Quelle lecture est la mieux étayée ?', 'Le geste peut contredire son assurance affichée', ['Il est prouvé qu’il ment sur tout', 'Le narrateur connaît sûrement tout son passé'], 'Le contraste entre absence de peur déclarée et vérifications répétées soutient un doute limité ; il ne prouve pas une personnalité entière.', 'Compare la parole déclarée et le geste décrit.'),
      q('Deux lecteurs proposent des interprétations différentes d’une fin ouverte. Quel critère aide à les discuter ?', 'Les indices précis et la cohérence avec l’ensemble du texte', ['La popularité du lecteur', 'Une seule phrase inventée pour compléter l’histoire'], 'Plusieurs interprétations sont possibles si chacune s’appuie sur le texte et reconnaît ses limites.', 'Une interprétation doit pouvoir montrer ses preuves.'),
    ],
  },
  'l-genres': {
    1: [
      q('Quel terme tchèque désigne principalement une œuvre destinée à être jouée par des acteurs ?', 'Drama', ['Lyrika', 'Kronika'], 'Le théâtre (drama) organise généralement une action par dialogues et indications scéniques.', 'Cherche le genre associé à la scène.'),
      q('Quel genre raconte habituellement des événements et des actions ?', 'Epika', ['Une bibliographie', 'Une didascalie isolée'], 'L’épique (epika), au sens de catégorie littéraire, comprend des récits ; ce terme ne signifie pas seulement un exploit héroïque.', 'Pense à la différence entre raconter, exprimer et jouer.'),
    ],
    2: [
      q('Texte original : « EVA: Otevři. (Za dveřmi zazní kroky.) TOMÁŠ: Počkej. » Quel indice signale le théâtre ?', 'Noms des personnages, répliques et indication scénique', ['La présence d’un prénom suffit à prouver un roman', 'Tout texte court est un poème'], 'Les répliques attribuées et la didascalie entre parenthèses construisent une scène.', 'Observe l’organisation du texte, pas seulement sa longueur.'),
      q('Un court récit oppose une promesse à sa conséquence tragique et mêle récit et poésie. Quelle désignation est plausible ?', 'Une ballade (balada)', ['Un dictionnaire', 'Une notice scientifique'], 'La ballade peut combiner narration, forme poétique et tension tragique ; la forme seule ne suffit pas, il faut aussi lire le contenu.', 'Relie l’histoire racontée à son atmosphère tragique.'),
    ],
    3: [
      q('Un texte en vers raconte une action tout en développant fortement les émotions. Quelle analyse évite une fausse opposition ?', 'Il peut combiner dimensions lyrique et épique', ['Tout texte en vers est exclusivement lyrique', 'Un récit ne peut jamais contenir des émotions'], 'La forme en vers n’impose pas à elle seule une catégorie ; des œuvres sont lyrico-épiques.', 'Distingue la forme du texte et ses fonctions.'),
      q('Un roman comporte une lettre et un poème insérés. Comment classer l’ensemble avec prudence ?', 'Étudier sa forme dominante et la fonction des passages insérés', ['Le classer uniquement comme lettre', 'Ignorer tous les passages qui diffèrent'], 'Un texte peut intégrer plusieurs formes ; il faut expliquer comment elles fonctionnent dans l’œuvre entière.', 'Un passage inséré ne transforme pas automatiquement le genre de tout le livre.'),
    ],
  },
  'l-poesie': {
    1: [
      q('Comment appelle-t-on une ligne de poème ?', 'Un vers (verš)', ['Une strophe dans tous les cas', 'Une préface'], 'Un vers est une ligne poétique ; une strophe regroupe plusieurs vers.', 'Distingue une ligne d’un groupe de lignes.'),
      q('Dans un poème, le « je » est appelé avec prudence…', 'Le sujet lyrique (lyrický subjekt)', ['Toujours l’auteur réel', 'L’imprimeur'], 'La voix lyrique est construite dans le poème ; elle n’est pas une preuve directe sur la biographie de l’auteur.', 'La voix d’un texte n’est pas automatiquement une personne réelle.'),
    ],
    2: [
      q('Image originale : « Město spí. » Quelle figure attribue à la ville une activité humaine ?', 'La personnification (personifikace)', ['Une date historique', 'Une définition scientifique'], 'La ville est présentée comme un être qui dort ; cette attribution produit une personnification.', 'Město signifie ville ; spí signifie dort.'),
      q('Image originale : « Její hlas je jako teplý déšť. » Quel mot rend la comparaison explicite ?', 'Jako', ['Hlas', 'Déšť'], 'Jako signifie comme : il met explicitement en relation la voix et la pluie.', 'Repère le mot qui relie les deux images.'),
    ],
    3: [
      q('Vers originaux : « V pokoji tikají hodiny. / V pokoji čeká prázdná židle. » Quel effet l’ouverture répétée soutient-elle le mieux ?', 'Une insistance sur le lieu de l’attente', ['La preuve d’un événement politique précis', 'L’absence de tout effet de rythme'], 'La reprise V pokoji au début des vers est une anaphore ; avec l’horloge et la chaise vide, elle peut renforcer l’attente.', 'Relie la répétition aux autres images, sans inventer un contexte.'),
      q('Un poème ne présente aucune rime régulière. Quelle conclusion est justifiée ?', 'L’absence de rime régulière n’empêche ni rythme ni poésie', ['Ce texte ne peut pas être un poème', 'Il n’a forcément aucune structure'], 'Le vers libre peut organiser le rythme par syntaxe, répétitions et disposition sans schéma rimique fixe.', 'Cherche d’autres éléments de rythme que les fins de vers.'),
    ],
  },
  'l-moyen-age': {
    1: [
      q('Dans quelle langue Kosmas a-t-il écrit sa chronique de Bohême ?', 'En latin', ['En français moderne', 'Exclusivement en tchèque moderne'], 'La chronique de Kosmas est en latin ; une œuvre de Bohême n’est donc pas nécessairement de langue tchèque.', 'Distingue le territoire raconté et la langue d’écriture.'),
      q('La Dalimilova kronika est connue comme…', 'Une chronique médiévale en vers tchèques, d’auteur inconnu', ['Un roman de Karel Čapek', 'Un journal imprimé au XXe siècle'], 'Le nom traditionnel Dalimil ne permet pas d’identifier avec certitude son auteur.', 'Une attribution traditionnelle n’est pas une identité prouvée.'),
    ],
    2: [
      q('Une légende médiévale raconte des miracles d’un saint. Quelle fonction faut-il examiner ?', 'Le modèle religieux proposé au lecteur', ['Une expérience de laboratoire contrôlée', 'Un relevé neutre de toutes les populations'], 'La légende construit notamment un modèle spirituel ; sa lecture tient compte de cette visée.', 'Interroge le but du récit et le public auquel il s’adresse.'),
      q('Une chronique associe un événement daté à une tradition légendaire. Comment la lire ?', 'Distinguer le témoignage historique et la construction du récit', ['Accepter chaque détail comme preuve indépendante', 'La rejeter entièrement sans l’étudier'], 'Une chronique est une source à confronter à d’autres ; elle reflète aussi les choix et valeurs de son rédacteur.', 'Une source peut informer sans être infaillible.'),
    ],
    3: [
      q('Deux chroniques donnent des portraits opposés du même souverain. Quelle démarche est la plus solide ?', 'Comparer dates, auteurs, destinataires et autres sources', ['Retenir automatiquement le portrait le plus flatteur', 'Conclure qu’aucun fait n’a jamais existé'], 'La comparaison des conditions de production permet d’évaluer les divergences et de distinguer fait et jugement.', 'Demande qui écrit, quand et pour qui.'),
      q('Un texte écrit en latin en Bohême appartient-il nécessairement à la littérature de langue tchèque ?', 'Non ; lieu de production et langue sont deux critères différents', ['Oui, toute œuvre du territoire est écrite en tchèque', 'Non, il n’a aucun intérêt pour l’histoire culturelle de Bohême'], 'La distinction linguistique n’empêche pas d’étudier l’œuvre dans l’histoire culturelle des pays tchèques.', 'Sépare appartenance linguistique et histoire culturelle.'),
    ],
  },
  'l-humanisme-baroque': {
    1: [
      q('Qui a écrit Labyrint světa a ráj srdce ?', 'Jan Amos Komenský', ['Karel Hynek Mácha', 'Jan Neruda'], 'L’œuvre est de Jan Amos Komenský ; on y suit notamment un pèlerin observant le monde.', 'Pense à l’auteur également connu pour sa réflexion pédagogique.'),
      q('Une allégorie (alegorie) utilise souvent…', 'Un récit ou des figures concrètes pour développer un autre sens', ['Seulement une liste de dates', 'L’absence de tout personnage'], 'L’allégorie relie un premier niveau concret à une lecture abstraite, morale ou spirituelle.', 'Un voyage peut aussi représenter un cheminement intérieur.'),
    ],
    2: [
      q('Dans une allégorie inventée, une ville représente le monde et ses métiers. Que faut-il analyser ?', 'Le lien entre les lieux visités et la critique portée sur la société', ['Seulement la distance réelle entre les maisons', 'La biographie d’un voyageur supposé réel'], 'Le décor peut fonctionner comme une représentation des comportements sociaux.', 'Cherche ce que chaque lieu fait comprendre au-delà de lui-même.'),
      q('Un passage baroque oppose grandeur humaine et fragilité de la vie. Quelle lecture est plausible ?', 'Il invite à réfléchir aux limites de l’existence terrestre', ['Il prouve que tout écrivain baroque pensait exactement pareil', 'Il ne peut contenir aucune image'], 'Le contraste est une ressource fréquente ; il faut l’expliquer dans ce passage sans réduire toute une période à un cliché.', 'Relie les deux termes du contraste.'),
    ],
    3: [
      q('Un lecteur interprète un pèlerin comme une image de l’être humain en recherche. Que doit-il fournir ?', 'Des indices qui relient son voyage à une quête morale ou spirituelle', ['La certitude que tout voyage littéraire est identique', 'Une intention de l’auteur inventée sans preuve'], 'Une lecture allégorique se défend par la cohérence des figures et du parcours.', 'Une étiquette ne remplace pas une démonstration à partir du texte.'),
      q('Humanisme et baroque sont présentés dans une même fiche. Quelle méthode reste juste ?', 'Distinguer les contextes et examiner les traits du texte étudié', ['Supposer qu’un siècle n’a qu’une seule manière d’écrire', 'Classer uniquement d’après la longueur des phrases'], 'Les périodes sont des repères ; elles n’effacent ni les différences entre auteurs ni les continuités.', 'Les catégories historiques organisent l’étude sans tout uniformiser.'),
    ],
  },
  'l-renouveau': {
    1: [
      q('Que désigne národní obrození dans l’histoire culturelle tchèque ?', 'Le renouveau national, notamment linguistique et culturel', ['La découverte de l’imprimerie au XXe siècle', 'Un seul mouvement de poésie sans dimension linguistique'], 'Le renouveau associe développement de la langue, publications, théâtre et construction culturelle ; ce n’est pas un événement unique.', 'Pense à la place publique de la langue et de la culture.'),
      q('Quel auteur est associé au Slovník česko-německý en cinq volumes ?', 'Josef Jungmann', ['Bohumil Hrabal', 'Franz Kafka'], 'Jungmann est associé au grand dictionnaire tchèque-allemand publié au XIXe siècle.', 'Cherche le nom lié au développement du vocabulaire tchèque.'),
    ],
    2: [
      q('Pourquoi les dictionnaires et les traductions comptent-ils dans le renouveau national ?', 'Ils étendent les usages écrits et les ressources de la langue', ['Ils suppriment toute influence étrangère', 'Ils remplacent le besoin de lecteurs'], 'Dictionnaires et traductions enrichissent des usages ; une langue se développe aussi dans les échanges.', 'Relie les outils linguistiques aux œuvres qu’ils rendent possibles.'),
      q('Une pièce en tchèque est jouée devant un public plus large. Quel rôle culturel peut-elle jouer au temps du renouveau ?', 'Faire entendre la langue dans un espace public partagé', ['Prouver que tous les spectateurs ont la même opinion', 'Rendre inutiles les livres et les journaux'], 'La scène contribue à la circulation de la langue et des références communes, sans garantir l’unanimité.', 'Observe le rapport entre langue, public et institutions.'),
    ],
    3: [
      q('Un récit est admiré pour son intérêt patriotique. Quel complément d’analyse littéraire reste nécessaire ?', 'Étudier sa composition, sa langue et ses effets sur le lecteur', ['Arrêter toute lecture dès que le contexte est connu', 'Supposer que l’intention patriotique garantit la qualité de chaque phrase'], 'Le contexte éclaire la réception d’une œuvre ; il ne remplace pas l’étude de ses formes.', 'Le rôle culturel et le fonctionnement littéraire sont liés mais distincts.'),
      q('Une présentation prétend que le renouveau a créé le tchèque à partir de rien. Quelle correction est pertinente ?', 'Il a développé et renouvelé des usages d’une langue déjà existante', ['Le tchèque a été inventé par un seul romancier', 'Les textes tchèques médiévaux n’ont jamais existé'], 'L’existence de textes plus anciens montre une histoire longue ; le renouveau transforme les conditions d’usage.', 'Rappelle-toi les œuvres médiévales de langue tchèque.'),
    ],
  },
  'l-romantisme': {
    1: [
      q('Qui a écrit Máj, paru en 1836 ?', 'Karel Hynek Mácha', ['Karel Čapek', 'Božena Němcová'], 'Máj est une œuvre majeure de Karel Hynek Mácha, publiée en 1836.', 'Associe le titre au poète romantique.'),
      q('Quel titre est associé à Karel Jaromír Erben ?', 'Kytice', ['R.U.R.', 'Povídky malostranské'], 'Kytice rassemble des ballades d’Erben nourries de traditions et de motifs populaires.', 'Distingue Erben, Čapek et Neruda.'),
    ],
    2: [
      q('Image originale : un personnage solitaire observe un paysage immense pendant qu’il songe à son destin. Quel lien faut-il étudier ?', 'Le rapport entre le paysage et l’expérience intérieure', ['La preuve que l’auteur a vécu exactement la scène', 'Seulement une classification botanique'], 'Le paysage peut faire écho aux émotions ou leur opposer un contraste ; il faut vérifier les mots du passage.', 'Dans une lecture romantique, extérieur et intérieur peuvent dialoguer.'),
      q('Pourquoi Máj peut-il être décrit comme lyrico-épique ?', 'Il associe une action racontée et une forte expression lyrique', ['Il n’a aucun récit', 'Il est uniquement une notice historique'], 'L’étude relie les événements, les voix et les paysages ; une seule catégorie rigide serait réductrice.', 'Mobilise la distinction entre raconter et exprimer.'),
    ],
    3: [
      q('Une ballade fait suivre une transgression d’une catastrophe. Quelle question ouvre une analyse solide ?', 'Comment le récit construit-il le lien entre faute, conséquence et destin ?', ['Quelle règle juridique actuelle suffit à expliquer tout le texte ?', 'Pourquoi tous les personnages sont-ils l’auteur lui-même ?'], 'La construction du lien compte autant que le résumé ; une œuvre n’est pas une règle morale à appliquer mécaniquement.', 'Observe l’enchaînement des actes, les voix et les motifs répétés.'),
      q('Deux passages décrivent la même nature, l’un joyeusement, l’autre avec angoisse. Quel argument est le mieux fondé ?', 'Le sens du paysage dépend de la voix et de sa place dans le texte', ['Un paysage a toujours une signification unique', 'Le romantisme interdit les contrastes'], 'La même image change de fonction selon le contexte, la composition et les mots qui l’entourent.', 'Compare les effets précis plutôt que d’imposer une définition générale.'),
    ],
  },
  'l-realisme': {
    1: [
      q('Qui est l’autrice de Babička, publiée en 1855 ?', 'Božena Němcová', ['Karolina Světlá comme seule autrice de cette œuvre', 'Karel Hynek Mácha'], 'Babička est de Božena Němcová ; la date de 1855 correspond à sa première publication.', 'Associe l’autrice à son œuvre, sans confondre les écrivaines du siècle.'),
      q('Qui a écrit Povídky malostranské ?', 'Jan Neruda', ['Josef Jungmann', 'Jan Amos Komenský'], 'Neruda met en scène les habitants de Malá Strana ; la vie du quartier devient matière de récit.', 'Le titre désigne des récits de Malá Strana.'),
    ],
    2: [
      q('Texte original : « Nikdo s novým sousedem nemluvil. Všichni už věděli, jaký je. » Quelle critique est soutenue par le contraste ?', 'Le jugement collectif sans rencontre réelle', ['La preuve que le voisin est coupable', 'La disparition de tout préjugé'], 'Les habitants pensent savoir sans avoir parlé : le contraste permet de critiquer un préjugé.', 'Compare nikdo nemluvil et všichni věděli.'),
      q('Une description précise du travail et des relations de voisinage sert à…', 'Construire un milieu social et ses rapports entre personnages', ['Garantir que chaque détail raconte la vie de l’auteur', 'Supprimer toute construction littéraire'], 'Un réalisme de détails demeure une mise en forme littéraire, pas un enregistrement neutre.', 'Distingue effet de réalité et document brut.'),
    ],
    3: [
      q('Pourquoi faut-il éviter de présenter Babička comme une simple photographie du village ?', 'L’œuvre sélectionne, organise et peut idéaliser les souvenirs et les relations', ['Aucune œuvre ne peut évoquer une société réelle', 'Tout passage doit être lu comme une date exacte'], 'Une œuvre peut offrir un monde reconnaissable tout en le composant selon une perspective et des valeurs.', 'Compare représentation construite et reproduction exhaustive.'),
      q('Un narrateur décrit un personnage avec affection puis montre un de ses défauts. Quelle lecture est la plus nuancée ?', 'Sympathie et distance critique peuvent coexister', ['L’auteur change forcément d’identité', 'La présence d’un défaut exclut toute empathie'], 'L’ironie et l’empathie peuvent travailler ensemble pour éviter un portrait simpliste.', 'Observe le ton autant que les faits racontés.'),
    ],
  },
  'l-modernites': {
    1: [
      q('Quelle précision décrit correctement Franz Kafka ?', 'Un écrivain pragois de langue allemande', ['Un auteur ayant écrit tous ses livres en tchèque', 'Un poète médiéval latin'], 'Kafka appartient au contexte culturel de Prague, mais ses œuvres littéraires sont de langue allemande.', 'Distingue lieu de naissance et langue des œuvres.'),
      q('Le terme symbolisme invite notamment à étudier…', 'La suggestion produite par les images et leurs correspondances', ['Uniquement le nombre de dates citées', 'L’absence de toute image dans un poème'], 'Une image peut suggérer plusieurs rapports sans se réduire à une traduction unique.', 'Un symbole n’est pas un code qui donnerait toujours une seule réponse.'),
    ],
    2: [
      q('Passage original : une porte reste fermée sans que le récit explique pourquoi. Quelle méthode évite de surinterpréter ?', 'Distinguer les faits donnés des hypothèses et examiner l’effet d’incertitude', ['Inventer une règle administrative absente du texte', 'Décider que l’absence d’explication est une erreur de copie'], 'Le manque d’explication peut faire partie du fonctionnement du récit ; les hypothèses doivent rester signalées.', 'Note ce que le lecteur sait et ce qui lui manque.'),
      q('Un poème associe son, couleur et parfum. Quel aspect faut-il observer ?', 'Le croisement des sensations dans l’image', ['Une preuve médicale sur l’auteur', 'Une liste d’objets sans aucun effet possible'], 'Les correspondances sensorielles participent à une perception construite ; elles ne constituent pas un diagnostic.', 'Compare les domaines sensoriels mobilisés.'),
    ],
    3: [
      q('Peut-on classer une œuvre de Kafka dans la littérature de langue tchèque au seul motif qu’il vivait à Prague ?', 'Non ; il faut préciser son écriture en allemand et le contexte pragois plurilingue', ['Oui ; toute personne de Prague écrit en tchèque', 'Non ; il faut supprimer Prague de son contexte'], 'La précision permet d’étudier à la fois la langue des œuvres et les échanges culturels de Prague.', 'Deux appartenances culturelles ne se ramènent pas à une seule étiquette.'),
      q('Un même symbole semble évoquer à la fois désir et danger. Quel argument peut soutenir cette lecture ?', 'Montrer les associations et les contrastes du symbole dans plusieurs passages', ['Affirmer qu’un symbole ne peut jamais changer de sens', 'Choisir une définition de dictionnaire et ignorer le texte'], 'La polysémie se discute à partir des emplois du symbole et de la cohérence de l’œuvre.', 'Cherche un réseau d’indices, pas une équivalence automatique.'),
    ],
  },
  'l-entre-deux-guerres': {
    1: [
      q('Qui est l’auteur de la pièce R.U.R. ?', 'Karel Čapek', ['Jan Neruda', 'Josef Dobrovský'], 'R.U.R. est une pièce de Karel Čapek, et non un roman de Neruda.', 'Associe le titre au dramaturge du XXe siècle.'),
      q('Qui est l’auteur de la pièce Bílá nemoc ?', 'Karel Čapek', ['Karel Jaromír Erben', 'Kosmas'], 'Bílá nemoc est une pièce de Čapek où le conflit entre soin, pouvoir et guerre est central.', 'Distingue le théâtre de Čapek des ballades d’Erben.'),
    ],
    2: [
      q('Dans une scène inventée, un industriel traite des êtres pensants comme de simples outils. Quelle question de lecture est pertinente ?', 'Comment les répliques mettent-elles en conflit efficacité et dignité ?', ['Quelle est la marque réelle de chaque machine ?', 'Pourquoi toute technique serait-elle forcément mauvaise ?'], 'La scène permet d’interroger un choix éthique ; elle n’impose pas une condamnation générale de toute technique.', 'Observe ce que chaque personnage considère comme une fin ou un moyen.'),
      q('Que faut-il regarder dans un dialogue où un médecin et un dirigeant ne s’accordent pas ?', 'Leurs objectifs, leurs arguments et leur manière d’utiliser le pouvoir', ['Seulement le nombre de répliques', 'Le prénom du médecin comme explication de tout'], 'Une scène dramatique construit un conflit par la parole et par les possibilités d’agir de chacun.', 'Demande ce que chacun veut obtenir de l’autre.'),
    ],
    3: [
      q('Une œuvre d’anticipation montre les conséquences d’une invention. Quelle lecture dépasse le simple résumé ?', 'Relier l’hypothèse fictive aux choix humains et aux conséquences montrées', ['La traiter comme une prédiction technique exacte', 'Ignorer les personnages car seule l’invention compte'], 'La fiction d’anticipation expérimente un problème ; ses conséquences éclairent des responsabilités humaines.', 'Pose la question : que permet de tester cette situation imaginaire ?'),
      q('Un montage poétique juxtapose voyage, objets quotidiens et images surprenantes. Quelle analyse est la plus utile ?', 'Étudier comment les associations produisent rythme et nouvelle perception', ['Exiger un récit linéaire unique de tout poème', 'Conclure qu’aucune lecture n’est possible'], 'Les avant-gardes explorent de nouvelles relations entre formes, sensations et quotidien ; l’analyse décrit ces relations.', 'Cherche le principe des rapprochements, pas seulement une intrigue.'),
    ],
  },
  'l-memoire': {
    1: [
      q('Quel écrivain est associé à Ostře sledované vlaky ?', 'Bohumil Hrabal', ['Josef Jungmann', 'Karel Hynek Mácha'], 'Ostře sledované vlaky est une œuvre de Hrabal ; son étude articule quotidien, guerre et expérience des personnages.', 'Pense à la prose tchèque de l’après-guerre.'),
      q('Un témoignage et un roman sont-ils automatiquement du même type de texte ?', 'Non ; il faut préciser leur statut et leurs procédés', ['Oui, dès qu’ils évoquent une guerre', 'Oui, dès qu’ils sont à la première personne'], 'Le thème partagé ne supprime pas les différences de pacte de lecture et de construction.', 'Un même sujet peut être traité par plusieurs formes.'),
    ],
    2: [
      q('Texte original : « Smáli se, ale za oknem projel vojenský vlak. » Quel contraste faut-il expliquer ?', 'Le rire quotidien et la présence de la guerre', ['La preuve que les personnages n’ont aucune peur', 'L’absence de tout contexte historique'], 'Le rire n’efface pas la menace ; leur voisinage peut créer une tension ou un effet tragique.', 'Compare les deux éléments reliés par ale, qui signifie mais.'),
      q('Un récit alterne souvenir d’enfance et commentaire de l’adulte. Quelle observation aide à lire la mémoire ?', 'Repérer les deux regards et la distance entre eux', ['Prendre toute phrase pour la pensée exacte de l’enfant', 'Confondre le souvenir avec un enregistrement sans choix'], 'L’adulte organise et commente le passé ; la différence des regards fait partie du sens.', 'Demande qui comprend quoi, à quel moment.'),
    ],
    3: [
      q('Un narrateur hésite sur un souvenir douloureux. Quelle conclusion est la plus prudente ?', 'L’hésitation montre les limites de ce récit sans suffire à tout invalider', ['Toute hésitation prouve un mensonge volontaire', 'Toute émotion garantit l’exactitude de chaque fait'], 'Il faut examiner le statut du récit, les indices et d’autres sources selon la question posée.', 'Évite de transformer un indice local en jugement absolu.'),
      q('Pourquoi le contexte de publication compte-t-il pour une œuvre écrite sous censure ?', 'Il éclaire les contraintes de circulation et de réception du texte', ['Il remplace toute lecture des phrases', 'Il prouve qu’un seul sens secret existe dans chaque mot'], 'Le contexte aide à comprendre les conditions de l’œuvre ; l’interprétation doit rester étayée par le texte.', 'Articule contexte et forme au lieu de supprimer l’un des deux.'),
    ],
  },
  'l-samizdat': {
    1: [
      q('Que désigne le samizdat dans le contexte de la Tchécoslovaquie communiste ?', 'La production et la circulation non officielles de textes hors du circuit autorisé', ['Un prix attribué à tous les livres officiels', 'Une période médiévale de la poésie'], 'Le samizdat permet de faire circuler des textes hors du contrôle éditorial officiel, souvent par copies dactylographiées.', 'Pense au mode de diffusion, pas à un genre littéraire unique.'),
      q('Quelle distinction aide à étudier la littérature tchèque sous le régime communiste ?', 'Circuits officiel, samizdat et exil, avec des relations entre eux', ['Tous les auteurs publiaient librement partout', 'Tout texte non officiel était un poème'], 'Ces circuits décrivent des conditions de publication ; ils peuvent communiquer et évoluer dans le temps.', 'Un circuit de publication n’est pas un style d’écriture.'),
    ],
    2: [
      q('Un roman écrit en Tchécoslovaquie est publié à l’étranger puis circule en copies locales. Quelle conclusion est juste ?', 'Les circuits de l’exil et du samizdat peuvent se rencontrer', ['Une œuvre ne peut appartenir qu’à un seul circuit pour toujours', 'Le lieu de publication détermine automatiquement la langue du livre'], 'La circulation réelle peut relier plusieurs espaces ; il faut distinguer écriture, édition et lecture.', 'Suis le parcours matériel du texte.'),
      q('Des personnages répètent des formules administratives qui ne répondent jamais aux questions. Quel effet peut-on analyser ?', 'Le décalage entre parole officielle et communication réelle', ['La preuve que toutes les répliques sont informatives', 'Le nombre de pages comme seul indice'], 'La répétition et le décalage peuvent produire un comique inquiétant ou une critique du langage vidé de son sens.', 'Observe si une réplique fait avancer l’échange ou le bloque.'),
    ],
    3: [
      q('Un livre publié après 1989 revient sur la période communiste. Quelle question de lecture est la plus solide ?', 'Comment sa date de publication, sa voix et sa composition façonnent-elles le regard sur le passé ?', ['Pourquoi la fin de la censure garantirait-elle la neutralité du récit ?', 'Pourquoi tous les livres après 1989 auraient-ils le même thème ?'], 'La liberté de publication n’abolit ni les perspectives ni les choix narratifs ; les œuvres contemporaines sont diverses.', 'Distingue les événements racontés et le moment où on les raconte.'),
      q('Une lecture critique d’un roman contemporain doit-elle chercher une opinion unique pour toute la littérature tchèque ?', 'Non ; elle confronte les voix et les indices propres à l’œuvre', ['Oui, tous les auteurs d’un pays pensent de la même façon', 'Oui, le pays remplace l’analyse du texte'], 'Littérature, langues, expériences et points de vue restent pluriels ; une œuvre se lit dans sa singularité.', 'Une appartenance nationale n’est pas une interprétation suffisante.'),
    ],
  },
};

export const chapterIds = Object.freeze(Object.keys(bank));
function integer(rng, max) {
  const value = rng();
  if (!Number.isFinite(value) || value < 0 || value >= 1) throw new RangeError('Le hasard doit être compris entre 0 inclus et 1 exclu.');
  return Math.floor(value * max);
}
export function generate(chapterId, difficulty, rng = Math.random) {
  if (!Object.hasOwn(bank, chapterId)) throw new RangeError('Chapitre de littérature inconnu.');
  if (![1, 2, 3].includes(difficulty)) throw new RangeError('Choisis une difficulté de 1 à 3.');
  if (typeof rng !== 'function') throw new TypeError('Le générateur aléatoire doit être une fonction.');
  const item = structuredClone(bank[chapterId][difficulty][integer(rng, bank[chapterId][difficulty].length)]);
  for (let i = item.choices.length - 1; i > 0; i--) {
    const j = integer(rng, i + 1); [item.choices[i], item.choices[j]] = [item.choices[j], item.choices[i]];
  }
  return { kind: 'choice', difficulty, ...item };
}
