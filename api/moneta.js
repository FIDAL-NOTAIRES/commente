// COMMENTE — api/moneta.js — le pont avec MONETA (v0.28, 30/11/2026 ; v0.29, 30/11/2026)
//
// MONETA garde son clausier sur le Drive de JFD (dossier « MONETA » › « Clausier » › un dossier par type d'acte :
// clausier.json, le squelette, porte pour chaque rubrique la clause ÉTOILE choisie à la main ; le texte des clauses est dans
// « Rubriques/<numéro — titre>/rubrique.json », retrouvé par le sommaire du squelette).
// Le pont garde une copie de travail dans la base de COMMENTE, où l'analyse cherche en quelques millisecondes.
// MONETA reste la seule source de vérité : rien n'est écrit sur le Drive (lecture seule), et la copie est entièrement
// remplacée à chaque actualisation. Seul le texte rangé (neutralisé) est repris, jamais le texte d'origine.
//
// v0.29 (arbitrages de JFD du 30/11/2026, vocal) :
//  - VARIANTES : les autres clauses gardées dans MONETA sont relevées aussi (table moneta_variante). Elles ne sont jamais jointes
//    à l'analyse : la page les montre REPLIÉES sous l'étoile, par leurs seuls MOTS DISTINCTIFS (sens, contexte, nuage, mots propres
//    à la variante), le texte complet au clic. L'étoile reste la seule clause affichée en grand.
//  - RONDE DE NUIT : Vercel appelle GET /api/moneta chaque nuit vers 3 h (heure de Paris) (vercel.json, « crons ») avec l'en-tête
//    Authorization: Bearer <CRON_SECRET> ; le bouton « Actualiser depuis MONETA » reste pour une mise à jour immédiate.
//  - NUAGES : quand MONETA fournira le nuage de mots et d'idées d'une clause (champ « nuage », liste ou texte), il est repris
//    et entre dans la recherche.
//
// GET  : état du pont (clauses étoiles par type d'acte, variantes, dernière actualisation) — toute personne connectée.
// GET avec le secret de la ronde (en-tête Authorization) : relève MONETA (appel de Vercel, sans personne).
// POST { action: "actualiser" [, mdp] } : relève MONETA — réservé à l'administrateur général, reconnu par sa connexion CARNET
// (v0.35, arbitrage de JFD du 10/12/2026, comme la documentation), le mot de passe de versement restant accepté en secours.
// Variables : DATABASE_URL, GOOGLE_COMPTE_SERVICE, COMMENTE_MDP_DOC, CRON_SECRET (v0.29, pour la ronde de nuit).

const crypto = require("crypto");
const { verifierPersonne } = require("./_acces.js");
const { base, preparerEtoiles, tableAbsente, sansAccent, MOTS_VIDES } = require("./_base.js");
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
const MAX_TEXTE = 6000, MAX_VARIANTE = 3000, PARALLELE = 10;
const empreinte = (t) => crypto.createHash("sha256").update(String(t), "utf8").digest();
const egal = (a, b) => { const x = empreinte(a), y = empreinte(b); return crypto.timingSafeEqual(x, y); };
function bonMotDePasse(mdp) {
  const attendu = String(process.env.COMMENTE_MDP_DOC || "");
  return attendu.length >= 8 && egal(mdp, attendu);
}
function appelDeLaRonde(req) {
  const secret = String(process.env.CRON_SECRET || "");
  return secret.length >= 16 && egal(String(req.headers.authorization || ""), "Bearer " + secret);
}
async function parLots(liste, f) { let i = 0; await Promise.all(Array.from({ length: Math.min(PARALLELE, liste.length) }, async () => { while (i < liste.length) await f(liste[i++]); })); }

