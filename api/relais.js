// COMMENTE — api/relais.js — le relais vers la tablette (v0.27, 29/11/2026 ; arbitrage JFD du 27/11/2026)
//
// Pendant un rendez-vous, le poste qui écoute pousse ses ALERTES vers une tablette posée devant le notaire. Règles arrêtées :
//   - l'alerte ne porte que son TEXTE COURT, sans nom de client (la page masque les noms, le serveur masque encore toute
//     civilité suivie d'un nom) ; aucune pièce, aucune transcription ;
//   - le relais est EFFACÉ à la fin du rendez-vous (action « clore ») ; par sûreté, tout relais de plus de douze heures est purgé ;
//   - v0.31 (04/12/2026, arbitrage de JFD : « code seul ») : la tablette ou le téléphone LIT le relais avec le SEUL CODE de huit
//     caractères, sans connexion par CARNET ; le code est tiré au hasard (31 signes possibles par caractère), ne vaut que le temps
//     du rendez-vous et ne donne à lire que des textes courts aux noms masqués. Ouvrir, alimenter et clore un relais restent
//     réservés à une personne connectée par CARNET (le poste).
// Même base que la documentation (DATABASE_URL), dans une table à part, créée par la fonction : aucune commande à taper.
//
// v0.30 (04/12/2026, arbitrage de JFD, vocal) : les QUESTIONS À POSER partent aussi vers la tablette (nature « question »), où
// elles s'affichent SOUS les obstacles et les contradictions. « pousser » rend le numéro de la ligne ; quand le point est fermé
// sur le poste, la page pousse une ligne « repondue » qui désigne ce numéro (ref) : la tablette grise la question.
//
// GET  ?seance=CODE&depuis=N → { ouverte, alertes: [{ id, nature, texte, h }] }   (la tablette interroge toutes les trois secondes)
// POST { action: "ouvrir" }                          → { seance }   code de huit caractères, à ouvrir sur la tablette
// POST { action: "pousser", seance, nature, texte }  → { ok, id }
// POST { action: "pousser", seance, nature: "repondue", ref } → { ok, id }
// v0.32 (08/12/2026, arbitrage de JFD du 04/12, vocal ; précisé le 08/12 : « pendant le rendez-vous, bien sûr ») : sous chaque
// question, la RÉPONSE DU CLIENT résumée en quelques mots, avec un point rouge quand elle pose problème pour le dossier.
// POST { action: "pousser", seance, nature: "reponse", ref, issue: "leve"|"maintenu"|"incertain", texte } → { ok, id }
//   (texte rangé sous la forme « ref|issue|résumé » ; la tablette le place sous la question désignée, la plus récente l'emporte)
// POST { action: "clore", seance }                   → { ok }       tout ce que portait le relais est effacé

const crypto = require("crypto");
const { verifierPersonne } = require("./_acces.js");
const { base, tableAbsente } = require("./_base.js");

