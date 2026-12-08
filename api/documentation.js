// COMMENTE — api/documentation.js — la bibliothèque de documentation de l'étude (v0.17, 28/11/2026)
//
// GET  : état de la bibliothèque (documents versés, par rayon) — toute personne à qui COMMENTE est ouvert.
// POST : versement et retrait — réservés à l'ADMINISTRATEUR GÉNÉRAL (arbitrage du 27/11/2026). Il faut à la fois
//        être connecté par CARNET et donner le MOT DE PASSE DE VERSEMENT (variable Vercel COMMENTE_MDP_DOC ; arbitrage du 28/11/2026).
//   { action: "verifier", mdp }                                   → le mot de passe est-il le bon ?
//   { action: "ouvrir", mdp, rayon, titre, empreinte, caracteres } → crée le document (ou répond « deja » s'il est déjà versé)
//   { action: "passages", mdp, id, debut, passages: [{ page, texte }] } → ajoute une tranche de passages
//   { action: "clore", mdp, id }                                   → le document devient consultable
//   { action: "retirer", mdp, id }                                 → retire le document et ses passages
// v0.33 (08/12/2026, arbitrage de JFD du 08/12, vocal) : comme les autres gestes réservés, le versement reconnaît l'ADMINISTRATEUR
// GÉNÉRAL par sa CONNEXION CARNET (profil « Admin général ») ; le mot de passe de versement reste accepté EN SECOURS.
// Un mot de passe joint doit être le bon : on ne retombe pas en silence sur les droits ordinaires.
// Un document n'est consultable qu'une fois clos : un versement interrompu ne laisse rien de bancal dans les analyses.
// Seul le texte est gardé. La page découpe les documents en passages sur le poste ; aucun fichier ne transite.

const crypto = require("crypto");
const { verifierPersonne } = require("./_acces.js");
const { base, preparer, tableAbsente, RAYONS } = require("./_base.js");

const MAX_PASSAGE = 4000, MAX_TRANCHE = 250;
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const empreinte = (t) => crypto.createHash("sha256").update(String(t), "utf8").digest();
function bonMotDePasse(mdp) {
  const attendu = String(process.env.COMMENTE_MDP_DOC || "");
  return attendu.length >= 8 && crypto.timingSafeEqual(empreinte(mdp), empreinte(attendu));
}

