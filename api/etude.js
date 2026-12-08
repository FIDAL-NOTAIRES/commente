// COMMENTE — api/etude.js — ce que l'étude garde en commun (v0.30, 04/12/2026 ; arbitrages de JFD du 04/12/2026, vocal)
//
// 1. CAS DE REFUS DE SIGNER. Jusqu'à la v0.29, chaque poste gardait ses propres listes : une correction faite sur un poste
//    ne se voyait pas sur les autres. Désormais UNE SEULE LISTE par type d'acte, commune à toute l'étude. Tous la lisent ;
//    SEUL L'ADMINISTRATEUR GÉNÉRAL la modifie (mot de passe de versement, comme pour la documentation). Tant qu'aucune
//    liste commune n'est fixée pour un type d'acte, la page garde la proposition de COMMENTE.
//
// 2. POINTS GARDÉS d'un rendez-vous à l'autre. Jusqu'à la v0.29 : un fichier sur le poste. Désormais en BASE CENTRALE,
//    pour être repris depuis n'importe quel poste. Ce sont des éléments du dossier d'un client : ils ne sont relus que par
//    LA PERSONNE QUI A TENU LE RENDEZ-VOUS (celle qui les a gardés) et par l'ADMINISTRATEUR GÉNÉRAL (mot de passe de
//    versement). La personne est celle que CARNET reconnaît dans la connexion : son numéro figure dans la connexion signée
//    par CARNET, que _acces.js vient de faire vérifier — il ne peut donc pas être inventé par la page.
//
// 3. v0.32 (08/12/2026 ; arbitrages de JFD du 04/12, vocal, confirmés le 08/12) :
//    - POINTS GARDÉS EFFACÉS D'EUX-MÊMES AU BOUT DE 18 MOIS (les bonnes pratiques qui en sont nées restent, elles, pour toujours) ;
//    - BONNES PRATIQUES : à la garde des points d'un rendez-vous, COMMENTE (et non le collaborateur) les tire du rendez-vous, les
//      reformule en règle générale sans rien du client, écarte celles qui existent déjà (validées, en attente ou refusées pour de
//      bon) et ne propose QUE les nouvelles, directement à l'administrateur général. Celui-ci les voit avec leur ORIGINE
//      (collaborateur, dossier), peut en corriger le texte, puis valide, refuse (« Refus » : elle pourra revenir) ou refuse pour de
//      bon (« Refus définitif » : COMMENTE ne la repropose plus). La décision prise, l'origine est EFFACÉE. Une bonne pratique est
//      RATTACHÉE À LA NATURE DU DOSSIER du rendez-vous d'où elle est née (type d'acte) et ne ressort que dans les rendez-vous de ce
//      type. La liste complète n'est lue que par l'administrateur général.
//    - ADMINISTRATEUR GÉNÉRAL reconnu par sa connexion CARNET (profil « Admin général » ; CARNET le dit depuis le 08/12) ; le mot
//      de passe de versement reste accepté EN SECOURS.
//
// Même base que la documentation (DATABASE_URL) ; les tables sont créées par la fonction : aucune commande à taper.
//
// GET                                                  → { base, refus: { <type d'acte>: { texte, le } } }
// POST { action: "refus_poser", rayon, texte, mdp }    → fixe la liste commune d'un type d'acte        (administrateur général)
// POST { action: "refus_retirer", rayon, mdp }         → revient à la proposition de COMMENTE          (administrateur général)
// POST { action: "points_garder", dossier, contenu }   → garde les points du rendez-vous ; un même nom de dossier, pour une
//                                                        même personne, REMPLACE ce qui était gardé (le dernier état fait foi)
// POST { action: "points_liste" [, mdp] }              → ses propres rendez-vous ; avec le mot de passe : ceux de toute l'étude
// POST { action: "points_lire", id [, mdp] }           → le contenu, pour la personne qui l'a gardé ou l'administrateur général
// POST { action: "points_retirer", id [, mdp] }        → efface, mêmes personnes
// POST { action: "bp_proposer", id }                   → tire les bonnes pratiques nouvelles du rendez-vous gardé (appelé par la page
//                                                        juste après la garde, sans rien montrer au collaborateur)
// POST { action: "bp_attente" }                        → propositions en attente, avec leur origine        (administrateur général)
// POST { action: "bp_decider", id, decision, texte }   → « valider » | « refus » | « refus_definitif »     (administrateur général)
// POST { action: "bp_liste" }                          → bonnes pratiques validées, par type d'acte        (administrateur général)
// POST { action: "bp_retirer", id }                    → retire une bonne pratique validée                (administrateur général)
// GET  → aussi { admin, bp_attente } : la page sait si la personne est l'administrateur général et combien de propositions l'attendent

