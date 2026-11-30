// COMMENTE — api/moneta.js — le pont avec MONETA (v0.28, 30/11/2026)
//
// MONETA garde son clausier sur le Drive de JFD (dossier « MONETA » › « Clausier » › un dossier par type d'acte :
// clausier.json, le squelette, porte pour chaque rubrique la clause ÉTOILE choisie à la main ; le texte des clauses est dans
// « Rubriques/<numéro — titre>/rubrique.json », retrouvé par le sommaire du squelette).
// Ce pont relève les SEULES clauses étoiles et en garde une copie de travail dans la base de COMMENTE, où l'analyse les
// cherche en quelques millisecondes ; à chaque rendez-vous, celles qui se rapportent à ce qui se dit sont jointes, et la colonne
// MONETA de la page reçoit les écarts entre ce qui se dit (ou le projet) et la rédaction de référence de l'étude.
// MONETA reste la seule source de vérité : rien n'est écrit sur le Drive (lecture seule), et la copie est entièrement
// remplacée à chaque actualisation. Seul le texte NEUTRALISÉ est repris, jamais le texte d'origine.
//
// GET  : état du pont (nombre de clauses étoiles par type d'acte, date de la dernière actualisation) — toute personne connectée.
// POST { action: "actualiser", mdp } : relève MONETA — réservé à l'administrateur général (mot de passe de versement).
// Variables : DATABASE_URL (la base de COMMENTE), GOOGLE_COMPTE_SERVICE (la clé du compte de service), COMMENTE_MDP_DOC.

const crypto = require("crypto");
const { verifierPersonne } = require("./_acces.js");
const { base, preparerEtoiles, tableAbsente, RAYONS } = require("./_base.js");
const drive = require("./_drive.js");

// types d'acte de MONETA (codes et libellés de son code, version 3.17.4) → rayons de COMMENTE
const TYPES = [
  { code: "vente", libelle: "Vente", rayon: "vente" },
  { code: "promesse-unilaterale", libelle: "Promesse unilatérale de vente", rayon: "promesse" },
  { code: "promesse-synallagmatique", libelle: "Promesse synallagmatique de vente", rayon: "promesse" },
  { code: "statuts-sci", libelle: "Statuts de SCI", rayon: "autre" },
  { code: "donation-parts", libelle: "Donation de parts sociales", rayon: "donation" },
  { code: "donation-immeuble", libelle: "Donation d'immeuble", rayon: "donation" }
];
const MAX_TEXTE = 6000, PARALLELE = 8;
const empreinte = (t) => crypto.createHash("sha256").update(String(t), "utf8").digest();
function bonMotDePasse(mdp) {
  const attendu = String(process.env.COMMENTE_MDP_DOC || "");
  return attendu.length >= 8 && crypto.timingSafeEqual(empreinte(mdp), empreinte(attendu));
}
async function parLots(liste, f) { let i = 0; await Promise.all(Array.from({ length: Math.min(PARALLELE, liste.length) }, async () => { while (i < liste.length) await f(liste[i++]); })); }

// relève, pour un type d'acte, les clauses étoiles du clausier ; rend { etoiles: [...], rubriques, sansTexte }
async function releverType(idType, t) {
  const f = (await drive.chercher("clausier.json", idType))[0];
  if (!f) return { absent: true, etoiles: [], rubriques: 0, sansTexte: 0 };
  const sq = await drive.lireJson(f.id), rub = sq.rubriques || {}, titresArticles = {};
  (sq.articles || []).forEach((a) => (a.rubriques || []).forEach((id) => { titresArticles[id] = (a.num != null ? "Article " + a.num + " – " : "") + (a.titre || ""); }));
  const avecEtoile = Object.values(rub).filter((r) => r && r.etoile && r.etoile.clause);
  const etoiles = []; let sansTexte = 0;
  await parLots(avecEtoile, async (r) => {
    let clauses = Array.isArray(r.clauses) ? r.clauses : null;   // ancien clausier en un seul fichier : les clauses sont dans le squelette
    const s = sq.sommaire && sq.sommaire[r.id];
    if ((!clauses || !clauses.length) && s && s.fichier) { try { clauses = (await drive.lireJson(s.fichier)).clauses || []; } catch (e) { clauses = []; } }
    const c = (clauses || []).find((x) => x && x.id === r.etoile.clause);
    const texte = c && typeof c.texte === "string" ? c.texte.trim() : "";
    if (!texte) { sansTexte++; return; }
    etoiles.push({ rayon: t.rayon, type_moneta: t.code, rubrique: String(r.id), article: String(titresArticles[r.id] || r.article || "").slice(0, 200),
      titre: String(r.titre || "").slice(0, 240), clause: String(c.id), texte: texte.slice(0, MAX_TEXTE), choisie_le: String(r.etoile.choisie_le || "").slice(0, 40) });
  });
  return { etoiles, rubriques: Object.keys(rub).length, sansTexte };
}

