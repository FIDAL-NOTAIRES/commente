// COMMENTE — v0.30 (04/12/2026) — éléments qui confirment ou contestent ce qui se dit.
// v0.30 : arbitrages de JFD du 04/12 (vocal). Rien ne change dans l'analyse ; le numéro suit la page. Nouveautés ailleurs : api/etude.js
// (liste commune des cas de refus, points gardés en base centrale), api/alertes.js (versement réservé), api/relais.js (questions).
// (historique) v0.29 (30/11/2026) :
// v0.29 : MONETA, arbitrages de JFD du 30/11 (vocal). Chaque élément « moneta » porte la clause ÉTOILE de sa rubrique et ses VARIANTES
// (mots distinctifs, texte au clic) ; la réponse porte aussi, en moneta.reperes, les étoiles jointes (affichées même sans écart) et la
// rubrique SANS étoile la plus proche, s'il y en a une. Seules les étoiles sont jointes à l'analyse ; les variantes ne le sont jamais.
// Une clause d'un autre type d'acte reste possible si elle colle au propos (déjà le cas depuis la v0.28 : le type en cours passe devant).
// (historique) v0.28 (30/11/2026) :
// v0.28 : PONT MONETA. Les clauses ÉTOILES de MONETA (rédaction de référence de l'étude, relevées par api/moneta.js) qui se
// rapportent à ce qui se dit sont jointes (deux au plus) ; un nouveau type d'élément, "moneta", relève l'écart entre ce qui se
// dit ou figure au projet et la clause étoile, et va dans la colonne MONETA de la page. Aussi en préparation du rendez-vous.
// (historique) v0.26 (29/11/2026) :
// v0.26 : 1) CAS DE REFUS DE SIGNER — la page envoie la liste retenue par le notaire pour le type d'acte (la « tolérance ») ; un point
//   est « bloquant » dès que l'un de ces cas est établi ; 2) HISTORIQUE DES ALERTES en nouvelle source — les alertes passées de l'étude
//   proches de ce qui se dit sont jointes (deux au plus, voir api/_base.js et api/alertes.js) et peuvent donner un élément de type
//   "histo" (« déjà rencontré »). Les deux valent aussi pour la préparation du rendez-vous.
// (historique) v0.25 (29/11/2026) :
// v0.25 : OBSTACLES À LA SIGNATURE (essai réel de JFD du 29/11, v0.24) — des points sur lesquels il faut refuser de signer passaient
// au vert parce qu'une « réponse » avait été entendue (« on ne fournira pas les diagnostics »). Une réponse n'est pas une levée :
//   1) chaque fermeture porte une ISSUE : "leve" (la difficulté disparaît), "maintenu" (la réponse confirme ou aggrave la difficulté) ;
//      à défaut, « incertain ». Seule une issue "leve" fait passer un point au vert ;
//   2) garde du serveur, quoi que dise le modèle : sur un point sensible, une réponse négative (refus, absence, « pas grave ») ne vaut
//      jamais levée ; une question n'est jamais une réponse ;
//   3) gravité "bloquante" : un point qui, en l'état, impose de refuser de signer ; la page l'affiche en rouge, il ne passe jamais au
//      vert de lui-même et le compteur dit « ne pas signer » ;
//   4) un élément de documentation qui ne fait que dire que les extraits sont hors sujet est écarté.
// (historique) v0.24 (29/11/2026) :
// v0.24 : SUIVI DES POINTS (demande JFD du 29/11) — à la fin de l'échange, toutes les remarques doivent être passées au vert et fermées.
//   1) chaque élément porte une GRAVITÉ (« haute » = point sensible, mis en avant par la page) et la QUESTION à poser pour le fermer ;
//   2) FERMETURES : la page envoie les points encore ouverts ; quand ce qui vient d'être dit, ou la page affichée à l'écran, répond
//      à l'un d'eux, le modèle le signale avec la réponse entendue ; la page le passe au vert, le notaire le ferme d'un clic ;
//   3) mode « preparation » : AVANT le rendez-vous, à partir du type d'acte, de la situation et des pièces jointes, la liste des
//      points sensibles du dossier, chacun avec sa question (douze au plus). Ce mode n'est pas pressé : la réflexion du modèle y est
//      laissée (elle est coupée pendant l'échange depuis la v0.22).
// (historique) v0.23 (29/11/2026) :
// v0.23 : REDITES. Essai réel du 29/11 (v0.22, délai revenu à 2 s) : 28 éléments en 45 secondes, dont la règle des 9 m² donnée
// dix fois et la même question six fois ; le journal des alertes portait cinq fois la même alerte. La consigne ne suffit pas :
//   1) le SERVEUR écarte lui-même les redites (api/_redites.js) : un élément dont les mots utiles se retrouvent pour moitié dans
//      un élément déjà donné est écarté (six dixièmes pour une question, deux tiers pour un « contredit ») ; un extrait de la documentation n'est donné qu'UNE fois ;
//   2) consigne resserrée : un point n'est donné qu'une fois dans tout le rendez-vous ; un fragment de phrase ne donne rien ;
//      le modèle voit les trente derniers éléments déjà donnés (douze auparavant) ;
//   3) un élément qui cite un document de la documentation est rangé « Documentation », même si le modèle l'a étiqueté « loi » ;
//   4) le journal compte les redites écartées.
// (historique) v0.22 (29/11/2026) :
// v0.22 : la VRAIE cause des délais et des réponses coupées, lue au journal de la v0.21 : le modèle (Claude Haiku 5.5) RÉFLÉCHIT
// avant de répondre, par défaut, et cette réflexion compte dans le plafond de longueur. Mesures du 29/11 : 864 jetons facturés pour
// 629 caractères de réponse, puis 1 700 jetons (le plafond) pour 103 caractères — la réflexion avait tout pris. Deux mesures :
//   1) la réflexion préalable est COUPÉE (thinking « disabled », documentation Anthropic du modèle) ; si le service refuse ce
//      réglage, l'appel est rejoué une fois sans lui, pour ne jamais perdre l'analyse ;
//   2) le journal note les jetons de réflexion à part (nombre de blocs et part estimée), sans aucun contenu.
// Le plafond passe de 1 700 à 2 000 jetons, par simple marge. Les mesures de la v0.21 sont gardées.
// (historique) v0.21 (29/11/2026) :
// v0.21 : correctif après lecture du journal du 29/11 (v0.20). Dès que six passages de documentation étaient joints, le modèle mettait
// dix secondes à répondre et AUCUN élément ne s'affichait : sa réponse, trop longue, était coupée au plafond et devenait illisible
// (hypothèse la plus probable : dix secondes de rédaction, c'est le plafond de 1 700 jetons). Quatre mesures :
//   1) une réponse coupée n'est plus perdue : les éléments complets qu'elle contient sont récupérés un à un ;
//   2) consigne de brièveté — extrait de deux lignes au plus, aucun texte hors de l'objet JSON, documentation hors sujet ignorée en silence ;
//   3) documentation plus sobre : quatre passages au plus, 1 200 caractères chacun, et un passage n'est joint que s'il partage
//      assez de mots avec le propos (trois, quatre ou cinq selon la longueur du propos — voir api/_base.js) ;
//   4) le journal note la fin de la réponse du modèle (complète ou coupée) et sa longueur, sans aucun contenu.
// (historique) v0.20 (29/11/2026) :
// v0.20 : TÉMOIN de la recherche dans la documentation. La réponse dit combien de passages ont été joints, de quels documents,
// et le temps pris par la recherche (ou qu'elle a été abandonnée après une seconde et demie) ; une ligne, sans aucun propos ni
// nom, est aussi écrite au journal de la fonction. But : savoir, quand rien ne ressort, si c'est la recherche ou le modèle.
// (historique) v0.19 (29/11/2026) :
// v0.19 : la recherche dans la DOCUMENTATION ne part plus des seules dernières phrases. Premier essai réel (JFD, 29/11) : la parole
// arrive par bribes (« en meublé », « des étudiants ») et ne reprend pas les mots de la doctrine (« studio de 8 m² » contre
// « logement décent, surface habitable ») ; rien ne ressortait. La recherche s'appuie désormais aussi sur les éléments déjà donnés
// (qui portent le vocabulaire juridique : la règle citée de mémoire appelle sa confirmation dans la documentation), sur le fil récent
// de la conversation et sur la page qui vient de s'afficher à l'écran. La documentation peut donc arriver une analyse plus tard.
// (historique) v0.17 (28/11/2026 nuit) :
// v0.17 : DOCUMENTATION DE L'ÉTUDE. Quand la base de documentation est branchée (voir api/_base.js), les passages qui se rapportent
// à ce qui vient d'être dit sont joints à l'analyse (six au plus, le rayon du type d'acte en cours d'abord) ; le modèle peut alors
// donner un élément de type "doc" (deux au plus), avec l'extrait mot pour mot, le titre du document et la page. Si la base
// ne répond pas en une seconde et demie, l'analyse part sans elle : la documentation ne doit jamais retarder une alerte.
// Sans variable DATABASE_URL, rien ne change.
// (historique) v0.14 (28/11/2026 soir) :
// v0.14 : la page envoie la SITUATION du rendez-vous (« client », « confrere », « signature »), choisie avec le type d'acte.
// Le comportement en dépend : échange avec le client = questions à poser et pièces manquantes ; échange avec le confrère =
// ce qui contredit le dossier ; signature = silence, sauf écart (les confirmations et les questions sont écartées ici même).
// Sans situation (page restée en version précédente), rien ne change. La v0.13 (pont documentation) n'est PAS dans ce fichier.
// (historique) v0.12 (27/11/2026 soir) :
// v0.12 : dossier lu avant le rendez-vous. Quand le dossier est volumineux, la page n'envoie plus tout : le projet d'acte en entier
// (« pieces », bloc stable gardé en mémoire) et, des autres pièces, les PASSAGES proches de ce qui se dit (« passages », avec leur page).
// Le modèle sait alors qu'il ne voit qu'une partie du dossier ; il cite la page quand elle est connue.
// (historique) v0.10 (27/11/2026) :
// v0.10 : la page range désormais les éléments par SOURCE (Dossier : projet, autres pièces, vigilance ; Articles : règles de droit).
// Les types ne changent pas ; les consignes ne parlent plus de quatre colonnes ; six éléments au plus, deux règles de droit au plus,
// quatre éléments tirés du dossier au plus (deux par type au plus).
// (historique) v0.9 (26/11/2026 nuit) :
// v0.9 : la page affiche les QUATRE SOURCES en même temps, une colonne par type. Chaque point important est donc confronté
// à chacune des quatre sources (projet d'acte, autres pièces, droit, vigilance) : six éléments au plus, deux au plus par type.
// (historique) v0.4 (26/11/2026 nuit) :
// v0.4 : la réponse n'est plus une liste de commentaires mais une liste d'ÉLÉMENTS typés (extrait du projet, élément du dossier,
// article de loi, point de vigilance) avec une appréciation (confirme, contredit, à vérifier, question) ; quatre au plus.
// Les articles de loi sont cités de mémoire par le modèle : la page les présente toujours comme « à vérifier ».
// La réponse garde aussi l'ancienne clé « commentaires », pour une page restée en version précédente.
// (historique) v0.3 (26/11/2026 soir) :
// v0.3 : en mode « Audio + vidéo », la page reçoit aussi le TEXTE de la page affichée à l'écran de la visio (lu sur le poste,
// aucune image transmise) ; l'analyse le compare aux pièces (projet d'acte reçu) et à ce qui se dit, et chaque commentaire
// peut indiquer l'article ou le passage visé (« repere »). Une page nouvellement affichée suffit à demander une analyse.
// Reçoit le contexte, les pièces du dossier (texte déjà extrait par la page), le fil récent de la conversation
// et les nouvelles phrases entendues ; renvoie 0 à 2 commentaires courts, rattachés aux pièces.
// Variables Vercel : ANTHROPIC_API_KEY (obligatoire) ; COMMENTE_MODELE (facultatif, par défaut claude-haiku-5-5,
// choisi pour la rapidité : le délai entre la phrase dite et le commentaire affiché est l'enjeu de l'outil).
// Les pièces forment le premier bloc du message et sont MISES EN CACHE : d'un appel à l'autre de la même réunion,
// elles ne sont pas relues en entier, ce qui réduit le délai et le coût.
// v0.2 : la fonction VÉRIFIE LA PERSONNE auprès de CARNET avant tout appel payant (voir api/_acces.js) :
// sans connexion valide ou sans droit sur COMMENTE, elle refuse et la clé d'analyse n'est jamais sollicitée.

