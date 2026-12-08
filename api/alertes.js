// COMMENTE — api/alertes.js — l'historique des alertes de l'étude (v0.26, 29/11/2026 ; arbitrages JFD des 27 et 28/11/2026)
//
// v0.30 (04/12/2026, arbitrage de JFD, vocal) : le VERSEMENT est RÉSERVÉ À L'ADMINISTRATEUR GÉNÉRAL (mot de passe de versement).
// Ce qui est versé ressort ensuite chez tout le monde (« Déjà rencontré ») et le masquage des noms n'est qu'une aide : tant que
// la brique d'anonymisation n'est pas branchée, une seule personne alimente cette mémoire commune. La lecture reste ouverte à tous.
//
// En fin de séance, COMMENTE propose de verser le journal des alertes pour constituer un historique des incidents et remarques
// récurrents ; le notaire décide. Sont gardés : le type d'acte, le thème (clause ou passage), la nature de l'alerte, la date,
// ce qui a été dit et l'alerte faite en réponse, et si l'acte a été signé. AUCUN NOM : ni client, ni confrère — la page masque
// les noms qu'elle reconnaît et fait RELIRE chaque ligne avant l'envoi ; le serveur refuse ce qui ressemble encore à une civilité suivie d'un nom.
//
// GET  : nombre d'alertes gardées, par type d'acte — toute personne à qui COMMENTE est ouvert.
// POST { action: "verser", mdp, rayon, issue, alertes: [{ theme, nature, propos, alerte }] } — réservé à l'administrateur général (v0.30).
// POST { action: "liste" }                 → les cinquante dernières (pour relecture)
// POST { action: "retirer", id, mdp }      → retire une alerte ; réservé à l'administrateur général (mot de passe de versement)
// v0.32 (08/12/2026, arbitrage de JFD du 04/12) : l'administrateur général est reconnu par sa connexion CARNET ; le mot de passe
// de versement reste accepté en secours.

const crypto = require("crypto");
const { verifierPersonne } = require("./_acces.js");
const { base, preparerAlertes, tableAbsente, RAYONS } = require("./_base.js");

const empreinte = (t) => crypto.createHash("sha256").update(String(t), "utf8").digest();
function bonMotDePasse(mdp) {
  const attendu = String(process.env.COMMENTE_MDP_DOC || "");
  return attendu.length >= 8 && crypto.timingSafeEqual(empreinte(mdp), empreinte(attendu));
}
const NATURES = ["contredit", "obstacle", "a_verifier", "question"], ISSUES = ["signe", "non_signe", ""];
// une civilité suivie d'un mot à majuscule : un nom a échappé à la relecture
const NOM_PROBABLE = /\b(M\.|MM\.|Mme|Mmes|Mlle|Monsieur|Madame|Mademoiselle|Maître|Maitre|Me|Docteur|Dr)\s+[A-ZÀ-Ý][\p{L}'-]+/u;
const propre = (t, n) => String(t || "").replace(/\u0000/g, "").replace(/\s+/g, " ").trim().slice(0, n);

module.exports = async function handler(req, res) {
  const qui = await verifierPersonne(req, "commente");
  if (!qui.ok) { if (qui.expire) res.setHeader("X-Acces", "carnet"); res.status(qui.code).json({ erreur: qui.message }); return; }
  const sql = base();
  if (req.method === "GET") {
    if (!sql) { res.status(200).json({ base: false, total: 0, rayons: {} }); return; }
    try {
      const l = await sql`SELECT rayon, COUNT(*)::int AS n FROM alerte_passee GROUP BY rayon`;
      const rayons = {}; let total = 0; l.forEach((x) => { rayons[x.rayon] = x.n; total += x.n; });
      res.status(200).json({ base: true, total, rayons });
    } catch (e) {
      if (tableAbsente(e)) { res.status(200).json({ base: true, total: 0, rayons: {} }); return; }
      res.status(502).json({ erreur: "La base ne répond pas." });
    }
    return;
  }
  if (req.method !== "POST") { res.status(405).json({ erreur: "Méthode non admise." }); return; }
  let c = req.body;
  if (typeof c === "string") { try { c = JSON.parse(c); } catch (e) { c = null; } }
  if (!c || typeof c !== "object") { res.status(400).json({ erreur: "Demande illisible." }); return; }
  if (!sql) { res.status(503).json({ erreur: "Base non branchée : la variable DATABASE_URL manque sur Vercel." }); return; }
  try {
    if (c.action === "verser") {
      if (!qui.admin && !bonMotDePasse(c.mdp)) { await new Promise((r) => setTimeout(r, 500)); res.status(403).json({ erreur: c.mdp ? "Mot de passe de versement refusé." : "Le versement des alertes est réservé à l'administrateur général." }); return; }
      const rayon = RAYONS[c.rayon] ? c.rayon : "", issue = ISSUES.includes(c.issue) ? c.issue : "";
      const lignes = (Array.isArray(c.alertes) ? c.alertes : []).slice(0, 40)
        .map((a) => ({ t: propre(a && a.theme, 200), n: NATURES.includes(a && a.nature) ? a.nature : "contredit", p: propre(a && a.propos, 500), a: propre(a && a.alerte, 700) }))
        .filter((a) => a.a.length >= 15);
      if (!rayon || !lignes.length) { res.status(400).json({ erreur: "Type d'acte ou alertes manquants." }); return; }
      const suspect = lignes.find((a) => NOM_PROBABLE.test(a.t + " " + a.p + " " + a.a));
      if (suspect) { res.status(422).json({ erreur: "Un nom semble rester dans une alerte (« " + (suspect.a.match(NOM_PROBABLE) || suspect.p.match(NOM_PROBABLE) || suspect.t.match(NOM_PROBABLE) || [""])[0].slice(0, 40) + " ») : rien n'a été versé. Corrigez la ligne puis renvoyez." }); return; }
      await preparerAlertes(sql);
      const par = qui.personne ? String(qui.personne.initiales || [qui.personne.prenom, qui.personne.nom].filter(Boolean).join(" ")).slice(0, 60) : "";
      await sql`INSERT INTO alerte_passee (rayon, theme, nature, propos, alerte, issue, versee_par)
        SELECT ${rayon}, x->>'t', x->>'n', x->>'p', x->>'a', ${issue}, ${par} FROM jsonb_array_elements(${JSON.stringify(lignes)}::jsonb) x`;
      console.log("historique des alertes : " + lignes.length + " alerte(s) versée(s), type d'acte " + rayon);
      res.status(200).json({ ok: true, versees: lignes.length }); return;
    }
    if (c.action === "liste") {
      let l = [];
      try { l = await sql`SELECT id, rayon, theme, nature, propos, alerte, issue, versee_le FROM alerte_passee ORDER BY versee_le DESC, id DESC LIMIT 50`; }
      catch (e) { if (!tableAbsente(e)) throw e; }
      res.status(200).json({ alertes: l }); return;
    }
    if (c.action === "retirer") {
      if (!qui.admin && !bonMotDePasse(c.mdp)) { await new Promise((r) => setTimeout(r, 500)); res.status(403).json({ erreur: "Mot de passe de versement refusé." }); return; }
      const id = Math.floor(Number(c.id) || 0);
      if (!id) { res.status(400).json({ erreur: "Alerte non désignée." }); return; }
      await sql`DELETE FROM alerte_passee WHERE id = ${id}`;
      res.status(200).json({ ok: true }); return;
    }
    res.status(400).json({ erreur: "Action inconnue." });
  } catch (e) {
    res.status(502).json({ erreur: "La base a refusé l'opération : " + String((e && e.message) || e).slice(0, 200) });
  }
};