const CODE = /^[a-z0-9]{8}$/, NATURES = ["alerte", "obstacle", "leve", "question", "repondue", "reponse"], ISSUES = ["leve", "maintenu", "incertain"];
const NOM = /\b(M\.|MM\.|Mme|Mmes|Mlle|Monsieur|Madame|Mademoiselle|Maître|Maitre|Me|Docteur|Dr)\s+(?:(?:de|du|des|d'|le|la)\s*)?[A-ZÀ-Ý][\p{L}'-]+(?:\s+[A-ZÀ-Ý][\p{L}'-]+)?/gu;
async function preparer(sql) {
  await sql`CREATE TABLE IF NOT EXISTS relais_alerte (
    id BIGSERIAL PRIMARY KEY, seance TEXT NOT NULL, nature TEXT NOT NULL, texte TEXT NOT NULL DEFAULT '', cree TIMESTAMPTZ NOT NULL DEFAULT NOW())`;
  await sql`CREATE INDEX IF NOT EXISTS relais_alerte_seance ON relais_alerte (seance, id)`;
}

module.exports = async function handler(req, res) {
  // v0.31 : la LECTURE (GET) se fait avec le seul code ; tout le reste demande une personne connectée par CARNET
  if (req.method !== "GET") {
    const qui = await verifierPersonne(req, "commente");
    if (!qui.ok) { if (qui.expire) res.setHeader("X-Acces", "carnet"); res.status(qui.code).json({ erreur: qui.message }); return; }
  }
  const sql = base();
  if (!sql) { res.status(503).json({ erreur: "Base non branchée : le relais vers la tablette n'est pas disponible." }); return; }
  res.setHeader("Cache-Control", "no-store");
  try {
    if (req.method === "GET") {
      const seance = String((req.query && req.query.seance) || "").toLowerCase(), depuis = Math.max(0, Math.floor(Number(req.query && req.query.depuis) || 0));
      if (!CODE.test(seance)) { res.status(400).json({ erreur: "Code de relais invalide." }); return; }
      let l = [];
      try { l = await sql`SELECT id, nature, texte, cree FROM relais_alerte WHERE seance = ${seance} AND (id > ${depuis} OR nature = 'ouverture') ORDER BY id LIMIT 200`; }
      catch (e) { if (!tableAbsente(e)) throw e; }
      const ouverte = l.some((x) => x.nature === "ouverture");
      if (!ouverte) await new Promise((r) => setTimeout(r, 400));   // v0.31 : un code qui n'ouvre rien répond lentement (essais de codes au hasard)
      res.status(200).json({ ouverte, alertes: l.filter((x) => x.nature !== "ouverture" && Number(x.id) > depuis).map((x) => ({ id: Number(x.id), nature: x.nature, texte: x.texte, h: new Date(x.cree).toISOString() })) });
      return;
    }
    if (req.method !== "POST") { res.status(405).json({ erreur: "Méthode non admise." }); return; }
    let c = req.body;
    if (typeof c === "string") { try { c = JSON.parse(c); } catch (e) { c = null; } }
    if (!c || typeof c !== "object") { res.status(400).json({ erreur: "Demande illisible." }); return; }
    if (c.action === "ouvrir") {
      await preparer(sql);
      await sql`DELETE FROM relais_alerte WHERE cree < NOW() - INTERVAL '12 hours'`;
      const seance = Array.from(crypto.randomBytes(8), (o) => "abcdefghjkmnpqrstuvwxyz23456789"[o % 31]).join("");
      await sql`INSERT INTO relais_alerte (seance, nature) VALUES (${seance}, 'ouverture')`;
      res.status(200).json({ seance }); return;
    }
    const seance = String(c.seance || "").toLowerCase();
    if (!CODE.test(seance)) { res.status(400).json({ erreur: "Code de relais invalide." }); return; }
    if (c.action === "clore") {
      const n = await sql`DELETE FROM relais_alerte WHERE seance = ${seance} RETURNING id`;
      console.log("relais : séance close, " + n.length + " ligne(s) effacée(s)");
      res.status(200).json({ ok: true, effacees: n.length }); return;
    }
    if (c.action === "pousser") {
      const nature = NATURES.includes(c.nature) ? c.nature : "alerte";
      const ref = nature === "repondue" || nature === "reponse" ? Math.floor(Number(c.ref) || 0) : 0;
      if ((nature === "repondue" || nature === "reponse") && ref < 1) { res.status(400).json({ erreur: "Question non désignée." }); return; }
      const court = String(c.texte || "").replace(/\u0000/g, "").replace(/\s+/g, " ").trim().replace(NOM, "[nom]").slice(0, 240);
      const texte = nature === "repondue" ? String(ref)
        : nature === "reponse" ? ref + "|" + (ISSUES.includes(c.issue) ? c.issue : "incertain") + "|" + court.slice(0, 200).replace(/\|/g, "/")
        : court;
      if (nature !== "repondue" && court.length < 4) { res.status(400).json({ erreur: nature === "reponse" ? "Réponse vide." : "Alerte vide." }); return; }
      const o = await sql`SELECT 1 FROM relais_alerte WHERE seance = ${seance} AND nature = 'ouverture' LIMIT 1`;
      if (!o.length) { res.status(410).json({ erreur: "Ce relais est terminé." }); return; }
      const n = await sql`INSERT INTO relais_alerte (seance, nature, texte) VALUES (${seance}, ${nature}, ${texte}) RETURNING id`;
      res.status(200).json({ ok: true, id: Number(n[0].id) }); return;
    }
    res.status(400).json({ erreur: "Action inconnue." });
  } catch (e) {
    res.status(502).json({ erreur: "Le relais a refusé l'opération : " + String((e && e.message) || e).slice(0, 200) });
  }
};