// ---------- mots distinctifs d'une variante (ce qui la sépare de l'étoile, ou des autres clauses de la rubrique) ----------
const SENS = { equilibree: "équilibrée", acquereur: "pro-acquéreur", vendeur: "pro-vendeur" };
const SENS_ANCIENS = { "protège l'acquéreur": "acquereur", "protège le vendeur": "vendeur", "équilibrée": "equilibree" };
const codeSens = (v) => SENS_ANCIENS[v] || (SENS[v] ? v : null);
function libelleSens(code, type) {
  const c = codeSens(code), puv = /unilat/.test(type);
  return c === "acquereur" && puv ? "pro-bénéficiaire" : c === "vendeur" && puv ? "pro-promettant" : c ? SENS[c] : "";
}
const listeNuage = (n) => (Array.isArray(n) ? n : typeof n === "string" ? n.split(/[,;\n]/) : []).map((x) => String(x || "").trim()).filter(Boolean).slice(0, 40);
const racine = (m) => sansAccent(m).replace(/[^a-z0-9\[\]]/g, "").slice(0, 6);
// mots trop généraux dans un acte pour distinguer deux rédactions
const VIDES_ACTE = new Set("pourra pourront devra devront pendant serait seront toute toutes celui celle ainsi lorsque lorsqu avant apres present presente presents presentes parties partie lequel laquelle lesquels compter compte cours article articles acte actes notaire ladite ledit lesdits lesdites susvise susvisee etant ayant mains titre cette ceux celles".split(" "));
function jetons(t) {
  const out = [];
  for (const m of String(t || "").match(/\[[^\]]{2,40}\]|\p{L}{5,}/gu) || []) { const k = sansAccent(m); if (!m.startsWith("[") && (MOTS_VIDES.has(k) || VIDES_ACTE.has(k))) continue; out.push(m); }
  return out;
}
function motsDistinctifs(c, reference, type, racinesReference) {
  const mots = [], refRac = racinesReference || new Set(jetons(reference ? reference.texte : "").map(racine));
  const s = libelleSens(c.sens, type); if (s && (!reference || codeSens(reference.sens) !== codeSens(c.sens))) mots.push(s);
  const refCtx = new Set((reference && reference.contextes) || []);
  (Array.isArray(c.contextes) ? c.contextes : []).filter((x) => x && !refCtx.has(x)).slice(0, 2).forEach((x) => mots.push(String(x)));
  const refNuage = new Set(listeNuage(reference && reference.nuage).map((x) => sansAccent(x)));
  listeNuage(c.nuage).filter((x) => !refNuage.has(sansAccent(x))).slice(0, 3).forEach((x) => mots.push(x));
  if (mots.length < 4) {
    const vus = new Set(), ordre = (m) => (m.startsWith("[") ? 0 : m.length >= 8 ? 1 : 2);
    for (const m of jetons(c.texte).map((m, i) => ({ m, i })).sort((a, b) => ordre(a.m) - ordre(b.m) || a.i - b.i).map((x) => x.m)) {
      const r = racine(m); if (refRac.has(r) || vus.has(r)) continue; vus.add(r);
      mots.push(m.startsWith("[") ? m : m.toLowerCase()); if (mots.length >= 4) break;
    }
  }
  return [...new Set(mots.map((x) => x.slice(0, 40)))].slice(0, 5);
}
// pour une rubrique sans étoile, la « référence » d'une clause est ce que la plupart des autres clauses ont en commun
function racinesCommunes(autres) {
  const comptes = new Map(); autres.forEach((a) => new Set(jetons(a.texte).map(racine)).forEach((r) => comptes.set(r, (comptes.get(r) || 0) + 1)));
  return new Set([...comptes].filter(([, n]) => n >= Math.max(1, Math.ceil(autres.length / 2))).map(([r]) => r));
}

