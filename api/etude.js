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
// Même base que la documentation (DATABASE_URL) ; les deux tables sont créées par la fonction : aucune commande à taper.
//
// GET                                                  → { base, refus: { <type d'acte>: { texte, le } } }
// POST { action: "refus_poser", rayon, texte, mdp }    → fixe la liste commune d'un type d'acte        (administrateur général)
// POST { action: "refus_retirer", rayon, mdp }         → revient à la proposition de COMMENTE          (administrateur général)
// POST { action: "points_garder", dossier, contenu }   → garde les points du rendez-vous ; un même nom de dossier, pour une
//                                                        même personne, REMPLACE ce qui était gardé (le dernier état fait foi)
// POST { action: "points_liste" [, mdp] }              → ses propres rendez-vous ; avec le mot de passe : ceux de toute l'étude
// POST { action: "points_lire", id [, mdp] }           → le contenu, pour la personne qui l'a gardé ou l'administrateur général
// POST { action: "points_retirer", id [, mdp] }        → efface, mêmes personnes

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
  pret = true;
}

module.exports = async function handler(req, res) {
  const qui = await verifierPersonne(req, "commente");
  if (!qui.ok) { if (qui.expire) res.setHeader("X-Acces", "carnet"); res.status(qui.code).json({ erreur: qui.message }); return; }
  res.setHeader("Cache-Control", "no-store");
  const sql = base();

  if (req.method === "GET") {
    if (!sql) { res.status(200).json({ base: false, refus: {} }); return; }
    try {
      const l = await sql`SELECT rayon, texte, modifie_le FROM refus_commun`;
      const refus = {}; l.forEach((x) => { if (RAYONS[x.rayon]) refus[x.rayon] = { texte: x.texte, le: new Date(x.modifie_le).toISOString() }; });
      res.status(200).json({ base: true, refus });
    } catch (e) {
      if (tableAbsente(e)) { res.status(200).json({ base: true, refus: {} }); return; }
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
  const admin = avecMdp;

  try {
    // ---------- cas de refus de signer : la liste commune ----------
    if (c.action === "refus_poser" || c.action === "refus_retirer") {
      if (!admin) { res.status(403).json({ erreur: "La liste commune des cas de refus n'est modifiée que par l'administrateur général (mot de passe de versement)." }); return; }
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
      await preparer(sql);
      const ancien = await sql`DELETE FROM point_garde WHERE personne_id = ${numero} AND lower(dossier) = lower(${dossier}) RETURNING id`;
      const r = await sql`INSERT INTO point_garde (personne_id, personne, dossier, acte, situation, n, contenu)
        VALUES (${numero}, ${nom}, ${dossier}, ${acte}, ${situation}, ${points.length}, ${JSON.stringify(contenu)}::jsonb) RETURNING id, garde_le`;
      console.log("points gardés : " + points.length + " point(s), type d'acte " + (acte || "?") + (ancien.length ? ", remplace un état précédent" : ""));
      res.status(200).json({ ok: true, id: Number(r[0].id), points: points.length, remplace: ancien.length > 0, le: new Date(r[0].garde_le).toISOString() }); return;
    }
    if (c.action === "points_liste") {
      let l = [];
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
    res.status(400).json({ erreur: "Action inconnue." });
  } catch (e) {
    res.status(502).json({ erreur: "La base a refusé l'opération : " + String((e && e.message) || e).slice(0, 200) });
  }
};
// pour les essais hors ligne
module.exports._remettre = () => { pret = false; };
