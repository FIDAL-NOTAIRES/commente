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
//
// v0.40 (18/12/2026, arbitrage de JFD du 18/12, vocal : « si tu me valides ça et puis le code, OK ») : TÉLÉPHONE PAR QR CODE.
// Le poste affiche un QR code (jeton à usage unique, valable cinq minutes) ; le téléphone qui le lit reçoit un CODE À QUATRE
// CHIFFRES qu'il affiche ; ce code est TAPÉ SUR LE POSTE ; alors seulement le téléphone lit le relais, sans aucune connexion à
// faire de son côté. Le poste voit « téléphone connecté » et peut le COUPER à tout moment. Le téléphone ne reçoit jamais la
// connexion CARNET du poste : il ne reçoit qu'une clé qui ouvre la lecture de CE relais, et rien d'autre.
// POST { action: "qr", seance }                      → { jeton, expire }                       (poste, CARNET)
// GET  ?appairer=JETON                               → { code } la première fois, puis refus   (téléphone, sans connexion)
//   (la clé de lecture est rendue avec le code, une seule fois)
// POST { action: "confirmer", jeton, code }          → { ok }   cinq essais au plus             (poste, CARNET)
// GET  ?cle=CLE&depuis=N                             → { attente } | { coupe } | lecture du relais comme avec le code
// POST { action: "appareil", seance }                → { attente, connecte }                    (poste, CARNET)
// POST { action: "couper", seance }                  → { ok }   le téléphone ne lit plus rien    (poste, CARNET)

const crypto = require("crypto");
const { verifierPersonne } = require("./_acces.js");
const { base, tableAbsente } = require("./_base.js");