const crypto = require("crypto");
const { verifierPersonne } = require("./_acces.js");
const { base, tableAbsente, RAYONS } = require("./_base.js");

const empreinte = (t) => crypto.createHash("sha256").update(String(t), "utf8").digest();
function bonMotDePasse(mdp) {
  const attendu = String(process.env.COMMENTE_MDP_DOC || "");
  return attendu.length >= 8 && crypto.timingSafeEqual(empreinte(mdp), empreinte(attendu));
}
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const propre = (t, n) => String(t == null ? "" : t).replace(/\u0000/g, "").replace(/\s+/g, " ").trim().slice(0, n);

// les mêmes règles que la page : un cas par ligne, vingt cas au plus, 220 caractères par cas
function lignesRefus(t) {
  return String(t || "").replace(/\u0000/g, "").split(/\n+/).map((l) => l.replace(/^\s*[-•–]\s*/, "").replace(/\s+/g, " ").trim().slice(0, 220)).filter((l) => l.length >= 4).slice(0, 20);
}

// un point gardé ne porte que les champs que la page sait reprendre, chacun borné
const LONGUEURS = { type: 20, verdict: 20, gravite: 20, texte: 600, question: 240, repere: 200, piece: 200, extrait: 600, article: 200, sur: 300, h: 20, etat: 20, reponse: 300, srcRep: 20, hRep: 20, hFerme: 20, issue: 20 };
function pointPropre(q) {
  if (!q || typeof q !== "object") return null;
  const p = {};
  for (const k of Object.keys(LONGUEURS)) p[k] = String(q[k] == null ? "" : q[k]).replace(/\u0000/g, "").slice(0, LONGUEURS[k]);
  p.prepare = !!q.prepare && q.prepare !== "";
  return p.texte.trim() ? p : null;
}

let pret = false;
async function preparer(sql) {
  if (pret) return;
  await sql`CREATE TABLE IF NOT EXISTS refus_commun (
    rayon TEXT PRIMARY KEY, texte TEXT NOT NULL, modifie_le TIMESTAMPTZ NOT NULL DEFAULT NOW(), modifie_par TEXT NOT NULL DEFAULT '')`;
  await sql`CREATE TABLE IF NOT EXISTS point_garde (
    id BIGSERIAL PRIMARY KEY, personne_id INTEGER NOT NULL, personne TEXT NOT NULL DEFAULT '', dossier TEXT NOT NULL,
    acte TEXT NOT NULL DEFAULT '', situation TEXT NOT NULL DEFAULT '', n INTEGER NOT NULL DEFAULT 0,
    contenu JSONB NOT NULL, garde_le TIMESTAMPTZ NOT NULL DEFAULT NOW())`;
  await sql`CREATE INDEX IF NOT EXISTS point_garde_personne ON point_garde (personne_id, garde_le DESC)`;
  await sql`CREATE TABLE IF NOT EXISTS bonne_pratique (
    id BIGSERIAL PRIMARY KEY, rayon TEXT NOT NULL, texte TEXT NOT NULL, statut TEXT NOT NULL DEFAULT 'attente',
    origine_personne TEXT, origine_dossier TEXT, propose_le TIMESTAMPTZ NOT NULL DEFAULT NOW(), decide_le TIMESTAMPTZ, decide_par TEXT)`;
  await sql`CREATE INDEX IF NOT EXISTS bonne_pratique_rayon ON bonne_pratique (rayon, statut)`;
  pret = true;
}
// v0.32 : les points gardés s'effacent d'eux-mêmes au bout de dix-huit mois
async function purger(sql) {
  const n = await sql`DELETE FROM point_garde WHERE garde_le < NOW() - INTERVAL '18 months' RETURNING id`;
  if (n.length) console.log("points gardés : " + n.length + " rendez-vous de plus de dix-huit mois effacé(s)");
}

