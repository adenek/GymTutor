/** Local biology questions. Banks are finite: repeating a question never creates new evidence. */
const q = (question, answer, wrong1, wrong2, explanation) => ({
  kind: 'choice', question, answer, choices: [answer, wrong1, wrong2],
  hints: ['Repère le mécanisme biologique décrit, puis élimine une proposition incompatible.', 'Relie ta réponse à une observation ou à une fonction, pas seulement à un mot du cours.'],
  solution: [explanation],
});

const banks = {
  'b-cellules': [
    [
      q('Quelle structure délimite toute cellule vivante ?', 'La membrane plasmique', 'Un chloroplaste', 'Un noyau', 'La membrane sépare le milieu intérieur de la cellule de son environnement ; noyau et chloroplastes ne sont pas universels.'),
      q('Quelle structure fabrique les protéines dans une cellule ?', 'Le ribosome', 'La paroi seule', 'Le chromosome seul', 'Le ribosome assemble les acides aminés à partir de l’information portée par un ARN messager.'),
      q('Une cellule bactérienne possède-t-elle normalement un noyau entouré d’une membrane ?', 'Non, son ADN est dans une région du cytoplasme', 'Oui, comme une cellule végétale', 'Non, car elle ne possède aucun ADN', 'Les bactéries sont procaryotes : leur ADN n’est pas enfermé dans un noyau membranaire.'),
    ],
    [
      q('Une cellule de feuille verte possède noyau, paroi et chloroplastes. Quelle classification convient ?', 'Une cellule végétale eucaryote', 'Une bactérie sans noyau', 'Un virus', 'Le noyau identifie une cellule eucaryote ; paroi et chloroplastes correspondent ici à une cellule végétale photosynthétique.'),
      q('Une cellule animale consomme du dioxygène pour produire une grande partie de son ATP. Quel organite intervient principalement ?', 'La mitochondrie', 'Le chloroplaste', 'La paroi cellulosique', 'Les mitochondries participent à la respiration aérobie ; elles ne créent pas de matière ou d’énergie à partir de rien.'),
      q('Une cellule racinaire vivante ne contient aucun chloroplaste. Est-ce incompatible avec son origine végétale ?', 'Non : toutes les cellules végétales ne sont pas photosynthétiques', 'Oui : chaque cellule végétale doit être verte', 'Oui : elle est donc nécessairement animale', 'Les cellules spécialisées des racines possèdent notamment paroi et membrane, mais ne réalisent généralement pas la photosynthèse.'),
    ],
    [
      q('Deux images montrent des cellules de même taille, mais l’une est plus agrandie. Que faut-il comparer pour estimer leur taille réelle ?', 'Les barres d’échelle de chaque image', 'Seulement la taille affichée à l’écran', 'Seulement leur couleur', 'Le grossissement change la taille de l’image : la barre d’échelle relie la longueur affichée à la longueur réelle.'),
      q('Des cellules placées dans un milieu très concentré en solutés perdent de l’eau. Quelle explication convient ?', 'L’eau traverse la membrane par osmose vers le milieu le moins riche en eau disponible', 'La paroi transforme l’eau en sucre', 'Les chromosomes pompent toute l’eau', 'L’osmose est un déplacement net d’eau à travers une membrane sélectivement perméable ; les concentrations des milieux comptent.'),
      q('Une substance bloque la synthèse des protéines. Pourquoi plusieurs fonctions cellulaires peuvent-elles être perturbées ?', 'De nombreuses enzymes et structures cellulaires sont des protéines', 'Toutes les molécules de la cellule sont de l’ADN', 'La membrane disparaît toujours immédiatement', 'Les protéines remplissent des fonctions variées ; un blocage de leur fabrication peut affecter plusieurs mécanismes sans imposer un effet immédiat unique.'),
    ],
  ],
  'b-microorganismes': [
    [
      q('Quel énoncé décrit un virus ?', 'Un agent qui se multiplie en utilisant une cellule hôte', 'Une petite cellule possédant toujours un noyau', 'Une bactérie capable de photosynthèse', 'Un virus dépend de la machinerie d’une cellule hôte pour produire de nouveaux virus.'),
      q('La levure de boulanger est principalement classée parmi quels organismes ?', 'Les champignons', 'Les plantes à fleurs', 'Les virus', 'Les levures sont des champignons unicellulaires eucaryotes.'),
      q('Les bactéries sont-elles toutes pathogènes ?', 'Non, beaucoup ont des rôles utiles ou neutres dans un contexte donné', 'Oui, toute bactérie provoque une maladie', 'Non, car aucune ne peut provoquer une maladie', 'Certaines bactéries provoquent des maladies ; d’autres participent aux cycles de la matière ou vivent dans des microbiotes.'),
    ],
    [
      q('Pourquoi un antibiotique ciblant une structure bactérienne n’agit-il pas directement sur un virus ?', 'Le virus ne possède pas cette cible bactérienne', 'Le virus possède une paroi plus épaisse', 'Le virus devient automatiquement une bactérie', 'L’efficacité dépend d’une cible précise ; les structures et le cycle d’un virus diffèrent de ceux d’une bactérie.'),
      q('Quel rôle des microorganismes explique une partie du recyclage de la matière dans un sol ?', 'La décomposition de matière organique', 'La création de carbone à partir du néant', 'L’arrêt de tout échange minéral', 'Bactéries et champignons décomposeurs transforment la matière organique et libèrent des éléments réutilisables.'),
      q('Pourquoi les conditions de température peuvent-elles modifier la vitesse d’une fermentation par des levures ?', 'Elles modifient l’activité des cellules et de leurs enzymes', 'Elles changent nécessairement la levure en virus', 'Elles suppriment la conservation de la matière', 'Les réactions biologiques dépendent de conditions de fonctionnement ; une température trop élevée peut endommager les cellules.'),
    ],
    [
      q('Après un traitement, des bactéries résistantes deviennent plus fréquentes. Quelle interprétation est correcte ?', 'Le traitement peut sélectionner des variants résistants déjà présents ou apparus par mutation', 'Chaque bactérie choisit volontairement de devenir résistante', 'La résistance prouve que les virus ont disparu', 'Les variations ne sont pas produites pour répondre à un besoin ; l’environnement change la survie et la reproduction relatives des variants.'),
      q('Deux cultures identiques diffèrent seulement par la température. Pourquoi garder la même durée et le même milieu nutritif ?', 'Pour isoler l’effet de la température', 'Pour assurer que les deux résultats seront identiques', 'Pour empêcher tout raisonnement causal', 'Un protocole comparatif fait varier le facteur étudié et maintient autant que possible les autres conditions.'),
      q('Une souche bactérienne pousse dans un milieu sans dioxygène. Que peut-on conclure de cette observation seule ?', 'Elle peut se développer dans ces conditions ; son métabolisme précis reste à étudier', 'Toutes les bactéries sont incapables d’utiliser du dioxygène', 'Cette souche réalise obligatoirement la photosynthèse', 'La croissance observée établit une capacité dans les conditions testées ; elle ne démontre pas à elle seule toute la voie métabolique.'),
    ],
  ],
  'b-plantes': [
    [
      q('Quelle partie d’une plante absorbe principalement l’eau et les ions minéraux du sol ?', 'Les racines, notamment leurs zones absorbantes', 'Les pétales uniquement', 'Les graines uniquement', 'Les racines assurent l’absorption de l’eau et des ions ; les organes ont des fonctions complémentaires.'),
      q('Quel gaz apporte le carbone utilisé pour fabriquer des sucres par photosynthèse ?', 'Le dioxyde de carbone', 'Le diazote atmosphérique directement', 'Le dioxygène', 'Le carbone des sucres photosynthétiques provient du CO₂ fixé par les cellules photosynthétiques.'),
      q('Chez une plante à fleurs, qu’est-ce que la pollinisation ?', 'Le transfert du pollen vers une structure réceptrice de la fleur', 'La fusion des deux gamètes elle-même', 'La germination de toute graine', 'La pollinisation précède la fécondation ; il faut distinguer transport du pollen et fusion des gamètes.'),
    ],
    [
      q('Une plante verte placée dans l’obscurité continue-t-elle à respirer ?', 'Oui, ses cellules vivantes peuvent continuer à respirer', 'Non, respiration et photosynthèse sont la même réaction', 'Non, les plantes ne respirent jamais', 'La respiration fournit de l’ATP à partir de molécules organiques ; elle n’exige pas directement la lumière.'),
      q('En période sèche, fermer des stomates peut avoir quel effet immédiat ?', 'Réduire la perte d’eau mais limiter aussi l’entrée de CO₂', 'Augmenter toujours l’entrée de CO₂ sans perte d’eau', 'Transformer les feuilles en racines', 'Les stomates participent aux échanges gazeux ; leur fermeture crée un compromis entre conservation d’eau et approvisionnement en CO₂.'),
      q('Pourquoi une graine peut-elle germer avant que ses premières feuilles réalisent assez de photosynthèse ?', 'Elle utilise des réserves de matière organique', 'Elle crée du carbone à partir de l’eau seule', 'Elle n’a besoin d’aucune énergie', 'L’embryon mobilise des réserves et respire ; les nouvelles feuilles deviennent ensuite une source de matière organique.'),
    ],
    [
      q('On compare deux plantes identiques : l’une reçoit eau, lumière et CO₂, l’autre manque de CO₂. Quel facteur est testé ?', 'La disponibilité du CO₂', 'Le type de racine et la température à la fois', 'La présence d’un noyau', 'La comparaison isole ici l’apport de CO₂, si les autres conditions sont effectivement identiques.'),
      q('Une feuille éclairée absorbe globalement du CO₂. Peut-on conclure que la respiration y est arrêtée ?', 'Non, la photosynthèse peut dépasser la respiration sans la supprimer', 'Oui, aucun échange n’est simultané', 'Oui, les mitochondries sont détruites par la lumière', 'Le bilan net est la différence entre plusieurs processus ; une absorption nette de CO₂ ne signifie pas absence de respiration.'),
      q('Une plante pousse moins malgré davantage de lumière ; l’eau et les nutriments manquent. Quelle notion aide à comprendre ?', 'Un autre facteur peut limiter la croissance', 'La lumière crée automatiquement tous les éléments minéraux', 'La croissance est indépendante du milieu', 'Augmenter un facteur n’accélère pas nécessairement un processus si un autre facteur essentiel est limitant.'),
    ],
  ],
  'b-animaux': [
    [
      q('Quel caractère définit un vertébré parmi ces propositions ?', 'La présence d’une colonne vertébrale', 'La capacité à voler', 'La vie uniquement sur terre', 'Les vertébrés possèdent une colonne vertébrale ; leur locomotion et leur milieu peuvent varier.'),
      q('Une abeille adulte possède six pattes et trois grandes régions corporelles. À quel groupe appartient-elle ?', 'Les insectes', 'Les arachnides', 'Les mollusques', 'Les insectes adultes portent trois paires de pattes sur le thorax ; les arachnides en ont généralement quatre paires.'),
      q('Une baleine allaite son petit et respire avec des poumons. À quel groupe appartient-elle ?', 'Les mammifères', 'Les poissons cartilagineux', 'Les insectes', 'Le milieu aquatique ne détermine pas à lui seul la parenté : la baleine est un mammifère.'),
    ],
    [
      q('Pourquoi regrouper chauves-souris et oiseaux uniquement parce qu’ils volent serait-il trompeur ?', 'Une fonction similaire ne suffit pas à établir une parenté proche', 'Tous les animaux volants sont des insectes', 'Le vol exclut tout ancêtre commun', 'La classification utilise des caractères hérités et la parenté ; des adaptations similaires peuvent apparaître dans des lignées différentes.'),
      q('Un têtard vit dans l’eau puis un adulte possède des poumons. Quel processus est illustré ?', 'Une métamorphose au cours du développement', 'Une transformation de l’individu en une autre espèce', 'Une sélection naturelle au cours d’une seule journée', 'La métamorphose change la forme et le fonctionnement au cours du cycle de vie du même organisme.'),
      q('Quel caractère distingue la respiration d’un poisson osseux de celle d’un dauphin ?', 'Le poisson utilise des branchies ; le dauphin des poumons', 'Les deux extraient toujours l’oxygène de l’eau avec des branchies', 'Le dauphin ne consomme pas de dioxygène', 'Le dauphin doit atteindre l’air pour ventiler ses poumons ; le poisson échange normalement les gaz par des branchies.'),
    ],
    [
      q('Deux espèces partagent plusieurs caractères dérivés rares et des séquences d’ADN proches. Que soutiennent ces indices ?', 'Une parenté évolutive relativement proche', 'Une identité parfaite entre tous leurs individus', 'L’absence de tout ancêtre commun', 'Plusieurs indices indépendants et concordants permettent de proposer une relation de parenté, sans confondre parenté et identité.'),
      q('Un animal possède des ailes, six pattes et un exosquelette. Quel caractère est le plus utile pour le distinguer d’un oiseau ?', 'Les trois paires de pattes articulées', 'La capacité à voler', 'Le fait de consommer de l’énergie', 'Le nombre et l’organisation des pattes apportent ici un caractère discriminant ; vol et consommation d’énergie sont partagés par d’autres groupes.'),
      q('Pourquoi une clé de détermination doit-elle proposer des caractères observables et non des préférences de l’observateur ?', 'Pour permettre une identification reproductible', 'Pour remplacer toutes les observations par une opinion', 'Pour prouver que les espèces ne changent jamais', 'Des choix fondés sur des caractères vérifiables rendent le raisonnement contrôlable par un autre observateur.'),
    ],
  ],
  'b-corps': [
    [
      q('Où les échanges entre l’air alvéolaire et le sang ont-ils principalement lieu ?', 'Au niveau des alvéoles pulmonaires', 'Dans l’œsophage', 'Dans la vessie', 'Les alvéoles offrent une grande surface d’échange à faible distance des capillaires.'),
      q('Quel organe propulse le sang dans les vaisseaux ?', 'Le cœur', 'L’estomac', 'La trachée', 'Les contractions du cœur mettent le sang en mouvement dans les circuits de la circulation.'),
      q('Quel organe absorbe une grande partie des nutriments issus de la digestion ?', 'L’intestin grêle', 'Le poumon', 'La vessie', 'La paroi de l’intestin grêle comporte une grande surface adaptée au passage de nutriments vers les milieux intérieurs.'),
    ],
    [
      q('Pourquoi la respiration cellulaire exige-t-elle une coordination entre circulation et ventilation chez l’être humain ?', 'L’air apporte le dioxygène que le sang distribue aux tissus', 'Le sang transforme directement l’air en os', 'La ventilation remplace toute circulation', 'Les systèmes se complètent : échanges pulmonaires, transport sanguin et consommation cellulaire.'),
      q('Pourquoi digérer de grosses molécules alimentaires avant de les absorber ?', 'Les transformer en molécules pouvant franchir la paroi intestinale', 'Créer les atomes qui manquaient dans l’aliment', 'Éviter tout recours à des enzymes', 'Les enzymes digestives coupent certaines grosses molécules ; les produits absorbables peuvent ensuite traverser la paroi.'),
      q('Les reins filtrent le sang et ajustent l’urine. Quel rôle cela illustre-t-il ?', 'L’élimination de déchets et la régulation de l’eau et des ions', 'La fabrication de l’air inspiré', 'La digestion initiale des protéines', 'La fonction rénale contribue au maintien de la composition du milieu intérieur.'),
    ],
    [
      q('Pendant un effort, les muscles consomment davantage de dioxygène. Quelle réponse coordonnée est cohérente ?', 'Une augmentation adaptée de la ventilation et du débit cardiaque', 'L’arrêt complet de la circulation musculaire', 'Le remplacement de toutes les cellules musculaires par de l’air', 'Les apports et les échanges peuvent augmenter pour répondre à une demande métabolique accrue.'),
      q('Une mesure de fréquence cardiaque est plus élevée après effort qu’avant. Que démontre cette comparaison seule ?', 'Une variation associée à l’effort dans cette mesure', 'Un diagnostic médical certain', 'La même fréquence chez tous les élèves', 'Une observation ponctuelle ne suffit ni à un diagnostic ni à une généralisation ; il faut considérer conditions et répétitions.'),
      q('Pourquoi une paroi alvéolaire mince et de nombreux capillaires favorisent-ils les échanges gazeux ?', 'Ils réduisent la distance de diffusion et maintiennent des échanges avec le sang', 'Ils empêchent tout contact entre air et sang à travers la paroi', 'Ils transforment automatiquement le CO₂ en O₂', 'Les gaz diffusent à travers une barrière fine selon leurs gradients ; les capillaires renouvellent le sang à proximité.'),
    ],
  ],
  'b-ecologie': [
    [
      q('Dans prairie → lapin → renard, quel organisme est un producteur primaire ?', 'L’herbe de la prairie', 'Le lapin', 'Le renard', 'Une plante photosynthétique produit de la matière organique à partir de matière minérale grâce à une source d’énergie lumineuse.'),
      q('Que désigne une population en écologie ?', 'Les individus d’une même espèce dans un espace et un temps donnés', 'Tous les êtres vivants de toute la planète sans distinction', 'Uniquement les éléments non vivants d’un lac', 'Une population est définie par l’espèce, le lieu et le moment étudiés.'),
      q('Quels éléments appartiennent au milieu non vivant d’un écosystème ?', 'L’eau, la lumière et la température', 'Uniquement les champignons', 'Uniquement les prédateurs', 'Les facteurs abiotiques constituent les composantes physiques et chimiques du milieu.'),
    ],
    [
      q('Une flèche va de la graine vers le mulot dans un réseau alimentaire. Que représente-t-elle ici ?', 'Un transfert de matière et d’énergie de la nourriture vers son consommateur', 'Le désir de la graine de devenir un mulot', 'Le sens obligatoire du déplacement du mulot', 'Avec cette convention, la flèche indique qui est consommé et vers quel consommateur passent matière et énergie.'),
      q('Pourquoi les décomposeurs sont-ils essentiels au fonctionnement d’un écosystème ?', 'Ils contribuent au recyclage des éléments de la matière organique', 'Ils recyclent intégralement l’énergie sans pertes', 'Ils remplacent toute source d’énergie extérieure', 'La matière peut être recyclée ; l’énergie se transfère et se dissipe notamment sous forme de chaleur.'),
      q('Deux espèces exploitent la même ressource limitée. Quelle interaction peut apparaître ?', 'Une compétition', 'Une coopération nécessaire dans tous les cas', 'Une disparition immédiate et certaine des deux espèces', 'Le partage d’une ressource limitée peut diminuer l’accès de chacune à cette ressource ; l’issue dépend du contexte.'),
    ],
    [
      q('Après le retrait d’un prédateur, des herbivores augmentent et les plantes diminuent. Quelle hypothèse ces observations soutiennent-elles ?', 'Un effet indirect du prédateur sur les plantes via les herbivores', 'Une preuve que les plantes n’ont jamais besoin d’eau', 'La création de matière par le prédateur', 'Les interactions d’un réseau permettent des effets indirects ; il faut encore comparer d’autres facteurs avant de conclure à une cause unique.'),
      q('Un relevé trouve 4 espèces sur une parcelle et 8 sur une autre, avec le même effort d’échantillonnage. Quel indicateur compare-t-on directement ?', 'La richesse spécifique observée', 'Toute la biodiversité génétique avec certitude', 'Le nombre total d’atomes de carbone', 'Le nombre d’espèces renseigne une composante de la biodiversité ; il ne mesure pas à lui seul sa diversité génétique ou fonctionnelle.'),
      q('Pourquoi répéter des quadrats à plusieurs endroits plutôt que compter dans un seul carré ?', 'Pour mieux représenter l’hétérogénéité du milieu et estimer la variabilité', 'Pour rendre inutile toute mesure de surface', 'Pour garantir un nombre identique d’individus partout', 'Des répétitions adaptées permettent de distinguer une moyenne de la dispersion des observations.'),
    ],
  ],
  'b-metabolisme': [
    [
      q('Quel rôle joue une enzyme ?', 'Accélérer une réaction en abaissant son énergie d’activation', 'Créer les atomes des réactifs', 'Être consommée obligatoirement à chaque réaction', 'Une enzyme est un catalyseur biologique ; elle n’annule ni les bilans de matière ni les contraintes énergétiques.'),
      q('Quelle molécule participe directement à de nombreux transferts d’énergie utilisable dans la cellule ?', 'L’ATP', 'L’ADN comme combustible universel', 'Le dioxyde de carbone comme seule source d’énergie', 'L’ATP couple des transformations et des travaux cellulaires ; il ne constitue pas une réserve d’énergie illimitée.'),
      q('La respiration aérobie transfère l’énergie de quelles molécules vers des formes utilisables par la cellule ?', 'Des molécules organiques oxydées', 'Des noyaux atomiques fusionnés dans le cytoplasme', 'De la lumière uniquement, chez tout animal', 'L’oxydation de substrats organiques permet notamment la production d’ATP dans la respiration aérobie.'),
    ],
    [
      q('Une enzyme perd son activité après un chauffage important. Quelle explication est plausible ?', 'Sa structure peut avoir été modifiée, perturbant son site actif', 'Elle a créé une nouvelle loi de conservation', 'Elle ne possède nécessairement aucun atome', 'Une température excessive peut dénaturer une protéine et modifier ses interactions avec le substrat.'),
      q('Une cellule végétale photosynthétique a-t-elle aussi besoin de respiration cellulaire ?', 'Oui, elle transforme aussi l’énergie de molécules organiques pour ses activités', 'Non, les cellules végétales n’utilisent jamais d’ATP', 'Non, les mitochondries sont réservées aux animaux', 'Photosynthèse et respiration correspondent à des processus distincts ; les cellules végétales peuvent réaliser les deux.'),
      q('Pourquoi augmenter sans limite la concentration en substrat n’accélère-t-il pas toujours une réaction enzymatique ?', 'Le nombre de sites actifs disponibles peut devenir limitant', 'La matière cesse d’être conservée', 'Une enzyme possède nécessairement une activité infinie', 'Quand les enzymes disponibles sont saturées, ajouter davantage de substrat ne produit plus la même augmentation de vitesse.'),
    ],
    [
      q('Pour comparer une enzyme à pH 5 et à pH 7, quelle condition faut-il maintenir identique ?', 'La température, les quantités d’enzyme et de substrat, ainsi que la durée', 'Le pH uniquement', 'Aucune condition : les résultats sont toujours comparables', 'Un protocole contrôlé isole l’effet du pH en maîtrisant les autres variables pertinentes.'),
      q('Un inhibiteur diminue une activité enzymatique sans détruire les cellules. Que peut-on conclure ?', 'Une étape catalysée est perturbée, mais l’effet global reste à mesurer', 'Toutes les réactions cellulaires sont forcément arrêtées', 'L’ATP devient une molécule héréditaire', 'Une perturbation ciblée peut affecter une voie ; son importance pour la cellule dépend des autres voies et des conditions.'),
      q('Une culture consomme du dioxygène dans l’obscurité. Pourquoi ce résultat ne suffit-il pas à mesurer sa photosynthèse brute ?', 'La consommation renseigne la respiration ; la photosynthèse dépend aussi de mesures à la lumière', 'La respiration produit nécessairement de la lumière', 'Toute consommation de dioxygène prouve une photosynthèse', 'Il faut distinguer flux respiratoire, flux photosynthétique et bilan net des échanges.'),
    ],
  ],
  'b-division': [
    [
      q('Quel processus produit normalement deux cellules filles au même nombre de chromosomes que la cellule initiale ?', 'La mitose suivie de la division cellulaire', 'La méiose complète', 'La fécondation', 'La mitose répartit les chromatides copiées entre deux noyaux ; la division cellulaire sépare ensuite les cellules filles.'),
      q('Quel événement précède normalement une mitose ?', 'La réplication de l’ADN', 'La fusion de deux gamètes', 'La disparition de tout l’ADN', 'La copie de l’ADN pendant la phase S fournit les chromatides qui seront séparées.'),
      q('Quel processus réduit de moitié le nombre de lots de chromosomes lors de la formation de cellules haploïdes ?', 'La méiose', 'La mitose seule', 'La digestion', 'La méiose associe une réplication à deux divisions et sépare les chromosomes homologues puis les chromatides.'),
    ],
    [
      q('Après réplication de l’ADN mais avant séparation des chromatides, le nombre de chromosomes d’un noyau change-t-il ?', 'Non, chaque chromosome est copié en deux chromatides', 'Oui, il est toujours divisé par deux', 'Oui, il devient nul', 'On compte ici les chromosomes par leurs centromères : l’ADN double, mais le nombre de chromosomes reste le même avant séparation.'),
      q('Dans une méiose normale, que sépare d’abord la première division ?', 'Les chromosomes homologues', 'Les nucléotides de chaque brin un par un', 'Les organes du futur individu', 'La première division sépare les homologues ; les chromatides sœurs sont normalement séparées lors de la seconde.'),
      q('Pourquoi la fécondation rétablit-elle normalement la diploïdie ?', 'Elle réunit deux lots haploïdes de chromosomes', 'Elle élimine tout chromosome parental', 'Elle remplace la méiose par une photosynthèse', 'L’union de deux gamètes haploïdes apporte un lot de chaque parent au zygote.'),
    ],
    [
      q('Dans un schéma, une division sépare les chromosomes homologues tandis que les chromatides restent réunies. Quelle étape est représentée ?', 'La première division de méiose', 'Une réplication de l’ADN', 'La traduction d’un ARN', 'La conservation des chromatides sœurs avec séparation des homologues identifie la première division méiotique.'),
      q('Pourquoi une erreur de séparation des chromosomes peut-elle modifier le nombre de chromosomes d’un gamète ?', 'Un gamète peut recevoir les deux homologues ou aucun pour la paire concernée', 'Tout chromosome devient automatiquement une protéine', 'La membrane fabrique le chromosome manquant à coup sûr', 'Une non-disjonction produit une répartition inégale ; elle ne doit pas être confondue avec une mutation ponctuelle.'),
      q('Deux cellules filles ont la même quantité d’ADN que la cellule initiale avant réplication. Peut-on identifier une mitose grâce à cette seule quantité ?', 'Non : il faut aussi préciser les lots de chromosomes et le contexte de division', 'Oui, la quantité d’ADN suffit toujours à identifier toute division', 'Oui, cela démontre une fécondation', 'Quantité d’ADN et nombre de lots sont liés mais distincts ; une interprétation exige de connaître les étapes comparées.'),
    ],
  ],
  'b-genetique': [
    [
      q('Que désigne un allèle ?', 'Une version d’un même gène', 'Un organe qui produit tous les gamètes', 'Un lot complet d’espèces', 'Les allèles sont des variantes d’une séquence à un même locus ; un organisme diploïde possède généralement deux copies à ce locus.'),
      q('Un individu de génotype Aa est appelé comment pour ce locus ?', 'Hétérozygote', 'Homozygote', 'Dépourvu d’ADN', 'Le génotype Aa comporte deux allèles différents au même locus.'),
      q('Que décrit le phénotype ?', 'Des caractères observables résultant notamment du génotype et du milieu', 'Uniquement la liste de tous les nucléotides', 'Le seul nombre d’espèces d’un écosystème', 'Le phénotype dépend des interactions entre information génétique, fonctionnement et environnement.'),
    ],
    [
      q('Pour un locus autosomique dans un modèle mendélien simple, quels allèles un parent Aa peut-il transmettre dans ses gamètes ?', 'A ou a', 'Uniquement Aa ensemble à chaque gamète', 'Toujours A seulement', 'La ségrégation sépare les deux allèles ; chaque gamète reçoit un allèle pour ce locus.'),
      q('Dans un modèle à dominance complète, quels génotypes expriment le caractère dominant ?', 'AA et Aa', 'Aa et aa seulement', 'aa seulement', 'Une copie de l’allèle dominant suffit dans ce modèle ; cela ne signifie ni qu’il est plus fréquent ni qu’il est avantageux.'),
      q('Un caractère est influencé par plusieurs gènes et le milieu. Peut-on appliquer automatiquement un rapport 3:1 ?', 'Non, ce rapport exige un modèle mendélien précis', 'Oui, tout caractère humain suit exactement 3:1', 'Oui, la taille et la masse sont toujours monogéniques', 'Le rapport 3:1 décrit un croisement précis avec des hypothèses ; il ne constitue pas une règle générale de tous les caractères.'),
    ],
    [
      q('Deux parents Aa ont un premier descendant aa. Le prochain descendant a-t-il une probabilité nécessairement différente d’être aa ?', 'Non, chaque fécondation a la même probabilité de 1/4 dans ce modèle', 'Oui, elle devient nulle pour compenser', 'Oui, elle devient forcément 1', 'Dans le modèle mendélien indépendant, les résultats précédents ne changent pas les probabilités du croisement suivant.'),
      q('Une mutation apparaît dans une cellule de peau. Sera-t-elle nécessairement transmise à la descendance sexuée ?', 'Non, une mutation somatique n’atteint pas automatiquement les cellules à l’origine des gamètes', 'Oui, toute mutation est transmise à tous les descendants', 'Oui, elle remplace immédiatement tous les chromosomes', 'L’hérédité sexuée dépend des gamètes ; il faut distinguer lignée somatique et lignée germinale.'),
      q('Deux gènes sont proches sur le même chromosome. Pourquoi ne faut-il pas supposer leur assortiment indépendant sans examen ?', 'La liaison génétique peut rendre certaines associations plus fréquentes', 'Ils ne peuvent jamais subir de recombinaison', 'Ils doivent coder exactement le même caractère', 'La liaison et la recombinaison influencent les proportions des gamètes ; la proximité ne signifie pas absence absolue de recombinaison.'),
    ],
  ],
  'b-evolution': [
    [
      q('À quelle échelle décrit-on l’évolution biologique entre générations ?', 'À l’échelle des populations et de leurs caractères héréditaires', 'Seulement le changement de taille d’un individu au cours d’une journée', 'Uniquement la volonté individuelle', 'L’évolution implique des changements héréditaires dans les populations au fil des générations ; la croissance individuelle est un autre processus.'),
      q('Quel énoncé convient à la sélection naturelle ?', 'Des différences héréditaires peuvent modifier le succès de reproduction selon le milieu', 'Les organismes choisissent les mutations dont ils ont besoin', 'Tous les caractères utiles apparaissent immédiatement', 'La sélection agit sur une variation présente ; son résultat dépend des conditions et de la reproduction.'),
      q('Pourquoi deux espèces peuvent-elles partager des caractères similaires hérités ?', 'Elles peuvent les avoir reçus d’un ancêtre commun', 'Elles sont nécessairement le même individu', 'Elles ont nécessairement vécu exactement au même moment', 'La parenté s’explique par une histoire de descendance ; similitude et contexte doivent être examinés ensemble.'),
    ],
    [
      q('Sur une île, une tempête élimine au hasard de nombreux individus. Quel mécanisme peut modifier les fréquences alléliques ?', 'La dérive génétique', 'Une adaptation volontaire de chaque survivant', 'Une reproduction impossible de tous les survivants', 'Un changement aléatoire de l’échantillon reproducteur peut faire varier des fréquences, surtout dans une petite population.'),
      q('Des insectes sombres survivent mieux sur un support sombre et transmettent plus souvent leur coloration. Quel mécanisme est illustré ?', 'Une sélection naturelle liée au milieu', 'Une coloration choisie volontairement par chaque insecte', 'L’absence de toute variation héréditaire', 'Le succès différentiel de variants héréditaires peut modifier leurs fréquences entre générations.'),
      q('Pourquoi une mutation ne doit-elle pas être qualifiée d’utile sans préciser le contexte ?', 'Son effet dépend du milieu et du fonctionnement de l’organisme', 'Toute mutation est toujours bénéfique', 'Toute mutation provoque la disparition immédiate de l’espèce', 'Les mutations peuvent être neutres, défavorables ou favorables selon le contexte ; l’effet n’est pas fixé par un besoin.'),
    ],
    [
      q('Deux populations isolées ne se reproduisent plus entre elles après de nombreuses générations. Quelle hypothèse étudier ?', 'Une divergence pouvant contribuer à la spéciation', 'La preuve d’un changement volontaire de tous les individus', 'Une mitose à l’échelle du continent', 'L’isolement et l’accumulation de différences peuvent mener à une isolation reproductive ; la définition et les indices demandent à être précisés.'),
      q('Une hausse d’un allèle avantageux et une baisse aléatoire d’un autre sont observées. Sélection et dérive peuvent-elles agir ensemble ?', 'Oui, plusieurs mécanismes peuvent agir dans une même population', 'Non, une population ne peut connaître qu’un mécanisme pour toujours', 'Non, toute variation est une erreur de mesure', 'Les mécanismes ne s’excluent pas ; leur importance relative dépend notamment des effets sur la reproduction et de l’effectif.'),
      q('Dans un arbre de parenté, deux espèces ont un ancêtre commun plus récent entre elles qu’avec une troisième. Que signifie ce nœud ?', 'Elles sont plus proches parentes entre elles dans l’hypothèse représentée', 'L’une des deux espèces actuelles est obligatoirement la mère de l’autre', 'La troisième espèce est moins évoluée', 'Un arbre représente des relations de descendance ; il n’établit pas une échelle universelle de progrès des espèces actuelles.'),
    ],
  ],
  'b-regulation': [
    [
      q('Que désigne l’homéostasie ?', 'Le maintien dynamique de conditions internes dans des limites compatibles avec le fonctionnement', 'Une immobilité absolue de toutes les valeurs internes', 'La disparition de toute réponse au milieu', 'Les variables internes fluctuent mais sont régulées ; maintien ne signifie pas valeur rigoureusement constante.'),
      q('Quel messager est transporté par le sang vers des cellules cibles dotées de récepteurs appropriés ?', 'Une hormone', 'Un influx nerveux circulant librement dans le plasma', 'Un chromosome isolé', 'Une hormone agit via des récepteurs ; sa présence dans le sang ne suffit pas à faire répondre toutes les cellules de la même façon.'),
      q('Quel élément transmet principalement un message nerveux vers d’autres cellules ?', 'Un neurone et ses connexions', 'Un globule rouge fabriquant du pollen', 'Un stomate humain', 'Les neurones transmettent des signaux électriques le long de leur membrane et communiquent notamment par des synapses.'),
    ],
    [
      q('Une augmentation d’une variable déclenche une réponse qui la fait redescendre. Quel type de régulation est décrit ?', 'Un rétrocontrôle négatif', 'Une amplification obligatoire sans limite', 'Une absence complète de régulation', 'Le rétrocontrôle négatif s’oppose à une variation ; négatif décrit le sens de l’effet, pas sa valeur morale.'),
      q('Pourquoi une même hormone peut-elle avoir des effets différents dans deux tissus ?', 'Les récepteurs et les mécanismes cellulaires peuvent différer', 'La circulation sanguine s’arrête toujours entre les tissus', 'Les hormones sont toutes des cellules entières', 'La réponse dépend du récepteur et du contexte de la cellule cible, pas du seul nom du messager.'),
      q('Après un repas, une hausse de la glycémie stimule la sécrétion d’insuline. Quel effet général contribue à son retour vers la plage habituelle ?', 'Favoriser l’utilisation et le stockage du glucose dans des tissus cibles', 'Transformer le glucose directement en dioxygène dans le sang', 'Détruire obligatoirement tous les globules rouges', 'L’insuline participe à une régulation coordonnée ; cette description scolaire n’est pas un conseil de traitement.'),
    ],
    [
      q('Pour interpréter une boucle de régulation, quel ordre de raisonnement est le plus utile ?', 'Variable mesurée → détection → message → effecteur → effet sur la variable', 'Nom de l’organe → opinion → conclusion sans mesure', 'Résultat souhaité → suppression de toutes les données', 'Identifier la variable et le sens des effets permet de vérifier si la boucle corrige ou amplifie la perturbation.'),
      q('Une concentration hormonale varie au cours du temps. Pourquoi un prélèvement unique est-il limité pour décrire toute la régulation ?', 'Il ne renseigne qu’un moment dans un système dynamique', 'Toute mesure biologique est inutile', 'Les hormones n’agissent jamais sur les cellules', 'Une série temporelle et son contexte apportent des informations qu’une mesure isolée ne peut pas fournir.'),
      q('Un signal atteint un tissu dont le récepteur fonctionnel manque. Quelle hypothèse convient à une réponse faible ?', 'La réception du message peut être perturbée même si le messager est présent', 'La présence du signal garantit toujours une réponse maximale', 'Le tissu doit nécessairement être une bactérie', 'Un mécanisme de communication exige à la fois le signal, sa réception et une voie de réponse fonctionnelle.'),
    ],
  ],
  'b-reproduction': [
    [
      q('Quel événement forme un zygote dans la reproduction sexuée ?', 'La fusion de deux gamètes', 'La division d’un ribosome', 'La digestion d’une protéine', 'La fécondation réunit les apports de deux gamètes et forme une première cellule du nouvel organisme.'),
      q('Quel énoncé distingue reproduction et croissance ?', 'La reproduction produit de nouveaux organismes ; la croissance augmente la taille ou la masse d’un organisme', 'Ce sont toujours deux mots pour la même mesure', 'La croissance produit obligatoirement une nouvelle espèce', 'Ces processus peuvent être liés, mais leur définition et leur échelle ne sont pas identiques.'),
      q('Dans une reproduction asexuée par division, combien de parents sont directement nécessaires ?', 'Un seul', 'Toujours deux', 'Aucun organisme initial', 'La reproduction asexuée ne repose pas sur l’union de deux gamètes ; elle peut partir d’un seul organisme.'),
    ],
    [
      q('Pourquoi la reproduction sexuée peut-elle créer de nouvelles combinaisons d’allèles ?', 'La méiose et la fécondation recombinent les apports génétiques', 'Elle crée systématiquement tous les gènes à partir de rien', 'Elle empêche toutes les mutations', 'L’assortiment des chromosomes, la recombinaison et la rencontre des gamètes contribuent à de nouvelles combinaisons.'),
      q('Lors du développement embryonnaire, des cellules ayant un génome très proche deviennent différentes. Quelle explication est pertinente ?', 'Elles n’expriment pas nécessairement les mêmes gènes de la même façon', 'Chaque cellule doit perdre tout son ADN', 'Les protéines n’ont aucune fonction dans le développement', 'La différenciation repose notamment sur des programmes d’expression génétique et des interactions cellulaires.'),
      q('La pollinisation et la fécondation d’une plante à fleurs sont-elles identiques ?', 'Non : le transfert du pollen précède la fusion des gamètes', 'Oui : ce sont deux noms de la mitose', 'Oui : toute graine est du pollen', 'Le cycle relie plusieurs étapes distinctes ; les confondre empêche d’identifier où se produit un transfert ou une fusion.'),
    ],
    [
      q('Pourquoi des descendants issus d’une reproduction asexuée ne sont-ils pas nécessairement absolument identiques ?', 'Des mutations et des différences de milieu peuvent introduire des variations', 'Ils proviennent nécessairement de deux gamètes', 'Ils appartiennent toujours à des espèces différentes', 'Une origine clonale n’interdit ni mutation ni effets de l’environnement sur les caractères observables.'),
      q('Une population se reproduit surtout asexuellement dans un milieu stable. Peut-on en conclure qu’elle ne pourra jamais évoluer ?', 'Non, des variations héréditaires et leur fréquence peuvent changer entre générations', 'Oui, l’évolution exige toujours une fécondation', 'Oui, la sélection n’agit que chez les mammifères', 'Mutation, sélection et dérive peuvent agir aussi dans des lignées à reproduction asexuée.'),
      q('Pourquoi un schéma de développement doit-il distinguer multiplication cellulaire et différenciation ?', 'Produire davantage de cellules et changer leur fonctionnement sont deux processus différents', 'Toute division change automatiquement l’espèce', 'Les cellules différenciées ne contiennent jamais de protéines', 'La morphogenèse et la spécialisation demandent d’étudier nombre, organisation et fonctionnement des cellules, pas seulement leur division.'),
    ],
  ],
};

export const supportedBiologyChapters = Object.freeze(Object.keys(banks));

export function generate(chapterId, difficulty, rng = Math.random) {
  if (!Object.hasOwn(banks, chapterId)) throw new RangeError('Ce chapitre de biologie n’est pas disponible.');
  if (![1, 2, 3].includes(difficulty)) throw new RangeError('Choisis une difficulté de 1 à 3.');
  if (typeof rng !== 'function') throw new TypeError('rng doit être une fonction.');
  const sample = () => { const value = rng(); if (!Number.isFinite(value) || value < 0 || value >= 1) throw new RangeError('rng doit retourner une valeur dans [0, 1).'); return value; };
  const items = banks[chapterId][difficulty - 1];
  const exercise = structuredClone(items[Math.floor(sample() * items.length)]);
  // Vary option order without changing the evidence question or its biological meaning.
  for (let i = exercise.choices.length - 1; i > 0; i--) { const j = Math.floor(sample() * (i + 1)); [exercise.choices[i], exercise.choices[j]] = [exercise.choices[j], exercise.choices[i]]; }
  return { ...exercise, difficulty };
}