const CODE = /^[a-z0-9]{8}$/, NATURES = ["alerte", "obstacle", "leve", "question", "repondue", "reponse"], ISSUES = ["leve", "maintenu", "incertain"];
const NOM = /\b(M\.|MM\.|Mme|Mmes|Mlle|Monsieur|Madame|Mademoiselle|Maître|Maitre|Me|Docteur|Dr)\s+(?:(?:de|du|des|d'|le|la)\s*)?[A-ZÀ-Ý][\p{L}'-]+(?:\s+[A-ZÀ-Ý][\p{L}'-]+)?/gu;
async function preparer(sql) {
  await sql`CREATE TABLE IF NOT EXISTS relais_alerte (
    id BIGSERIAL PRIMARY KEY, seance TEXT NOT NULL, nature TEXT NOT NULL, texte TEXT NOT NULL DEFAULT '', cree TIMESTAMPTZ NOT NULL DEFAULT NOW())`;
  await sql`CREATE INDEX IF NOT EXISTS relais_alerte_seance ON relais_alerte (seance, id)`;
  await sql`CREATE TABLE IF NOT EXISTS relais_appareil (
    jeton TEXT PRIMARY KEY, seance TEXT NOT NULL, code TEXT, cle TEXT UNIQUE, etat TEXT NOT NULL DEFAULT 'qr', essais INTEGER NOT NULL DEFAULT 0,
    cree TIMESTAMPTZ NOT NULL DEFAULT NOW(), lu TIMESTAMPTZ)`;
}
const hasard = (n) => Array.from(crypto.randomBytes(n), (o) => "abcdefghjkmnpqrstuvwxyz23456789"[o % 31]).join("");
const JETON = /^[a-z0-9]{24}$/, CLE = /^[a-z0-9]{32}$/;
async function lireRelais(sql, seance, depuis) {
  let l = [];
  try { l = await sql`SELECT id, nature, texte, cree FROM relais_alerte WHERE seance = ${seance} AND (id > ${depuis} OR nature = 'ouverture') ORDER BY id LIMIT 200`; }
  catch (e) { if (!tableAbsente(e)) throw e; }
  return { ouverte: l.some((x) => x.nature === "ouverture"), alertes: l.filter((x) => x.nature !== "ouverture" && Number(x.id) > depuis).map((x) => ({ id: Number(x.id), nature: x.nature, texte: x.texte, h: new Date(x.cree).toISOString() })) };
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
    if (req.method === "GET" && req.query && (req.query.appairer || req.query.cle)) {
      const lent = () => new Promise((r) => setTimeout(r, 400));
      if (req.query.appairer) {   // v0.40 : le téléphone vient de lire le QR code
        const jeton = String(req.query.appairer).toLowerCase();
        if (!JETON.test(jeton)) { await lent(); res.status(400).json({ erreur: "QR code illisible : refaites-le sur le poste." }); return; }
        let l = [];
        try { l = await sql`SELECT seance, etat, cree FROM relais_appareil WHERE jeton = ${jeton}`; } catch (e) { if (!tableAbsente(e)) throw e; }
        if (!l.length || l[0].etat !== "qr" || Date.now() - new Date(l[0].cree).getTime() > 5 * 60000) { await lent(); res.status(410).json({ erreur: "Ce QR code a déjà servi ou a expiré : affichez-en un nouveau sur le poste." }); return; }
        const code = String(crypto.randomInt(0, 10000)).padStart(4, "0"), cle = hasard(32);
        const n = await sql`UPDATE relais_appareil SET etat = 'attente', code = ${code}, cle = ${cle} WHERE jeton = ${jeton} AND etat = 'qr' RETURNING jeton`;
        if (!n.length) { res.status(410).json({ erreur: "Ce QR code vient de servir sur un autre appareil." }); return; }
        res.status(200).json({ code, cle }); return;
      }
      const cle = String(req.query.cle).toLowerCase(), depuis = Math.max(0, Math.floor(Number(req.query.depuis) || 0));
      if (!CLE.test(cle)) { await lent(); res.status(400).json({ erreur: "Clé de lecture invalide." }); return; }
      let l = [];
      try { l = await sql`SELECT seance, etat FROM relais_appareil WHERE cle = ${cle}`; } catch (e) { if (!tableAbsente(e)) throw e; }
      if (!l.length || l[0].etat === "coupe") { await lent(); res.status(200).json({ coupe: true }); return; }
      if (l[0].etat !== "confirme") { res.status(200).json({ attente: true }); return; }
      await sql`UPDATE relais_appareil SET lu = NOW() WHERE cle = ${cle}`;
      res.status(200).json(await lireRelais(sql, l[0].seance, depuis)); return;
    }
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
    // ---------- v0.40 : téléphone par QR code ----------
    if (c.action === "qr") {
      await preparer(sql);
      const o = await sql`SELECT 1 FROM relais_alerte WHERE seance = ${seance} AND nature = 'ouverture' LIMIT 1`;
      if (!o.length) { res.status(410).json({ erreur: "Ce relais est terminé." }); return; }
      await sql`DELETE FROM relais_appareil WHERE (seance = ${seance} AND etat IN ('qr', 'attente')) OR cree < NOW() - INTERVAL '12 hours'`;   // un seul QR code valable à la fois
      const jeton = hasard(24);
      await sql`INSERT INTO relais_appareil (jeton, seance) VALUES (${jeton}, ${seance})`;
      res.status(200).json({ jeton, expire: new Date(Date.now() + 5 * 60000).toISOString() }); return;
    }
    if (c.action === "confirmer") {
      const jeton = String(c.jeton || "").toLowerCase(), code = String(c.code || "").replace(/\D/g, "");
      if (!JETON.test(jeton) || code.length !== 4) { res.status(400).json({ erreur: "Tapez les quatre chiffres affichés sur le téléphone." }); return; }
      const l = await sql`SELECT code, etat, essais FROM relais_appareil WHERE jeton = ${jeton} AND seance = ${seance}`;
      if (!l.length || l[0].etat === "qr") { res.status(409).json({ erreur: "Aucun téléphone n'a encore lu ce QR code." }); return; }
      if (l[0].etat !== "attente" || l[0].essais >= 5) { res.status(410).json({ erreur: "Trop d'essais ou code périmé : affichez un nouveau QR code." }); return; }
      if (l[0].code !== code) { await sql`UPDATE relais_appareil SET essais = essais + 1 WHERE jeton = ${jeton}`; await new Promise((r) => setTimeout(r, 500)); res.status(403).json({ erreur: "Code inexact : vérifiez les quatre chiffres du téléphone." }); return; }
      await sql`UPDATE relais_appareil SET etat = 'coupe' WHERE seance = ${seance} AND etat = 'confirme'`;   // un seul téléphone à la fois
      await sql`UPDATE relais_appareil SET etat = 'confirme' WHERE jeton = ${jeton}`;
      console.log("relais : téléphone connecté par QR code");
      res.status(200).json({ ok: true }); return;
    }
    if (c.action === "appareil") {
      let l = [];
      try { l = await sql`SELECT etat FROM relais_appareil WHERE seance = ${seance} AND etat IN ('qr', 'attente', 'confirme')`; } catch (e) { if (!tableAbsente(e)) throw e; }
      res.status(200).json({ lu: l.some((x) => x.etat === "attente"), connecte: l.some((x) => x.etat === "confirme") }); return;
    }
    if (c.action === "couper") {
      const n = await sql`UPDATE relais_appareil SET etat = 'coupe' WHERE seance = ${seance} AND etat <> 'coupe' RETURNING jeton`;
      console.log("relais : téléphone coupé par le poste");
      res.status(200).json({ ok: true, coupes: n.length }); return;
    }
    if (c.action === "clore") {
      try { await sql`DELETE FROM relais_appareil WHERE seance = ${seance}`; } catch (e) { if (!tableAbsente(e)) throw e; }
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