// ---------- v0.32 : bonnes pratiques ----------
const MODELE = process.env.COMMENTE_MODELE || "claude-haiku-5-5";
const NOM = /\b(M\.|MM\.|Mme|Mmes|Mlle|Monsieur|Madame|Mademoiselle|Maître|Maitre|Me|Docteur|Dr)\s+(?:(?:de|du|des|d'|le|la)\s*)?[A-ZÀ-Ý][\p{L}'-]+(?:\s+[A-ZÀ-Ý][\p{L}'-]+)?/gu;
const motsDe = (t) => new Set(String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z0-9]+/).filter((m) => m.length > 3));
// deux formulations d'une même pratique : au moins 70 % de mots utiles en commun (indice de Jaccard), en plus du tri fait par le modèle
function memePratique(a, b) {
  const A = motsDe(a), B = motsDe(b); if (!A.size || !B.size) return false;
  let c = 0; A.forEach((m) => { if (B.has(m)) c++; });
  return c / (A.size + B.size - c) >= 0.7;
}
const CONSIGNE_BP = `Tu aides un office notarial français à constituer ses BONNES PRATIQUES à partir des points relevés pendant un rendez-vous.
Tu reçois : le type d'acte, les points du rendez-vous (difficultés relevées, questions posées, réponses obtenues), et la liste des
bonnes pratiques DÉJÀ CONNUES de l'étude pour ce type d'acte (validées, en attente ou écartées).
Tire au plus TROIS bonnes pratiques NOUVELLES, utiles pour les futurs rendez-vous du même type d'acte :
- chacune est une règle de conduite GÉNÉRALE, à l'impératif ou à l'infinitif, en une ou deux phrases (300 caractères au plus) ;
- AUCUN élément propre au client ou au dossier : ni nom, ni adresse, ni montant, ni date, ni référence cadastrale, ni nom de société ;
- n'en propose AUCUNE qui reprend, même en d'autres mots, une pratique déjà connue ;
- rien d'évident ou de banal (« lire l'acte », « vérifier l'identité ») ; seulement ce que ce rendez-vous apprend vraiment.
Si le rendez-vous n'apprend rien de nouveau, rends une liste vide.
Réponds UNIQUEMENT par un objet JSON : {"pratiques":[{"texte":"…"}]}`;
async function tirerPratiques(rayon, points, connues) {
  if (!process.env.ANTHROPIC_API_KEY) throw new Error("ANTHROPIC_API_KEY absente");
  const lignes = points.slice(0, 80).map((q) => "- " + [q.texte, q.question ? "Question : " + q.question : "", q.reponse ? "Réponse : " + q.reponse : "",
    q.etat === "bloquant" ? "(obstacle à la signature)" : q.issue === "maintenu" ? "(réponse qui ne règle pas le point)" : ""].filter(Boolean).join(" ").replace(NOM, "[nom]").slice(0, 700));
  const texte = "TYPE D'ACTE : " + (RAYONS[rayon] || rayon) + "\n\nPOINTS DU RENDEZ-VOUS :\n" + lignes.join("\n")
    + "\n\nBONNES PRATIQUES DÉJÀ CONNUES (ne pas reproposer) :\n" + (connues.length ? connues.map((t) => "- " + String(t).slice(0, 300)).join("\n") : "(aucune)");
  const r = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", signal: AbortSignal.timeout(25000),
    headers: { "x-api-key": process.env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: MODELE, max_tokens: 900, system: CONSIGNE_BP, messages: [{ role: "user", content: texte }] }) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((d.error && d.error.message) || "modèle indisponible (" + r.status + ")");
  const brut = ((d.content || []).find((x) => x.type === "text") || {}).text || "";
  const m = brut.match(/\{[\s\S]*\}/); let j = {}; try { j = m ? JSON.parse(m[0]) : {}; } catch (e) { j = {}; }
  return (Array.isArray(j.pratiques) ? j.pratiques : []).map((x) => propre(x && x.texte, 300).replace(NOM, "[nom]")).filter((t) => t.length >= 20).slice(0, 3);
}