// relève, pour un type d'acte, l'étoile et les variantes de chaque rubrique
async function releverType(idType, t) {
  const f = (await drive.chercher("clausier.json", idType))[0];
  if (!f) return { absent: true, etoiles: [], variantes: [], rubriques: 0, sansTexte: 0 };
  const sq = await drive.lireJson(f.id), rub = sq.rubriques || {}, titresArticles = {};
  (sq.articles || []).forEach((a) => (a.rubriques || []).forEach((id) => { titresArticles[id] = (a.num != null ? "Article " + a.num + " – " : "") + (a.titre || ""); }));
  const etoiles = [], variantes = []; let sansTexte = 0;
  // les rubriques qui ont des clauses : dans le squelette (ancien clausier en un seul fichier) ou dans leur fichier (stockage par rubrique, 3.8)
  const aLire = Object.values(rub).filter((r) => r && ((Array.isArray(r.clauses) && r.clauses.length) || (sq.sommaire && sq.sommaire[r.id] && sq.sommaire[r.id].fichier)));
  await parLots(aLire, async (r) => {
    let clauses = Array.isArray(r.clauses) && r.clauses.length ? r.clauses : null;
    const s = sq.sommaire && sq.sommaire[r.id];
    if (!clauses && s && s.fichier) { try { clauses = (await drive.lireJson(s.fichier)).clauses || []; } catch (e) { clauses = []; } }
    clauses = (clauses || []).filter((x) => x && typeof x.texte === "string" && x.texte.trim());
    if (!clauses.length) return;
    const commun = { rayon: t.rayon, type_moneta: t.code, rubrique: String(r.id), article: String(titresArticles[r.id] || r.article || "").slice(0, 200), titre: String(r.titre || "").slice(0, 240) };
    const idEtoile = r.etoile && r.etoile.clause, etoile = idEtoile ? clauses.find((x) => x.id === idEtoile) : null;
    if (idEtoile && !etoile) sansTexte++;
    if (etoile) etoiles.push({ ...commun, clause: String(etoile.id), texte: etoile.texte.trim().slice(0, MAX_TEXTE), choisie_le: String(r.etoile.choisie_le || "").slice(0, 40), nuage: listeNuage(etoile.nuage).join(", ").slice(0, 1500) });
    clauses.filter((x) => x !== etoile).forEach((c, i, liste) => {
      const mots = etoile ? motsDistinctifs(c, etoile, t.code) : motsDistinctifs(c, null, t.code, racinesCommunes(liste.filter((y) => y !== c)));
      variantes.push({ ...commun, clause: String(c.id || ""), texte: c.texte.trim().slice(0, MAX_VARIANTE), mots,
        pourquoi: String((c.indication && c.indication.texte) || "").slice(0, 300), avec_etoile: !!etoile, nuage: listeNuage(c.nuage).join(", ").slice(0, 1500) });
    });
  });
  return { etoiles, variantes, rubriques: Object.keys(rub).length, sansTexte };
}

// le relevé complet ; rend { total, variantes, bilan } ou lève une erreur { status, message }
async function relever(sql, par) {
  const debut = Date.now(), erreur = (status, message) => Object.assign(new Error(message), { status });
  const racines = await drive.chercher("MONETA", null, true);
  if (!racines.length) throw erreur(404, "Le dossier « MONETA » n'est pas visible du compte de service : partagez-le en lecture avec " + (await drive.compteEmail()) + ".");
  let clausier = null;
  for (const r of racines) { const x = (await drive.chercher("Clausier", r.id, true))[0]; if (x) { clausier = x; break; } }
  if (!clausier) throw erreur(404, "Le dossier « Clausier » est introuvable dans « MONETA ».");
  const bilan = { types: {}, rubriques: 0, sans_texte: 0, variantes: 0 }, toutes = [], vars = [];
  for (const t of TYPES) {
    const dos = (await drive.chercher(t.libelle, clausier.id, true))[0];
    if (!dos) { bilan.types[t.code] = { etat: "absent", etoiles: 0, variantes: 0 }; continue; }
    const r = await releverType(dos.id, t);
    bilan.types[t.code] = { etat: r.absent ? "sans clausier" : "lu", rubriques: r.rubriques, etoiles: r.etoiles.length, variantes: r.variantes.length };
    bilan.rubriques += r.rubriques; bilan.sans_texte += r.sansTexte; toutes.push(...r.etoiles); vars.push(...r.variantes);
  }
  bilan.variantes = vars.length;
  await preparerEtoiles(sql);
  // remplacement complet : MONETA fait foi ; une clause retirée dans MONETA disparaît ici
  await sql`DELETE FROM moneta_etoile`;
  await sql`DELETE FROM moneta_variante`;
  for (let i = 0; i < toutes.length; i += 200) {
    await sql`INSERT INTO moneta_etoile (rayon, type_moneta, rubrique, article, titre, clause, texte, choisie_le, nuage)
      SELECT x->>'rayon', x->>'type_moneta', x->>'rubrique', x->>'article', x->>'titre', x->>'clause', x->>'texte', x->>'choisie_le', x->>'nuage'
      FROM jsonb_array_elements(${JSON.stringify(toutes.slice(i, i + 200))}::jsonb) x`;
  }
  for (let i = 0; i < vars.length; i += 200) {
    await sql`INSERT INTO moneta_variante (rayon, type_moneta, rubrique, article, titre, clause, texte, mots, pourquoi, avec_etoile, nuage)
      SELECT x->>'rayon', x->>'type_moneta', x->>'rubrique', x->>'article', x->>'titre', x->>'clause', x->>'texte', x->'mots', x->>'pourquoi', (x->>'avec_etoile')::boolean, x->>'nuage'
      FROM jsonb_array_elements(${JSON.stringify(vars.slice(i, i + 200))}::jsonb) x`;
  }
  bilan.duree_ms = Date.now() - debut; bilan.par = par;
  await sql`INSERT INTO moneta_pont (id, actualise_le, bilan) VALUES (1, NOW(), ${JSON.stringify(bilan)}::jsonb)
    ON CONFLICT (id) DO UPDATE SET actualise_le = NOW(), bilan = EXCLUDED.bilan`;
  console.log("pont MONETA" + (par === "nuit" ? " (ronde de nuit)" : "") + " : " + toutes.length + " clause(s) étoile(s) et " + vars.length + " variante(s) relevée(s) sur " + bilan.rubriques + " rubrique(s), " + bilan.duree_ms + " ms");
  return { total: toutes.length, variantes: vars.length, bilan };
}
function erreurRelevé(res, e) {
  if (e.code === "sans_compte") { res.status(503).json({ erreur: "Pont non branché : " + e.message + "." }); return; }
  if (e.status) { res.status(e.status).json({ erreur: e.message }); return; }
  res.status(502).json({ erreur: "Relevé de MONETA impossible : " + String((e && e.message) || e).slice(0, 240) });
}