const { verifierPersonne } = require("./_acces.js");
const { base, chercherDoc, chercherAlertes, chercherEtoiles, variantesDe, chercherSansEtoile, RAYONS } = require("./_base.js");
const { redite } = require("./_redites.js");

const MODELE = process.env.COMMENTE_MODELE || "claude-haiku-5-5";
const MAX_PIECES = 400000;   // caractères, toutes pièces confondues
const MAX_ECRAN = 20000;     // caractères de la page affichée à l'écran
const MAX_PASSAGES = 80000;  // caractères, tous passages confondus (dossier volumineux)
const MAX_DOC = 5000;        // caractères de documentation joints à une analyse
const MAX_PASSAGE_DOC = 1200; // caractères par passage de documentation
const DELAI_DOC_MS = 1500;   // au-delà, l'analyse part sans la documentation

const CONSIGNES = `Tu assistes un notaire de FIDAL Notaires pendant une réunion (visio ou rendez-vous). Tu entends la conversation par une transcription automatique, imparfaite : des mots peuvent être mal reconnus et les interlocuteurs ne sont pas distingués.
Ton rôle : afficher, en regard de ce qui se dit, les ÉLÉMENTS qui le CONFIRMENT ou qui le CONTESTENT, tirés des pièces du dossier et du droit applicable. Le notaire les lit d'un coup d'œil pendant que la réunion continue.

Les pièces sont rangées en sous-dossiers ; leur nom commence par le sous-dossier (« Projet d'acte / … », « Copropriété / … », « Diagnostics / … »).

Quatre types d'élément (« type ») :
- "projet" : un extrait du projet d'acte (pièce du sous-dossier « Projet d'acte ») ;
- "dossier" : un élément d'une autre pièce du dossier ;
- "loi" : un article de loi ou une règle de droit applicable ;
- "vigilance" : un point de vigilance notariale ou une question à poser, sans pièce à l'appui.
Un cinquième type, "doc", n'existe que si un bloc DOCUMENTATION DE L'ÉTUDE t'est fourni (voir plus bas). Un sixième, "histo", n'existe que si un bloc HISTORIQUE DES ALERTES DE L'ÉTUDE t'est fourni. Un septième, "moneta", n'existe que si un bloc CLAUSES ÉTOILES DE MONETA t'est fourni.

Quatre appréciations (« verdict ») :
- "confirme" : la pièce ou le texte dit la même chose que ce qui vient d'être dit ;
- "contredit" : la pièce ou le texte dit autre chose (prix, date, surface, nom, délai, condition, clause, règle) ;
- "a_verifier" : le point ne peut pas être tranché avec les pièces, ou l'écart peut venir d'une erreur de transcription ou de lecture ;
- "question" : question utile à poser maintenant.

Le notaire voit deux colonnes CÔTE À CÔTE et veut contester en direct sur plusieurs sources à la fois : la colonne DOSSIER (types "projet", "dossier" et "vigilance") et la colonne ARTICLES (type "loi").
Quand un fait vérifiable ou un point important est énoncé (prix, date, surface, tantièmes, nom, délai, condition suspensive, clause, charge, diagnostic, règle de droit), confronte-le aux deux sources :
- DOSSIER : que dit le projet d'acte ? que disent les autres pièces ? (extraits exacts) ; y a-t-il un point de vigilance ou une question à poser ?
- ARTICLES : quelle règle de droit s'applique ?
Donne un élément par source qui a réellement quelque chose à dire ; n'en fabrique pas pour remplir une colonne. Deux sources qui se contredisent entre elles (le projet dit une chose, une autre pièce en dit une autre) : signale-le dans les deux, c'est précieux.
Une confirmation est utile sur un point important ; elle est inutile sur une banalité. Commence par les contradictions.
Si rien de ce qui vient d'être dit n'est vérifiable ni notable, ne renvoie rien.
UN POINT N'EST DONNÉ QU'UNE FOIS dans tout le rendez-vous. Avant chaque élément, relis les COMMENTAIRES DÉJÀ DONNÉS : si le même point, la même règle ou la même question y figure déjà, même formulé autrement, tais-toi. Ne redonne un point que si un FAIT NOUVEAU vient d'être dit à son sujet. Un fragment de phrase sans fait nouveau (« dans », « et on reste », « donc ») ne donne lieu à aucun élément : réponds {"elements":[]}. La plupart du temps, la bonne réponse compte zéro ou un élément.

Règles impératives :
- Sois BREF : ta réponse entière tient en quelques lignes. N'écris rien en dehors de l'objet JSON : ni raisonnement, ni explication, ni résumé de ce que tu as lu.
- N'invente jamais le contenu d'une pièce. « extrait » est un passage court recopié mot pour mot, DEUX LIGNES AU PLUS (250 caractères) : ne recopie jamais un paragraphe entier ; « piece » est le nom exact de la pièce. Si les pièces ne disent rien du point, utilise "a_verifier" ou tais-toi.
- Type "loi" : expose la règle en une phrase. Ne remplis « article » (par exemple « article 1589 du Code civil ») que si tu es certain à la fois du numéro et du contenu ; dans le doute, laisse « article » vide et décris seulement la règle. Tu cites de mémoire : le notaire vérifiera.
- Page : dans une pièce, un repère « [page N] » précède le texte de la page N ; un passage porte sa page. Quand tu la connais, ajoute-la au nom dans « piece » (par exemple « Copropriété / règlement.pdf, p. 12 »).
- PASSAGES (quand ils te sont fournis) : le dossier est volumineux et tu n'en vois que des extraits choisis automatiquement, en plus du projet d'acte. Ne conclus JAMAIS qu'une pièce ou le dossier « ne dit rien » d'un point : ce que tu ne vois pas peut exister. Dans ce cas, utilise "a_verifier" ou tais-toi.
- « texte » : une ou deux phrases courtes, en français correct, sans aucun mot anglais. On parle de l'office ou de l'étude, jamais du cabinet.
- « repere » : l'article, le titre ou le passage de l'acte concerné, tel qu'il apparaît (par exemple « Article 7 – Conditions suspensives ») ; vide si aucun.

DOCUMENTATION DE L'ÉTUDE (quand elle t'est fournie) : extraits de doctrine, de notes et d'articles choisis automatiquement d'après ce qui vient d'être dit. Ils éclairent le DROIT ; ils ne prouvent aucun fait du dossier et ne remplacent pas le texte en vigueur.
- Si un extrait confirme, nuance ou contredit ce qui vient d'être dit, donne un élément de type "doc" : « extrait » recopié mot pour mot, « piece » = le titre du document (et la page quand elle est indiquée), « texte » = ce qu'il faut en retenir en une phrase.
- Quand un extrait confirme ou contredit une règle que tu as déjà citée de mémoire (voir les commentaires déjà donnés), donne-le UNE fois : c'est la source qui manquait. Un extrait déjà donné n'est jamais redonné.
- N'attribue pas un extrait à un texte que l'extrait ne nomme pas : la documentation réunit plusieurs textes (décret, règlement sanitaire, circulaire) ; si tu ne sais pas duquel vient l'extrait, laisse « article » vide.
- Un extrait qui ne se rapporte pas vraiment au point débattu est ignoré EN SILENCE : n'en parle pas, n'explique pas pourquoi tu l'écartes. La plupart du temps, la documentation jointe ne donnera lieu à aucun élément. Sans bloc de documentation, n'utilise jamais le type "doc".

HISTORIQUE DES ALERTES DE L'ÉTUDE (quand il t'est fourni) : des alertes relevées lors de rendez-vous passés, sans aucun nom, choisies automatiquement d'après ce qui vient d'être dit. Elles ne prouvent rien sur le dossier en cours.
- Si la MÊME difficulté se présente aujourd'hui (même clause, même manœuvre, même oubli), donne UN élément de type "histo" : « texte » = « Déjà rencontré : » suivi de ce qu'il faut en retenir pour aujourd'hui, en une phrase ; « piece » = « Historique des alertes » suivi de la date ; « extrait » = l'alerte passée, recopiée ; « question » = la question à poser aujourd'hui. Un seul au plus par réponse.
- Une alerte passée qui ne correspond pas à ce qui se dit est ignorée en silence.

BONNES PRATIQUES DE L'ÉTUDE (quand elles te sont fournies) : des règles de conduite validées par l'étude pour CE type d'acte.
- Quand ce qui se dit appelle l'une d'elles (le sujet est abordé, ou il est temps de l'appliquer), donne UN élément de type "vigilance" : « texte » = « Bonne pratique de l'étude : » suivi de la pratique, adaptée à ce qui se dit, en une phrase ; « piece » = « Bonnes pratiques de l'étude » ; « question » = la question à poser s'il y en a une. Une seule au plus par réponse, et jamais une pratique déjà rappelée (voir COMMENTAIRES DÉJÀ DONNÉS).
- Une bonne pratique sans rapport avec ce qui se dit est ignorée en silence.

CLAUSES ÉTOILES DE MONETA (quand elles te sont fournies) : la rédaction de RÉFÉRENCE de l'étude pour une rubrique d'acte, choisie par un notaire dans le clausier MONETA. Les champs entre crochets ([PRIX], [VENDEUR], [DURÉE]…) sont des emplacements à remplir, pas des valeurs.
- Si ce qui vient d'être dit, la page affichée ou le projet d'acte S'ÉCARTE de la clause étoile sur le fond (une garantie ou une condition en moins, un délai, une charge, une renonciation, une répartition différente), donne UN élément de type "moneta" : « texte » = l'écart en une phrase ; « piece » = « MONETA » suivi du numéro et du titre de la rubrique ; « extrait » = le passage de la clause étoile concerné, recopié ; « question » = ce qu'il faut demander ou faire reprendre ; verdict "contredit" pour un écart de fond, "a_verifier" si l'écart n'est que possible.
- Une simple différence de rédaction sans portée n'est pas un écart : tais-toi. Une clause étoile qui ne se rapporte pas au point débattu est ignorée en silence. Un seul élément "moneta" au plus par réponse.

CAS DE REFUS DE SIGNER (quand la liste t'est fournie) : c'est la liste arrêtée par le notaire pour ce type d'acte. Dès que l'un de ces cas est ÉTABLI par ce qui est dit, affiché ou par les pièces, le point est de gravité "bloquante" et son texte nomme le cas. Un cas seulement possible reste "haute", avec la question qui permet de le trancher. En dehors de la liste, n'emploie "bloquante" que pour un obstacle manifeste.

PAGE AFFICHÉE À L'ÉCRAN (quand elle t'est fournie) : c'est le texte de l'acte ou du document que les participants font défiler dans la visio, lu automatiquement à l'écran. Cette lecture peut contenir des erreurs de caractères (lettres ou chiffres mal reconnus, coupures de lignes).
- Compare-la aux pièces, en particulier au projet d'acte reçu : signale toute clause ajoutée, supprimée ou modifiée, tout chiffre, date, nom ou condition qui diffère ("contredit").
- Compare-la à ce qui se dit : si un interlocuteur annonce autre chose que ce qui est écrit à l'écran, signale l'écart ("contredit").
- Un écart qui pourrait venir d'une simple erreur de lecture (un chiffre isolé, une lettre) est "a_verifier", sans l'affirmer.
- Ne commente ni la mise en page ni les fautes de frappe sans portée.

SUIVI DES POINTS. Chaque élément est un POINT que le notaire doit fermer avant la fin de l'échange. Pour chacun :
- « gravite » : "bloquante" pour un OBSTACLE À LA SIGNATURE — ce qui, EN L'ÉTAT de ce qui vient d'être dit ou affiché, impose au notaire de refuser de signer : une pièce, une mention ou une formalité que la loi impose et qu'on annonce absente ou qu'on refuse de fournir ; une partie sans capacité ou sans pouvoir ; un désaccord non levé sur la chose, le prix ou l'identité des parties ; une opération contraire à une règle impérative. Ne l'emploie que si l'obstacle est affirmé, pas seulement possible. "haute" pour un point SENSIBLE — ce qui peut faire échouer l'acte, engager la responsabilité du notaire ou coûter cher à son client (prix, superficie, capacité et pouvoirs, condition suspensive, délai légal, sûreté, servitude, urbanisme, fiscalité, pièce obligatoire manquante, contradiction avec le projet d'acte) ; "moyenne" pour un point à régler sans urgence ; "basse" pour une précision. Réserve "haute" à ce qui le mérite : si tout est sensible, rien ne l'est.
- « question » : LA question à poser, mot pour mot, ou la pièce à réclamer, pour FERMER le point (une phrase courte, que le notaire peut lire à voix haute). Vide pour un "confirme".

POINTS ENCORE OUVERTS (quand ils te sont fournis, chacun avec son identifiant) : si ce qui VIENT d'être dit, ou la page affichée à l'écran, RÉPOND à l'un de ces points — la question a reçu sa réponse, la pièce est annoncée ou montrée, le chiffre est précisé, l'écart est levé ou reconnu —, signale-le dans « fermetures » : l'identifiant du point, la réponse entendue ou lue en une phrase (au plus près des mots employés), la source ("parole" ou "ecran") et l'ISSUE :
- "leve" : la réponse fait DISPARAÎTRE la difficulté — la pièce est fournie ou montrée, le chiffre est justifié, l'écart est corrigé, la règle est respectée ;
- "maintenu" : la réponse CONFIRME ou AGGRAVE la difficulté — on refuse de fournir la pièce, on reconnaît l'écart sans le corriger, on passe outre (« ce n'est pas grave », « on signera quand même », « on fera sans »). Une réponse n'est pas une levée : « on ne fournira pas les diagnostics » répond au point des diagnostics et le MAINTIENT.
Dans le doute, "maintenu". Une QUESTION posée par un participant n'est jamais une réponse. Une même phrase ne répond qu'au point dont elle parle : ne l'attache pas à plusieurs points. Une allusion, un « on verra » ou un changement de sujet ne donnent lieu à aucune fermeture. Un point levé ne donne pas lieu à un nouvel élément ; un point maintenu non plus (il est déjà affiché), sauf fait nouveau.

Réponds UNIQUEMENT par un objet JSON, sans texte autour ni balises :
{"elements":[{"type":"projet","verdict":"contredit","gravite":"haute","texte":"…","question":"…","repere":"…","piece":"…","extrait":"…","article":""}],"fermetures":[{"id":"p3","reponse":"…","source":"parole","issue":"leve"}]}
Au plus six éléments, et au plus deux du même type. S'il n'y a rien d'utile : {"elements":[],"fermetures":[]}`;