// v0.32 : ASSISTANT lit le nombre de bonnes pratiques en attente (GET), avec la connexion CARNET de JFD — seule cette lecture est
// ouverte à son adresse ; ce qu'elle rend dépend toujours de la personne connectée (administrateur général, sinon zéro)
const ORIGINES = String(process.env.COMMENTE_ORIGINES || "https://assistant-ebon-phi.vercel.app").split(",").map((x) => x.trim()).filter(Boolean);
module.exports = async function handler(req, res) {
  const origine = String((req.headers && req.headers.origin) || "");
  if (ORIGINES.includes(origine)) { res.setHeader("Access-Control-Allow-Origin", origine); res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Headers", "X-Carnet-Jeton"); res.setHeader("Access-Control-Allow-Methods", "GET"); }
  if (req.method === "OPTIONS") { res.status(204).end(); return; }
  const qui = await verifierPersonne(req, "commente");
  if (!qui.ok) { if (qui.expire) res.setHeader("X-Acces", "carnet"); res.status(qui.code).json({ erreur: qui.message }); return; }
  res.setHeader("Cache-Control", "no-store");
  const sql = base();

  if (req.method === "GET") {
    if (!sql) { res.status(200).json({ base: false, refus: {}, admin: !!qui.admin }); return; }
    try {
      const l = await sql`SELECT rayon, texte, modifie_le FROM refus_commun`;
      const refus = {}; l.forEach((x) => { if (RAYONS[x.rayon]) refus[x.rayon] = { texte: x.texte, le: new Date(x.modifie_le).toISOString() }; });
      let attente = 0;
      if (qui.admin) { try { attente = (await sql`SELECT COUNT(*)::int AS n FROM bonne_pratique WHERE statut = 'attente'`)[0].n; } catch (e) { if (!tableAbsente(e)) throw e; } }
      res.status(200).json({ base: true, refus, admin: !!qui.admin, bp_attente: attente });
    } catch (e) {
      if (tableAbsente(e)) { res.status(200).json({ base: true, refus: {}, admin: !!qui.admin, bp_attente: 0 }); return; }
      res.status(502).json({ erreur: "La base ne répond pas." });
    }
    return;
  }
  if (req.method !== "POST") { res.status(405).json({ erreur: "Méthode non admise." }); return; }
  let c = req.body;
  if (typeof c === "string") { try { c = JSON.parse(c); } catch (e) { c = null; } }
  if (!c || typeof c !== "object") { res.status(400).json({ erreur: "Demande illisible." }); return; }
  if (!sql) { res.status(503).json({ erreur: "Base non branchée : la variable DATABASE_URL manque sur Vercel." }); return; }

  // la personne connectée : son numéro dans CARNET (lu dans la connexion que CARNET vient de reconnaître) et son nom
  const numero = Number((/^p\.(\d+)\./.exec(String(req.headers["x-carnet-jeton"] || "")) || [])[1]) || 0;
  const nom = qui.personne ? propre([qui.personne.prenom, qui.personne.nom].filter(Boolean).join(" "), 80) : "";
  // un mot de passe joint doit être le bon : on ne retombe pas en silence sur les droits ordinaires
  const avecMdp = c.mdp != null && c.mdp !== "";
  if (avecMdp && !bonMotDePasse(c.mdp)) { await attendre(500); res.status(403).json({ erreur: "Mot de passe de versement refusé." }); return; }
  const admin = avecMdp || !!qui.admin;   // v0.32 : reconnu par CARNET, le mot de passe restant accepté en secours

  try {
    // ---------- cas de refus de signer : la liste commune ----------
    if (c.action === "refus_poser" || c.action === "refus_retirer") {
      if (!admin) { res.status(403).json({ erreur: "La liste commune des cas de refus n'est modifiée que par l'administrateur général." }); return; }
      const rayon = RAYONS[c.rayon] ? c.rayon : "";
      if (!rayon) { res.status(400).json({ erreur: "Type d'acte inconnu." }); return; }
      await preparer(sql);
      if (c.action === "refus_retirer") {
        await sql`DELETE FROM refus_commun WHERE rayon = ${rayon}`;
        console.log("cas de refus : liste commune retirée, type d'acte " + rayon);
        res.status(200).json({ ok: true, rayon }); return;
      }
      const lignes = lignesRefus(c.texte);
      if (!lignes.length) { res.status(400).json({ erreur: "Liste vide : écrivez au moins un cas, un par ligne." }); return; }
      const texte = lignes.join("\n");
      const r = await sql`INSERT INTO refus_commun (rayon, texte, modifie_par) VALUES (${rayon}, ${texte}, ${nom})
        ON CONFLICT (rayon) DO UPDATE SET texte = EXCLUDED.texte, modifie_le = NOW(), modifie_par = EXCLUDED.modifie_par RETURNING modifie_le`;
      console.log("cas de refus : liste commune fixée, type d'acte " + rayon + ", " + lignes.length + " cas");
      res.status(200).json({ ok: true, rayon, texte, cas: lignes.length, le: new Date(r[0].modifie_le).toISOString() }); return;
    }

    // ---------- points gardés ----------
    if (!numero) { res.status(401).json({ erreur: "Connexion illisible : reconnectez-vous." }); return; }
    if (c.action === "points_garder") {
      const dossier = propre(c.dossier, 120), k = c.contenu;
      if (dossier.length < 2) { res.status(400).json({ erreur: "Indiquez le dossier (référence ou nom) : c'est lui qui permettra de retrouver ces points." }); return; }
      const points = (k && Array.isArray(k.points) ? k.points : []).slice(0, 200).map(pointPropre).filter(Boolean);
      if (!points.length) { res.status(400).json({ erreur: "Aucun point à garder." }); return; }
      const acte = RAYONS[k.acte] ? k.acte : "", situation = propre(k.situation, 40);
      const contenu = { outil: "commente", nature: "points", version: 1, enregistre: new Date().toISOString(), acte, situation, points };
      await preparer(sql); await purger(sql);
      const ancien = await sql`DELETE FROM point_garde WHERE personne_id = ${numero} AND lower(dossier) = lower(${dossier}) RETURNING id`;
      const r = await sql`INSERT INTO point_garde (personne_id, personne, dossier, acte, situation, n, contenu)
        VALUES (${numero}, ${nom}, ${dossier}, ${acte}, ${situation}, ${points.length}, ${JSON.stringify(contenu)}::jsonb) RETURNING id, garde_le`;
      console.log("points gardés : " + points.length + " point(s), type d'acte " + (acte || "?") + (ancien.length ? ", remplace un état précédent" : ""));
      res.status(200).json({ ok: true, id: Number(r[0].id), points: points.length, remplace: ancien.length > 0, le: new Date(r[0].garde_le).toISOString() }); return;
    }
    if (c.action === "points_liste") {
      let l = [];
      try { await purger(sql); } catch (e) { if (!tableAbsente(e)) throw e; }
      try { l = await sql`SELECT id, personne_id, personne, dossier, acte, situation, n, garde_le FROM point_garde
        WHERE (${admin}::boolean OR personne_id = ${numero}) ORDER BY garde_le DESC, id DESC LIMIT 200`; }
      catch (e) { if (!tableAbsente(e)) throw e; }
      res.status(200).json({ tous: admin, gardes: l.map((x) => ({ id: Number(x.id), mien: Number(x.personne_id) === numero, personne: x.personne, dossier: x.dossier, acte: x.acte, situation: x.situation, n: x.n, le: new Date(x.garde_le).toISOString() })) });
      return;
    }
    if (c.action === "points_lire" || c.action === "points_retirer") {
      const id = Math.floor(Number(c.id) || 0);
      if (!id) { res.status(400).json({ erreur: "Rendez-vous non désigné." }); return; }
      let l = [];
      try { l = await sql`SELECT id, personne_id, dossier, contenu, garde_le FROM point_garde WHERE id = ${id}`; }
      catch (e) { if (!tableAbsente(e)) throw e; }
      // même réponse que le rendez-vous existe ou non : on ne révèle rien à qui n'y a pas droit
      if (!l.length || (!admin && Number(l[0].personne_id) !== numero)) { res.status(404).json({ erreur: "Ces points ne sont pas à votre disposition : ils ne sont relus que par la personne qui a tenu le rendez-vous et par l'administrateur général." }); return; }
      if (c.action === "points_retirer") {
        await sql`DELETE FROM point_garde WHERE id = ${id}`;
        console.log("points gardés : un rendez-vous retiré");
        res.status(200).json({ ok: true }); return;
      }
      const contenu = typeof l[0].contenu === "string" ? JSON.parse(l[0].contenu) : l[0].contenu;
      res.status(200).json({ id, dossier: l[0].dossier, le: new Date(l[0].garde_le).toISOString(), contenu }); return;
    }
    // ---------- v0.32 : bonnes pratiques ----------
    if (c.action === "bp_proposer") {
      const id = Math.floor(Number(c.id) || 0);
      let l = [];
      try { l = await sql`SELECT personne_id, personne, dossier, acte, contenu FROM point_garde WHERE id = ${id}`; } catch (e) { if (!tableAbsente(e)) throw e; }
      if (!l.length || Number(l[0].personne_id) !== numero) { res.status(404).json({ erreur: "Rendez-vous introuvable." }); return; }
      const rayon = RAYONS[l[0].acte] ? l[0].acte : "";
      // rattachée à la nature du dossier : sans type d'acte, une bonne pratique ne saurait où ressortir
      if (!rayon) { res.status(200).json({ ok: true, proposees: 0, motif: "type d'acte non choisi" }); return; }
      const contenu = typeof l[0].contenu === "string" ? JSON.parse(l[0].contenu) : l[0].contenu;
      await preparer(sql);
      const connues = (await sql`SELECT texte FROM bonne_pratique WHERE rayon = ${rayon} AND statut IN ('attente', 'validee', 'refus_definitif') ORDER BY id DESC LIMIT 120`).map((x) => x.texte);
      let tirees;
      try { tirees = await tirerPratiques(rayon, (contenu && contenu.points) || [], connues); }
      catch (e) { console.log("bonnes pratiques : lecture impossible — " + e.message); res.status(200).json({ ok: false, proposees: 0, motif: String(e.message).slice(0, 160) }); return; }
      const nouvelles = tirees.filter((t, i, T) => !connues.some((k) => memePratique(k, t)) && !T.slice(0, i).some((k) => memePratique(k, t)));
      for (const t of nouvelles) await sql`INSERT INTO bonne_pratique (rayon, texte, origine_personne, origine_dossier) VALUES (${rayon}, ${t}, ${propre(l[0].personne, 80)}, ${propre(l[0].dossier, 120)})`;
      console.log("bonnes pratiques : " + nouvelles.length + " proposée(s) à l'administrateur général, type d'acte " + rayon);
      res.status(200).json({ ok: true, proposees: nouvelles.length }); return;   // la page n'en montre rien au collaborateur
    }
    if (/^bp_/.test(String(c.action || ""))) {
      if (!admin) { res.status(403).json({ erreur: "Les bonnes pratiques sont réservées à l'administrateur général." }); return; }
      await preparer(sql);
      if (c.action === "bp_attente") {
        const l = await sql`SELECT id, rayon, texte, origine_personne, origine_dossier, propose_le FROM bonne_pratique WHERE statut = 'attente' ORDER BY propose_le, id`;
        res.status(200).json({ propositions: l.map((x) => ({ id: Number(x.id), rayon: x.rayon, acte: RAYONS[x.rayon] || x.rayon, texte: x.texte, personne: x.origine_personne || "", dossier: x.origine_dossier || "", le: new Date(x.propose_le).toISOString() })) }); return;
      }
      if (c.action === "bp_decider") {
        const id = Math.floor(Number(c.id) || 0), dec = String(c.decision || "");
        if (!id || !["valider", "refus", "refus_definitif"].includes(dec)) { res.status(400).json({ erreur: "Décision illisible." }); return; }
        const texte = propre(c.texte, 300);
        let r;
        if (dec === "refus") r = await sql`DELETE FROM bonne_pratique WHERE id = ${id} AND statut = 'attente' RETURNING id`;   // pourra revenir
        else if (dec === "valider") {
          if (texte.length < 20) { res.status(400).json({ erreur: "Texte trop court : 20 caractères au moins." }); return; }
          r = await sql`UPDATE bonne_pratique SET statut = 'validee', texte = ${texte}, origine_personne = NULL, origine_dossier = NULL, decide_le = NOW(), decide_par = ${nom}
            WHERE id = ${id} AND statut = 'attente' RETURNING id`;
        } else r = await sql`UPDATE bonne_pratique SET statut = 'refus_definitif', texte = COALESCE(NULLIF(${texte.length >= 20 ? texte : ''}, ''), texte), origine_personne = NULL, origine_dossier = NULL, decide_le = NOW(), decide_par = ${nom}
            WHERE id = ${id} AND statut = 'attente' RETURNING id`;
        if (!r.length) { res.status(404).json({ erreur: "Proposition introuvable ou déjà tranchée." }); return; }
        console.log("bonnes pratiques : proposition " + id + " — " + dec);
        res.status(200).json({ ok: true, decision: dec }); return;
      }
      if (c.action === "bp_liste") {
        const l = await sql`SELECT id, rayon, texte, decide_le FROM bonne_pratique WHERE statut = 'validee' ORDER BY rayon, decide_le DESC, id DESC`;
        const d = (await sql`SELECT COUNT(*)::int AS n FROM bonne_pratique WHERE statut = 'refus_definitif'`)[0].n;
        res.status(200).json({ pratiques: l.map((x) => ({ id: Number(x.id), rayon: x.rayon, acte: RAYONS[x.rayon] || x.rayon, texte: x.texte, le: x.decide_le ? new Date(x.decide_le).toISOString() : null })), refus_definitifs: d }); return;
      }
      if (c.action === "bp_retirer") {
        const id = Math.floor(Number(c.id) || 0);
        const r = await sql`DELETE FROM bonne_pratique WHERE id = ${id} AND statut = 'validee' RETURNING id`;
        if (!r.length) { res.status(404).json({ erreur: "Bonne pratique introuvable." }); return; }
        res.status(200).json({ ok: true }); return;
      }
    }
    res.status(400).json({ erreur: "Action inconnue." });
  } catch (e) {
    res.status(502).json({ erreur: "La base a refusé l'opération : " + String((e && e.message) || e).slice(0, 200) });
  }
};
// pour les essais hors ligne
module.exports._remettre = () => { pret = false; };