module.exports = async function handler(req, res) {
  const sql = base();
  // v0.29 : la ronde de nuit (Vercel, avec le secret) — avant tout contrôle de personne, puisque personne n'est connecté
  // Vercel l'appelle en GET sur /api/moneta avec l'en-tête Authorization: Bearer <CRON_SECRET> ; « ?nuit=1 » force l'essai à la main
  const ronde = req.method === "GET" && (appelDeLaRonde(req) || (req.query && req.query.nuit));
  if (ronde) {
    if (!appelDeLaRonde(req)) { res.status(401).json({ erreur: "Ronde de nuit refusée : secret absent ou faux (variable CRON_SECRET sur Vercel)." }); return; }
    if (!sql) { res.status(503).json({ erreur: "Base non branchée." }); return; }
    try { const r = await relever(sql, "nuit"); res.status(200).json({ ok: true, ...r }); }
    catch (e) { console.log("pont MONETA (ronde de nuit) en échec : " + String((e && e.message) || e).slice(0, 240)); erreurRelevé(res, e); }
    return;
  }
  const qui = await verifierPersonne(req, "commente");
  if (!qui.ok) { if (qui.expire) res.setHeader("X-Acces", "carnet"); res.status(qui.code).json({ erreur: qui.message }); return; }
  const vide = { base: !!sql, compte: !!process.env.GOOGLE_COMPTE_SERVICE, ronde: String(process.env.CRON_SECRET || "").length >= 16, total: 0, variantes: 0, types: {}, actualise_le: null, bilan: null };
  if (req.method === "GET") {
    if (!sql) { res.status(200).json(vide); return; }
    try {
      const l = await sql`SELECT type_moneta, COUNT(*)::int AS n FROM moneta_etoile GROUP BY type_moneta`;
      let nv = 0; try { nv = (await sql`SELECT COUNT(*)::int AS n FROM moneta_variante`)[0].n; } catch (e) { if (!tableAbsente(e)) throw e; }
      const p = await sql`SELECT actualise_le, bilan FROM moneta_pont WHERE id = 1`;
      const types = {}; let total = 0; l.forEach((x) => { types[x.type_moneta] = x.n; total += x.n; });
      res.status(200).json({ ...vide, total, variantes: nv, types, actualise_le: p[0] ? p[0].actualise_le : null, bilan: p[0] ? p[0].bilan : null, libelles: Object.fromEntries(TYPES.map((t) => [t.code, t.libelle])) });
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
  // v0.35 : un mot de passe joint doit être le bon (pas de repli silencieux) ; sans mot de passe, la connexion CARNET doit être
  // celle de l'administrateur général
  const avecMdp = c.mdp != null && c.mdp !== "";
  if (avecMdp ? !bonMotDePasse(c.mdp) : !qui.admin) {
    await new Promise((r) => setTimeout(r, 500));
    res.status(403).json({ erreur: avecMdp ? "Mot de passe de versement refusé." : "L'actualisation est réservée à l'administrateur général." }); return;
  }
  try { const r = await relever(sql, qui.personne ? String(qui.personne.initiales || "").slice(0, 20) || "main" : "main"); res.status(200).json({ ok: true, ...r }); }
  catch (e) { erreurRelevé(res, e); }
};
module.exports._essai = { motsDistinctifs, racinesCommunes, libelleSens, releverType };