module.exports = async function handler(req, res) {
  const qui = await verifierPersonne(req, "commente");
  if (!qui.ok) { if (qui.expire) res.setHeader("X-Acces", "carnet"); res.status(qui.code).json({ erreur: qui.message }); return; }
  const sql = base();
  const etatVide = { base: !!sql, versement: !!qui.admin || String(process.env.COMMENTE_MDP_DOC || "").length >= 8, admin: !!qui.admin, rayons: RAYONS, documents: [] };

  if (req.method === "GET") {
    if (!sql) { res.status(200).json(etatVide); return; }
    try {
      const documents = await sql`SELECT id, rayon, titre, empreinte, caracteres, passages, verse_le FROM doc_document WHERE complet ORDER BY rayon, titre`;
      res.status(200).json({ ...etatVide, documents });
    } catch (e) {
      if (tableAbsente(e)) { res.status(200).json(etatVide); return; }
      res.status(502).json({ erreur: "La base de documentation ne répond pas." });
    }
    return;
  }
  if (req.method !== "POST") { res.status(405).json({ erreur: "Méthode non admise." }); return; }
  let c = req.body;
  if (typeof c === "string") { try { c = JSON.parse(c); } catch (e) { c = null; } }
  if (!c || typeof c !== "object") { res.status(400).json({ erreur: "Demande illisible." }); return; }
  if (!sql) { res.status(503).json({ erreur: "Base de documentation non branchée : la variable DATABASE_URL manque sur Vercel." }); return; }
  const avecMdp = c.mdp != null && c.mdp !== "";
  if (avecMdp && !bonMotDePasse(c.mdp)) { await attendre(500); res.status(403).json({ erreur: "Mot de passe de versement refusé." }); return; }
  if (!qui.admin && !avecMdp) {
    if (!etatVide.versement) { res.status(503).json({ erreur: "Versement fermé : la variable COMMENTE_MDP_DOC manque sur Vercel (huit caractères au moins)." }); return; }
    await attendre(500); res.status(403).json({ erreur: "Le versement de la documentation est réservé à l'administrateur général." }); return;
  }

  try {
    if (c.action === "verifier") { await preparer(sql); res.status(200).json({ ok: true }); return; }
    if (c.action === "ouvrir") {
      const rayon = RAYONS[c.rayon] ? c.rayon : "", titre = String(c.titre || "").trim().slice(0, 240), emp = String(c.empreinte || "").trim().slice(0, 80);
      if (!rayon || !titre || !/^[a-f0-9]{16,80}$/.test(emp)) { res.status(400).json({ erreur: "Rayon, titre ou empreinte manquant." }); return; }
      await preparer(sql);
      const connu = await sql`SELECT id, complet, rayon FROM doc_document WHERE empreinte = ${emp}`;
      if (connu.length && connu[0].complet) { res.status(200).json({ deja: true, id: connu[0].id, rayon: connu[0].rayon }); return; }
      if (connu.length) await sql`DELETE FROM doc_document WHERE id = ${connu[0].id}`;   // versement précédent interrompu : on repart de zéro
      const par = qui.personne ? [qui.personne.prenom, qui.personne.nom].filter(Boolean).join(" ").slice(0, 120) : "";
      const r = await sql`INSERT INTO doc_document (rayon, titre, empreinte, caracteres, verse_par) VALUES (${rayon}, ${titre}, ${emp}, ${Math.max(0, Math.floor(Number(c.caracteres) || 0))}, ${par}) RETURNING id`;
      res.status(200).json({ id: r[0].id }); return;
    }
    const id = Math.floor(Number(c.id) || 0);
    if (!id) { res.status(400).json({ erreur: "Document non désigné." }); return; }
    if (c.action === "passages") {
      const debut = Math.max(0, Math.floor(Number(c.debut) || 0));
      const tranche = (Array.isArray(c.passages) ? c.passages : []).slice(0, MAX_TRANCHE)
        .map((p, i) => ({ o: debut + i, p: Math.max(0, Math.floor(Number(p && p.page) || 0)), t: String((p && p.texte) || "").replace(/\u0000/g, "").trim().slice(0, MAX_PASSAGE) }))
        .filter((p) => p.t.length > 30);
      const doc = await sql`SELECT complet FROM doc_document WHERE id = ${id}`;
      if (!doc.length || doc[0].complet) { res.status(409).json({ erreur: "Ce document n'est pas en cours de versement." }); return; }
      if (tranche.length) await sql`INSERT INTO doc_passage (document_id, ordre, page, texte)
        SELECT ${id}, (x->>'o')::int, (x->>'p')::int, x->>'t' FROM jsonb_array_elements(${JSON.stringify(tranche)}::jsonb) x`;
      res.status(200).json({ recus: tranche.length }); return;
    }
    if (c.action === "clore") {
      const n = await sql`SELECT COUNT(*)::int AS n FROM doc_passage WHERE document_id = ${id}`;
      if (!n[0].n) { await sql`DELETE FROM doc_document WHERE id = ${id}`; res.status(422).json({ erreur: "Aucun texte lisible dans ce document : rien n'a été versé." }); return; }
      await sql`UPDATE doc_document SET complet = TRUE, passages = ${n[0].n}, verse_le = NOW() WHERE id = ${id}`;
      res.status(200).json({ ok: true, passages: n[0].n }); return;
    }
    if (c.action === "retirer") { await sql`DELETE FROM doc_document WHERE id = ${id}`; res.status(200).json({ ok: true }); return; }
    res.status(400).json({ erreur: "Action inconnue." });
  } catch (e) {
    res.status(502).json({ erreur: "La base de documentation a refusé l'opération : " + String((e && e.message) || e).slice(0, 200) });
  }
};