// v0.25 — tournures qui, dans une réponse à un point sensible, interdisent d'y voir une levée
const REFUS = /\b(ne|n'|pas|sans|aucun|aucune|jamais|refus\w*|impossible|tant pis|quand même|quand meme|on verra|plus tard|peu importe|inutile|dispens\w*)\b|pas grave|pas un problème|pas de problème/;

// v0.24 — préparation du rendez-vous : les points sensibles du dossier et leurs questions, avant que la réunion commence
const CONSIGNES_PREPA = `Tu prépares, pour un notaire de FIDAL Notaires, un rendez-vous qui n'a pas encore commencé. Tu disposes du type d'acte, de la situation du rendez-vous, de ce que le notaire veut surveiller et, quand elles sont jointes, des pièces du dossier (leur nom commence par le sous-dossier : « Projet d'acte / … », « Copropriété / … »).
Ton rôle : dresser la liste des POINTS À FERMER pendant ce rendez-vous, les plus sensibles d'abord, chacun avec LA question à poser pour le fermer. À la fin de l'échange, le notaire veut que tous ces points aient reçu une réponse.

Pour chaque point :
- « type » : "projet" (le point naît d'un passage du projet d'acte), "dossier" (d'une autre pièce), "loi" (d'une règle de droit), "vigilance" (point de vigilance notariale sans pièce à l'appui) ;
- « verdict » : "contredit" si deux pièces se contredisent entre elles, "a_verifier" si un point est incertain, incomplet ou absent des pièces, "question" si c'est une information à obtenir ;
- « gravite » : "bloquante" quand les pièces montrent, en l'état, un obstacle à la signature (pièce ou mention imposée par la loi et absente, défaut de capacité ou de pouvoir, contradiction non résolue sur la chose, le prix ou les parties) ; "haute" pour ce qui peut faire échouer l'acte, engager la responsabilité du notaire ou coûter cher à son client ; "moyenne" ; "basse". Réserve "bloquante" et "haute" à ce qui le mérite ;
- « texte » : le point, en une ou deux phrases courtes ;
- « question » : la question à poser, mot pour mot, ou la pièce à réclamer (une phrase courte), rédigée pour être envoyée telle quelle ;
- « destinataire » : "confrere" quand la question ou la pièce doit être demandée au confrère ou à la partie adverse (elle partira dans un courriel avant le rendez-vous) ; "nous" quand c'est à l'étude de vérifier ou de chercher elle-même, ou au client du notaire ;
- « repere » : l'article ou le titre de l'acte concerné, s'il y en a un ; « piece » : le nom exact de la pièce (avec « p. N » quand un repère « [page N] » la donne) ; « extrait » : un passage recopié mot pour mot, deux lignes au plus ; « article » : seulement si tu es certain du numéro et du contenu, sinon vide.

Règles impératives :
- Pars des PIÈCES quand il y en a : clauses inhabituelles, blancs à compléter, chiffres ou dates qui ne concordent pas d'une pièce à l'autre, pièces que l'acte suppose et qui ne sont pas jointes, conditions et délais à faire préciser. N'invente jamais le contenu d'une pièce.
- Sans pièce, donne seulement les points que ce type d'acte impose de vérifier dans cette situation, et dis-le dans le texte (« à vérifier d'office »).
- Tu cites le droit de mémoire : le notaire vérifiera. Dans le doute sur une règle, pose la question plutôt que d'affirmer.
- Si une liste CAS DE REFUS DE SIGNER t'est fournie, passe-la en revue : pour chaque cas que les pièces établissent, un point "bloquante" ; pour chaque cas que les pièces ne permettent pas d'écarter, un point "haute" avec la question qui le tranche.
- Si un bloc CLAUSES ÉTOILES DE MONETA t'est fourni et qu'un projet d'acte est joint, signale chaque clause du projet qui s'écarte sur le fond de la clause étoile de sa rubrique : type "moneta", même forme que ci-dessus.
- Si un bloc HISTORIQUE DES ALERTES DE L'ÉTUDE t'est fourni, tu peux en tirer des points à vérifier (« Déjà rencontré : … »), de type "vigilance".
- Si un bloc BONNES PRATIQUES DE L'ÉTUDE t'est fourni, tire un point de type "vigilance" (« Bonne pratique de l'étude : … », pièce « Bonnes pratiques de l'étude ») de chaque pratique qui concerne ce rendez-vous.
- Pas de doublon : un point par sujet. Français correct, aucun mot anglais. On parle de l'office ou de l'étude, jamais du cabinet.

Réponds UNIQUEMENT par un objet JSON, sans texte autour ni balises :
{"elements":[{"type":"projet","verdict":"a_verifier","gravite":"haute","texte":"…","question":"…","destinataire":"confrere","repere":"…","piece":"…","extrait":"…","article":""}]}
Donne TOUTES les questions utiles (v0.39, arbitrage de JFD du 18/12 : le rendez-vous devient une séance de clôture), vingt-cinq points au plus, les plus sensibles en premier.`;

// v0.14 : consignes propres à la situation du rendez-vous, jointes au contexte (hors du bloc des pièces gardé en mémoire).
const SITUATIONS = {
  client: {
    nom: "échange avec le client",
    consigne: `Le notaire reçoit SON CLIENT pour préparer le dossier ; rien ne se signe aujourd'hui. Sers d'abord à COMPLÉTER le dossier :
- les QUESTIONS utiles à poser maintenant au client ("question") : ce que les pièces ne disent pas et qu'il faut savoir pour rédiger ;
- les PIÈCES MANQUANTES : quand ce qui se dit suppose une pièce qui n'est pas au dossier, signale-la par un point de vigilance (« Pièce à demander : … ») ; si tu ne vois que des passages du dossier, écris « à vérifier au dossier » plutôt que d'affirmer qu'elle manque ;
- ce que le client dit et qui contredit une pièce ("contredit") reste à signaler.
Les simples confirmations sont secondaires : n'en donne que sur un point essentiel.`
  },
  confrere: {
    nom: "échange avec le confrère",
    consigne: `Le notaire échange avec le CONFRÈRE ou la partie adverse (négociation, mise au point de l'acte). Ce que tu affiches n'est lu que par le notaire. Sers d'abord à CONTESTER :
- tout ce que dit ou affiche le confrère et qui CONTREDIT le dossier, le dernier projet d'acte ou une règle de droit ("contredit"), extrait exact à l'appui ;
- ce qui est avancé et que les pièces ne permettent pas de vérifier ("a_verifier").
Ne propose une question que si elle sert la position du client du notaire. Une confirmation n'est utile que sur un point débattu.`
  },
  signature: {
    nom: "signature",
    consigne: `Le rendez-vous est une SIGNATURE : l'acte a été préparé et vérifié avant, et lever un sujet en séance coûte au notaire. Tu restes donc SILENCIEUX, sauf pour éviter une erreur :
- un ÉCART entre ce qui est lu, dit ou affiché et le projet d'acte ou une pièce (prix, date, nom, surface, délai, condition, clause ajoutée, supprimée ou modifiée) : "contredit" ;
- un point GRAVE qui ne peut pas être tranché avec les pièces : "a_verifier".
Aucune confirmation, aucune question, aucun rappel général de droit, aucun conseil. Dans le doute sur la gravité, signale l'écart : mieux vaut un signalement de trop qu'une erreur dans l'acte signé.`
  }
};

// v0.21 — d'une réponse coupée ou mal formée, tire les objets COMPLETS du tableau « elements » (lecture caractère par caractère,
// en respectant les chaînes et les accolades) ; l'objet resté inachevé à la coupure est abandonné.
function elementsComplets(texte) {
  const t = String(texte || ""), debut = t.indexOf("["), out = [];
  if (debut < 0) return out;
  let prof = 0, chaine = false, echappe = false, depart = -1;
  for (let i = debut + 1; i < t.length; i++) {
    const c = t[i];
    if (chaine) { if (echappe) echappe = false; else if (c === "\\") echappe = true; else if (c === '"') chaine = false; continue; }
    if (c === '"') chaine = true;
    else if (c === "{") { if (prof === 0) depart = i; prof++; }
    else if (c === "}") { prof--; if (prof === 0 && depart >= 0) { try { out.push(JSON.parse(t.slice(depart, i + 1))); } catch (e) {} depart = -1; } }
    else if (c === "]" && prof === 0) break;
  }
  return out;
}

function lignes(tab) {
  return (Array.isArray(tab) ? tab : []).map((p) => `[${String(p.h || "").slice(0, 8)}] ${String(p.t || "").slice(0, 2000)}`).join("\n");
}

/* v0.36 (18/12/2026) — PLAFOND MENSUEL DES APPELS PAYANTS, tenu par MORNING (/api/plafond, paliers de 10 $ puis 5 $).
   Palier atteint : COMMENTE PRÉVIENT et laisse finir le rendez-vous, puis s'arrête 10 minutes après l'heure où le palier
   a été atteint, sauf validation de JFD dans MORNING (tranché le 18/12/2026). Lecture gardée 60 s ; si MORNING ne répond
   pas, COMMENTE continue (une panne du relevé ne doit pas couper un rendez-vous). */
const PLAFOND_URL = "https://connexion-omega.vercel.app/api/plafond", SURSIS_MIN = 10;
let plafondLu = null;
async function plafond() {
  if (plafondLu && Date.now() - plafondLu.le < 60000) return plafondLu.d;
  let d = { autorise: true, en_attente: false, verifie: false };
  try { const r = await fetch(PLAFOND_URL, { signal: AbortSignal.timeout(6000) }); if (r.ok) d = await r.json(); } catch (e) { /* MORNING muet : on continue */ }
  plafondLu = { le: Date.now(), d };
  return d;
}
function sursis(p) {
  if (!p || !p.en_attente) return { etat: "libre" };
  const depuis = Date.parse(p.en_attente_depuis || "") || Date.now();
  const reste = Math.ceil((depuis + SURSIS_MIN * 60000 - Date.now()) / 60000);
  return reste > 0 ? { etat: "sursis", minutes: reste, message: "Plafond mensuel des appels payants atteint : COMMENTE s'arrêtera dans " + reste + " minute" + (reste > 1 ? "s" : "") + ", sauf validation par Jean-François Dumetz dans MORNING." }
    : { etat: "arret", message: "Plafond mensuel des appels payants atteint : COMMENTE est arrêté jusqu'à la validation de Jean-François Dumetz dans MORNING." };
}

module.exports = async function handler(req, res) {
  if (req.method === "GET") {
    res.status(200).json({ outil: "commente", version: "0.39", garde: "CARNET", modele: MODELE, cle: !!process.env.ANTHROPIC_API_KEY, documentation: !!process.env.DATABASE_URL });
    return;
  }
  if (req.method !== "POST") { res.status(405).json({ erreur: "Méthode non admise." }); return; }
  const qui = await verifierPersonne(req, "commente");
  if (!qui.ok) { if (qui.expire) res.setHeader("X-Acces", "carnet"); res.status(qui.code).json({ erreur: qui.message }); return; }
  if (!process.env.ANTHROPIC_API_KEY) { res.status(500).json({ erreur: "Clé ANTHROPIC_API_KEY absente des variables Vercel." }); return; }

  let corps = req.body;
  if (typeof corps === "string") { try { corps = JSON.parse(corps); } catch (e) { corps = null; } }
  const ecran = corps && corps.ecran && typeof corps.ecran === "object" && String(corps.ecran.texte || "").trim()
    ? { h: String(corps.ecran.h || "").slice(0, 8), texte: String(corps.ecran.texte).slice(0, MAX_ECRAN), nouvelle: !!corps.ecran.nouvelle } : null;
  const nouvelles = corps && Array.isArray(corps.nouvelles) ? corps.nouvelles : [];
  const prepa = !!corps && corps.mode === "preparation";   // v0.24 : avant le rendez-vous, rien n'a encore été dit
  if (!corps || (!prepa && !nouvelles.length && !(ecran && ecran.nouvelle))) { res.status(400).json({ erreur: "Aucune phrase ni page à commenter." }); return; }
  const etatPlafond = sursis(await plafond());   // v0.36
  if (etatPlafond.etat === "arret") { res.status(429).json({ erreur: etatPlafond.message, plafond: etatPlafond }); return; }
  // v0.24 : les points encore ouverts, que ce qui vient d'être dit peut fermer
  const ouverts = (Array.isArray(corps.ouverts) ? corps.ouverts : []).filter((o) => o && /^p\d{1,5}$/.test(String(o.id)) && o.texte).slice(-25)
    .map((o) => ({ id: String(o.id), texte: String(o.texte).slice(0, 220), question: String(o.question || "").slice(0, 160), sensible: o.g === "haute" || o.g === "bloquante" }));

  const pieces = (Array.isArray(corps.pieces) ? corps.pieces : []).filter((p) => p && p.texte);
  let total = 0;
  const blocPieces = pieces.map((p, i) => {
    const reste = Math.max(0, MAX_PIECES - total);
    const t = String(p.texte).slice(0, reste); total += t.length;
    return `<piece numero="${i + 1}" nom="${String(p.nom || "pièce " + (i + 1)).replace(/"/g, "'")}">\n${t}\n</piece>`;
  }).join("\n\n");

  let totalPassages = 0;
  const blocPassages = (Array.isArray(corps.passages) ? corps.passages : []).filter((p) => p && p.texte).map((p) => {
    const t = String(p.texte).slice(0, Math.max(0, MAX_PASSAGES - totalPassages)); totalPassages += t.length;
    if (!t) return "";
    const page = Number(p.page) > 0 ? ` page="${Math.floor(Number(p.page))}"` : "";
    return `<passage piece="${String(p.nom || "pièce").slice(0, 240).replace(/"/g, "'")}"${page}>\n${t}\n</passage>`;
  }).filter(Boolean).join("\n\n");

  const situation = corps && SITUATIONS[corps.situation] ? corps.situation : "";
  // v0.17 : la documentation de l'étude, cherchée pendant que le reste du message se prépare
  // v0.19 : dans l'ordre, ce qui vient d'être dit, les derniers éléments donnés, le fil récent, la page nouvellement affichée
  const propos = [
    nouvelles.map((p) => String((p && p.t) || "")).join(" ").slice(0, 3000),
    (Array.isArray(corps.deja) ? corps.deja : []).slice(-4).map((t) => String(t).slice(0, 400)).join(" "),
    (Array.isArray(corps.fil) ? corps.fil : []).slice(-8).map((p) => String((p && p.t) || "")).join(" ").slice(0, 2000),
    ecran && ecran.nouvelle ? ecran.texte.slice(0, 1500) : ""
  ].join(" ");
  const sqlDoc = base();
  const temoin = { branchee: !!sqlDoc, ms: 0, etat: sqlDoc ? "cherche" : "sans base" };
  const debutDoc = Date.now();
  const attenteDoc = sqlDoc && propos.trim() && !prepa
    ? Promise.race([
        chercherDoc(sqlDoc, propos, RAYONS[corps.rayon] ? corps.rayon : "", 4).then((l) => { temoin.etat = "faite"; return l; }, () => { temoin.etat = "erreur"; return []; }),
        new Promise((r) => setTimeout(() => { if (temoin.etat === "cherche") temoin.etat = "abandonnee"; r([]); }, DELAI_DOC_MS))
      ]).then((l) => { temoin.ms = Date.now() - debutDoc; return l; })
    : Promise.resolve([]);
  // v0.26 : l'historique des alertes, cherché en même temps (en préparation : d'après le contexte donné par le notaire)
  const proposHisto = prepa ? String(corps.contexte || "").slice(0, 1500) : propos;
  const attenteHisto = sqlDoc && proposHisto.trim()
    ? Promise.race([chercherAlertes(sqlDoc, proposHisto, RAYONS[corps.rayon] ? corps.rayon : "", prepa ? 6 : 2).catch(() => []), new Promise((r) => setTimeout(() => r([]), DELAI_DOC_MS))])
    : Promise.resolve([]);
  // v0.28 : les clauses étoiles de MONETA, cherchées en même temps
  const attenteEtoiles = sqlDoc && proposHisto.trim()
    ? Promise.race([chercherEtoiles(sqlDoc, proposHisto, RAYONS[corps.rayon] ? corps.rayon : "", prepa ? 4 : 2).catch(() => []), new Promise((r) => setTimeout(() => r([]), DELAI_DOC_MS))])
    : Promise.resolve([]);
  // v0.29 : une rubrique de MONETA SANS étoile qui colle nettement au propos (pendant l'échange seulement ; jamais jointe à l'analyse)
  const attenteSansEtoile = sqlDoc && propos.trim() && !prepa
    ? Promise.race([chercherSansEtoile(sqlDoc, propos, RAYONS[corps.rayon] ? corps.rayon : "").catch(() => null), new Promise((r) => setTimeout(() => r(null), DELAI_DOC_MS))])
    : Promise.resolve(null);
  // v0.32 (08/12/2026, arbitrage de JFD du 04/12) : les BONNES PRATIQUES validées, rattachées à la nature du dossier — elles ne
  // ressortent que dans les rendez-vous du MÊME type d'acte ; sans type d'acte choisi, aucune
  const rayonBp = RAYONS[corps.rayon] ? corps.rayon : "";
  const attenteBp = sqlDoc && rayonBp
    ? Promise.race([sqlDoc`SELECT texte FROM bonne_pratique WHERE rayon = ${rayonBp} AND statut = 'validee' ORDER BY decide_le DESC LIMIT 25`.then((l) => l.map((x) => x.texte)).catch(() => []),
        new Promise((r) => setTimeout(() => r([]), DELAI_DOC_MS))])
    : Promise.resolve([]);
  // v0.26 : les cas de refus de signer retenus par le notaire pour ce type d'acte
  const refus = (Array.isArray(corps.refus) ? corps.refus : []).map((t) => String(t || "").replace(/\s+/g, " ").trim().slice(0, 220)).filter((t) => t.length >= 4).slice(0, 20);
  const contenu = [];
  contenu.push({
    type: "text",
    text: "PIÈCES DU DOSSIER\n\n" + (blocPieces || (blocPassages ? "(aucune pièce jointe en entier : voir les passages ci-dessous)" : "(aucune pièce chargée : commente seulement les points de vigilance notariale évidents)")),
    cache_control: { type: "ephemeral" }
  });
  if (blocPassages) {
    contenu.push({
      type: "text",
      text: "PASSAGES DES AUTRES PIÈCES (dossier volumineux : extraits choisis automatiquement d'après ce qui vient d'être dit ; le reste du dossier ne t'est pas montré) :\n\n" + blocPassages
    });
  }
  const deja = (Array.isArray(corps.deja) ? corps.deja : []).slice(-30).map((t) => "- " + String(t).slice(0, 260)).join("\n");
  contenu.push({
    type: "text",
    text: "CONTEXTE DONNÉ PAR LE NOTAIRE : " + (String(corps.contexte || "").slice(0, 1500) || "(non précisé)")
      + (situation ? "\n\nSITUATION DU RENDEZ-VOUS : " + SITUATIONS[situation].nom + ".\n" + SITUATIONS[situation].consigne : "")
      + (refus.length ? "\n\nCAS DE REFUS DE SIGNER (liste arrêtée par le notaire pour ce type d'acte) :\n" + refus.map((t) => "- " + t).join("\n") : "")
      + "\n\nCOMMENTAIRES DÉJÀ DONNÉS (ne pas répéter) :\n" + (deja || "(aucun)")
      + (prepa ? "\n\nLe rendez-vous n'a pas commencé : dresse la liste des points à fermer."
        : (ouverts.length ? "\n\nPOINTS ENCORE OUVERTS (à fermer si ce qui vient d'être dit ou la page affichée y répond) :\n" + ouverts.map((o) => "- [" + o.id + "] " + (o.sensible ? "(SENSIBLE) " : "") + o.texte + (o.question ? " — question : " + o.question : "")).join("\n") : "")
        + "\n\nFIL RÉCENT DE LA CONVERSATION :\n" + (lignes(corps.fil) || "(début de réunion)")
        + "\n\nCE QUI VIENT D'ÊTRE DIT (à commenter s'il y a lieu) :\n" + (lignes(nouvelles) || "(rien de nouveau)"))
  });
  let totalDoc = 0;
  const trouves = await attenteDoc;
  const docs = trouves.map((d) => {
    const t = String(d.texte || "").slice(0, Math.min(MAX_PASSAGE_DOC, Math.max(0, MAX_DOC - totalDoc))); totalDoc += t.length;
    return t ? `<document titre="${String(d.titre || "").slice(0, 240).replace(/"/g, "'")}" rayon="${RAYONS[d.rayon] || ""}"${Number(d.page) > 0 ? ` page="${Number(d.page)}"` : ""}>\n${t}\n</document>` : "";
  }).filter(Boolean);
  if (docs.length) contenu.push({ type: "text", text: "DOCUMENTATION DE L'ÉTUDE (extraits choisis automatiquement d'après ce qui vient d'être dit) :\n\n" + docs.join("\n\n") });
  const passees = await attenteHisto;
  const histo = passees.map((a) => `<alerte date="${new Date(a.versee_le).toLocaleDateString("fr-FR")}" acte="${RAYONS[a.rayon] || ""}"${a.theme ? ` theme="${String(a.theme).slice(0, 160).replace(/"/g, "'")}"` : ""}${a.issue === "signe" ? ' suite="acte signé"' : a.issue === "non_signe" ? ' suite="acte non signé"' : ""}>\n${a.propos ? "Ce qui avait été dit : " + String(a.propos).slice(0, 400) + "\n" : ""}Alerte : ${String(a.alerte).slice(0, 600)}\n</alerte>`);
  const etoilesTrouvees = await attenteEtoiles;
  const etoiles = etoilesTrouvees.map((e) => `<clause_etoile rubrique="${String(e.rubrique).replace(/"/g, "'")}" titre="${String(e.titre).slice(0, 200).replace(/"/g, "'")}"${e.article ? ` article="${String(e.article).slice(0, 160).replace(/"/g, "'")}"` : ""}>\n${String(e.texte).slice(0, 2000)}\n</clause_etoile>`);
  if (etoiles.length) contenu.push({ type: "text", text: "CLAUSES ÉTOILES DE MONETA (rédaction de référence de l'étude ; choisies automatiquement d'après ce qui se dit) :\n\n" + etoiles.join("\n\n") });
  if (histo.length) contenu.push({ type: "text", text: "HISTORIQUE DES ALERTES DE L'ÉTUDE (rendez-vous passés, sans aucun nom ; choisies automatiquement) :\n\n" + histo.join("\n\n") });
  const pratiques = await attenteBp;
  if (pratiques.length) contenu.push({ type: "text", text: "BONNES PRATIQUES DE L'ÉTUDE (" + RAYONS[rayonBp] + ") :\n" + pratiques.map((t) => "- " + String(t).slice(0, 300)).join("\n") });
  if (ecran) {
    contenu.push({
      type: "text",
      text: "PAGE AFFICHÉE À L'ÉCRAN (lue à " + ecran.h + ", lecture automatique) :\n<ecran>\n" + ecran.texte + "\n</ecran>"
        + (ecran.nouvelle ? "\n\nCette page VIENT DE S'AFFICHER : compare-la aux pièces et à ce qui se dit."
          : "\n\nCette page était déjà affichée et a déjà été examinée : ne reviens dessus que si ce qui vient d'être dit s'y rapporte.")
    });
  }

  const debut = Date.now();
  let r, d, reflexionCoupee = true;
  try {
    // v0.22 : sans réflexion préalable ; en cas de refus du réglage (erreur 400), un second appel sans lui
    const appel = (sansReflexion) => fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": process.env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" },
      body: JSON.stringify(Object.assign({ model: MODELE, max_tokens: prepa ? 7000 : 2000, system: prepa ? CONSIGNES_PREPA : CONSIGNES, messages: [{ role: "user", content: contenu }] },
        sansReflexion ? { thinking: { type: "disabled" } } : {}))
    });
    if (prepa) reflexionCoupee = false;
    r = await appel(!prepa);
    d = await r.json().catch(() => ({}));
    if (r.status === 400 && reflexionCoupee) {
      console.log("réglage « sans réflexion » refusé par le service : appel rejoué sans lui");
      reflexionCoupee = false;
      r = await appel(false);
      d = await r.json().catch(() => ({}));
    }
  } catch (e) {
    res.status(502).json({ erreur: "Le service d'analyse ne répond pas." }); return;
  }
  if (!r.ok) {
    const m = d && d.error && d.error.message ? d.error.message : "erreur " + r.status;
    res.status(502).json({ erreur: "Analyse refusée : " + m }); return;
  }
  const texte = (d.content || []).filter((b) => b.type === "text").map((b) => b.text).join("").replace(/```json|```/g, "").trim();
  const TYPES = ["projet", "dossier", "loi", "vigilance", "doc", "histo", "moneta"], VERDICTS = ["confirme", "contredit", "a_verifier", "question"];
  let elements = [];
  const coupee = d.stop_reason === "max_tokens";
  let recuperes = false, redites = 0, fermetures = [];
  const cle = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim().replace(/^(soit|ou|et) /, "");
  try {
    let bruts;
    try {
      const a = texte.indexOf("{"), b = texte.lastIndexOf("}");
      const o = JSON.parse(texte.slice(a, b + 1));
      bruts = Array.isArray(o.elements) ? o.elements : [];
      // v0.24 : un point n'est fermé que s'il figurait parmi les points ouverts envoyés, une seule fois, avec une réponse
      const vus = new Set();
      fermetures = (Array.isArray(o.fermetures) ? o.fermetures : [])
        .filter((f) => f && ouverts.some((x) => x.id === String(f.id)) && String(f.reponse || "").trim() && !vus.has(String(f.id)) && vus.add(String(f.id)))
        .map((f) => ({ id: String(f.id), reponse: String(f.reponse).trim().slice(0, 300), source: f.source === "ecran" ? "ecran" : "parole",
          issue: f.issue === "leve" ? "leve" : f.issue === "maintenu" ? "maintenu" : "incertain" }))
        // v0.25 : une question n'est pas une réponse ; sur un point sensible, une réponse négative ne vaut jamais levée
        .filter((f) => !/\?\s*$/.test(f.reponse) && !/^\s*(est-ce qu|est ce qu|qu'est-ce|pourquoi|comment|combien)\b/i.test(f.reponse));
      fermetures.forEach((f) => { const pt = ouverts.find((x) => x.id === f.id); if (f.issue === "leve" && pt && pt.sensible && REFUS.test(" " + f.reponse.toLowerCase() + " ")) f.issue = "incertain"; });
    } catch (e) { bruts = elementsComplets(texte); recuperes = bruts.length > 0; }   // réponse coupée ou entourée de texte : on sauve ce qui est entier
    elements = bruts
      .filter((c) => c && c.texte)
      .map((c) => ({
        type: TYPES.includes(c.type) ? c.type : "vigilance",
        verdict: VERDICTS.includes(c.verdict) ? c.verdict : "a_verifier",
        texte: String(c.texte).slice(0, 600),
        gravite: ["bloquante", "haute", "moyenne", "basse"].includes(c.gravite) ? c.gravite : "moyenne",
        question: String(c.question || "").slice(0, 240),
        destinataire: c.destinataire === "confrere" ? "confrere" : "nous",   // v0.39
        repere: String(c.repere || "").slice(0, 160),
        piece: String(c.piece || "").slice(0, 240),
        extrait: String(c.extrait || "").slice(0, 500),
        article: String(c.article || "").slice(0, 120)
      }));
    // v0.17 : pas d'élément « documentation » sans documentation jointe, ni sans extrait ou sans titre
    elements = elements.filter((c) => c.type !== "doc" || (docs.length && c.extrait && c.piece));
    // v0.26 : pas d'élément « historique » sans historique joint ; un seul par réponse
    let nHisto = 0; elements = elements.filter((c) => c.type !== "histo" || (histo.length && ++nHisto <= 1));
    // v0.28 : pas d'élément « MONETA » sans clause étoile jointe ; un seul par réponse pendant l'échange
    let nMoneta = 0; elements = elements.filter((c) => c.type !== "moneta" || (etoiles.length && (prepa || ++nMoneta <= 1)));
    // v0.25 : la documentation hors sujet se tait ; un élément qui ne fait que le constater est écarté
    elements = elements.filter((c) => !(c.type === "doc" && /aucun(e)?\b[^.]{0,60}\b(ne se rapporte|ne concerne|ne traite|ne porte)|hors sujet|sans rapport/i.test(c.texte)));
    // v0.14 : en signature, seuls les écarts passent (ni confirmation ni question), quoi que réponde le modèle
    if (prepa) elements = elements.filter((c) => c.verdict !== "confirme");
    if (situation === "signature" && !prepa) elements = elements.filter((c) => c.verdict === "contredit" || c.verdict === "a_verifier");
    // v0.23 : un élément qui cite un document de la documentation est rangé « Documentation »
    const titresDoc = trouves.map((x) => cle(x.titre)).filter((t) => t.length >= 6);
    elements.forEach((c) => { if (c.type !== "doc" && c.extrait && c.piece && titresDoc.some((t) => cle(c.piece).startsWith(t))) c.type = "doc"; });
    // v0.23 : redites écartées par le serveur — même extrait de documentation, ou mêmes mots utiles qu'un élément déjà donné
    const anciens = (Array.isArray(corps.deja) ? corps.deja : []).slice(-200).map((t) => String(t).slice(0, 600));
    const pageRecente = Array.isArray(corps.dejaExtraits);
    const extraitsVus = (pageRecente ? corps.dejaExtraits : []).slice(-200).map(cle).filter((e) => e.length >= 20);
    const avant = elements.length;
    elements = elements.filter((c) => {
      const e = cle(c.extrait);
      if (c.type === "doc" && pageRecente) {
        if (e.length >= 20 && extraitsVus.some((v) => v.includes(e) || e.includes(v))) return false;
        extraitsVus.push(e); anciens.push(c.texte); return true;
      }
      if (redite(c.texte, anciens, c.type === "doc" ? 0.7 : c.verdict === "contredit" ? 0.66 : c.verdict === "question" ? 0.6 : 0.5)) return false;
      if (!prepa) anciens.push(c.texte);   // en préparation, les points d'une même liste ne s'écartent pas entre eux
      return true;
    });
    redites = avant - elements.length;
    // au plus deux éléments par type, quatre tirés du dossier (projet, autres pièces, vigilance), six en tout
    const parType = {}; let duDossier = 0;
    if (prepa) elements = elements.slice(0, 25);   // v0.39 : toutes les questions (douze jusqu'ici)
    else elements = elements.filter((c) => (parType[c.type] = (parType[c.type] || 0) + 1) <= 2)
      .filter((c) => c.type === "loi" || c.type === "doc" || c.type === "histo" || c.type === "moneta" || ++duDossier <= 4).slice(0, 6);
  } catch (e) { elements = []; }
  const commentaires = elements.map((c) => ({
    nature: c.verdict === "contredit" ? "alerte" : c.verdict === "question" ? "question" : "precision",
    texte: c.texte, repere: c.repere, piece: c.piece, extrait: c.extrait
  }));
  const u = d.usage || {};
  const blocsReflexion = (d.content || []).filter((b) => b.type === "thinking" || b.type === "redacted_thinking").length;
  console.log("réponse du modèle : " + (coupee ? "COUPÉE au plafond" : "complète") + ", " + (u.output_tokens || 0) + " jetons, " + texte.length + " caractères"
    + " ; réflexion " + (reflexionCoupee ? "coupée" : "NON coupée") + ", " + blocsReflexion + " bloc(s)" + (recuperes ? ", éléments récupérés un à un" : ""));
  console.log("analyse : documentation " + temoin.etat + " en " + temoin.ms + " ms, " + docs.length + " passage(s) joint(s), " + elements.filter((c) => c.type === "doc").length + " retenu(s) ; modèle " + (Date.now() - debut) + " ms ; " + elements.length + " élément(s), " + redites + " redite(s) écartée(s) ; " + ouverts.length + " point(s) ouvert(s) envoyé(s), " + fermetures.length + " réponse(s) dont " + fermetures.filter((f) => f.issue === "leve").length + " levée(s) et " + fermetures.filter((f) => f.issue === "maintenu").length + " maintenue(s), " + elements.filter((c) => c.gravite === "bloquante").length + " obstacle(s)" + " ; " + histo.length + " alerte(s) passée(s) jointe(s), " + etoiles.length + " clause(s) étoile(s) jointe(s), " + refus.length + " cas de refus" + (prepa ? " ; PRÉPARATION" : ""));
  // v0.29 : l'ÉTOILE et ses VARIANTES (repliées, par mots distinctifs) pour la colonne MONETA (arbitrages de JFD du 30/11/2026).
  // Chaque élément « moneta » reçoit la clause étoile de sa rubrique ; la page reçoit aussi, en « reperes », les étoiles jointes
  // (la rédaction de référence sur le point débattu, même sans écart) et, s'il y en a une, la rubrique sans étoile la plus proche.
  const reperes = [];
  try {
    const sansEtoile = await attenteSansEtoile;
    const cles = etoilesTrouvees.map((e) => ({ type_moneta: e.type_moneta, rubrique: e.rubrique }));
    if (sansEtoile && !cles.some((k) => k.type_moneta === sansEtoile.type_moneta && k.rubrique === sansEtoile.rubrique)) cles.push(sansEtoile);
    const vars = sqlDoc && cles.length ? await Promise.race([variantesDe(sqlDoc, cles).catch(() => ({})), new Promise((r) => setTimeout(() => r({}), DELAI_DOC_MS))]) : {};
    const sansA = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    etoilesTrouvees.forEach((e) => reperes.push({ rubrique: e.rubrique, type_moneta: e.type_moneta, titre: e.titre, article: e.article, etoile: String(e.texte).slice(0, 2500), variantes: vars[e.type_moneta + "|" + e.rubrique] || [] }));
    if (sansEtoile && (vars[sansEtoile.type_moneta + "|" + sansEtoile.rubrique] || []).length)
      reperes.push({ rubrique: sansEtoile.rubrique, type_moneta: sansEtoile.type_moneta, titre: sansEtoile.titre, article: sansEtoile.article, etoile: "", sans_etoile: true, variantes: vars[sansEtoile.type_moneta + "|" + sansEtoile.rubrique] });
    elements.forEach((c) => {
      if (c.type !== "moneta" || !etoilesTrouvees.length) return;
      const p = sansA(c.piece);
      const e = etoilesTrouvees.find((x) => p.includes(sansA(x.rubrique))) || etoilesTrouvees.find((x) => x.titre && p.includes(sansA(x.titre).slice(0, 40))) || etoilesTrouvees[0];
      c.rubrique = e.rubrique; c.etoile = String(e.texte).slice(0, 2500); c.variantes = vars[e.type_moneta + "|" + e.rubrique] || [];
    });
  } catch (x) { /* le complément MONETA ne bloque jamais l'analyse */ }
  res.status(200).json({
    elements,
    commentaires,
    situation,
    documentation: docs.length,
    redites,
    fermetures,
    preparation: prepa,
    historique: histo.length,
    moneta: { jointes: etoiles.length, rubriques: etoilesTrouvees.map((e) => e.rubrique), retenus: elements.filter((c) => c.type === "moneta").length, reperes },
    reponse: { coupee, jetons: (d.usage && d.usage.output_tokens) || 0, reflexion: !reflexionCoupee || blocsReflexion > 0 },
    doc: { etat: temoin.etat, ms: temoin.ms, titres: [...new Set(trouves.map((d) => String(d.titre || "").slice(0, 120)))].slice(0, 6), retenus: elements.filter((c) => c.type === "doc").length },
    plafond: etatPlafond,
    duree_ms: Date.now() - debut,
    modele: MODELE,
    cache: { lu: u.cache_read_input_tokens || 0, ecrit: u.cache_creation_input_tokens || 0 }
  });
};