module.exports = async function handler(req, res) {
  const qui = await verifierPersonne(req, "commente");
  if (!qui.ok) { if (qui.expire) res.setHeader("X-Acces", "carnet"); res.status(qui.code).json({ erreur: qui.message }); return; }
  const sql = base();
  const vide = { base: !!sql, compte: !!process.env.GOOGLE_COMPTE_SERVICE, total: 0, types: {}, actualise_le: null, bilan: null };
  if (req.method === "GET") {
    if (!sql) { res.status(200).json(vide); return; }
    try {
      const l = await sql`SELECT type_moneta, COUNT(*)::int AS n FROM moneta_etoile GROUP BY type_moneta`;
      const p = await sql`SELECT actualise_le, bilan FROM moneta_pont WHERE id = 1`;
      const types = {}; let total = 0; l.forEach((x) => { types[x.type_moneta] = x.n; total += x.n; });
      res.status(200).json({ ...vide, total, types, actualise_le: p[0] ? p[0].actualise_le : null, bilan: p[0] ? p[0].bilan : null, libelles: Object.fromEntries(TYPES.map((t) => [t.code, t.libelle])) });
    } catch (e) {
      if (tableAbsente(e)) { res.status(200).json(vide); return; }
      res.status(502).json({ erreur: "La base ne répond pas." });
    }
    return;
  }
  if (req.method !== "POST") { res.status(405).json({ erreur: "Méthode non admise." }); return; }
  let c = req.body;
  if (typeof c === "string") { try { c = JSON.parse(c); } catch (e) { c = null; } }
  if (!c || c.action !== "actualiser") { res.status(400).json({ erreur: "Action inconnue." }); return; }
  if (!sql) { res.status(503).json({ erreur: "Base non branchée : la variable DATABASE_URL manque sur Vercel." }); return; }
  if (!bonMotDePasse(c.mdp)) { await new Promise((r) => setTimeout(r, 500)); res.status(403).json({ erreur: "Mot de passe de versement refusé." }); return; }
  const debut = Date.now();
  try {
    const racines = await drive.chercher("MONETA", null, true);
    if (!racines.length) { res.status(404).json({ erreur: "Le dossier « MONETA » n'est pas visible du compte de service : partagez-le en lecture avec " + (await drive.compteEmail()) + "." }); return; }
    let clausier = null;
    for (const r of racines) { const x = (await drive.chercher("Clausier", r.id, true))[0]; if (x) { clausier = x; break; } }
    if (!clausier) { res.status(404).json({ erreur: "Le dossier « Clausier » est introuvable dans « MONETA »." }); return; }
    const bilan = { types: {}, rubriques: 0, sans_texte: 0 }, toutes = [];
    for (const t of TYPES) {
      const dos = (await drive.chercher(t.libelle, clausier.id, true))[0];
      if (!dos) { bilan.types[t.code] = { etat: "absent", etoiles: 0 }; continue; }
      const r = await releverType(dos.id, t);
      bilan.types[t.code] = { etat: r.absent ? "sans clausier" : "lu", rubriques: r.rubriques, etoiles: r.etoiles.length };
      bilan.rubriques += r.rubriques; bilan.sans_texte += r.sansTexte; toutes.push(...r.etoiles);
    }
    await preparerEtoiles(sql);
    // remplacement complet : MONETA fait foi ; une étoile retirée dans MONETA disparaît ici
    await sql`DELETE FROM moneta_etoile`;
    for (let i = 0; i < toutes.length; i += 200) {
      const lot = toutes.slice(i, i + 200);
      await sql`INSERT INTO moneta_etoile (rayon, type_moneta, rubrique, article, titre, clause, texte, choisie_le)
        SELECT x->>'rayon', x->>'type_moneta', x->>'rubrique', x->>'article', x->>'titre', x->>'clause', x->>'texte', x->>'choisie_le'
        FROM jsonb_array_elements(${JSON.stringify(lot)}::jsonb) x`;
    }
    bilan.duree_ms = Date.now() - debut; bilan.par = qui.personne ? String(qui.personne.initiales || "").slice(0, 20) : "";
    await sql`INSERT INTO moneta_pont (id, actualise_le, bilan) VALUES (1, NOW(), ${JSON.stringify(bilan)}::jsonb)
      ON CONFLICT (id) DO UPDATE SET actualise_le = NOW(), bilan = EXCLUDED.bilan`;
    console.log("pont MONETA : " + toutes.length + " clause(s) étoile(s) relevée(s) sur " + bilan.rubriques + " rubrique(s), " + bilan.duree_ms + " ms");
    res.status(200).json({ ok: true, total: toutes.length, bilan });
  } catch (e) {
    if (e.code === "sans_compte") { res.status(503).json({ erreur: "Pont non branché : " + e.message + "." }); return; }
    res.status(502).json({ erreur: "Relevé de MONETA impossible : " + String((e && e.message) || e).slice(0, 240) });
  }
};
