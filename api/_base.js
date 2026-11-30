// COMMENTE — api/_base.js — la base de documentation de l'étude (v0.17, 28/11/2026) et l'historique des alertes (v0.26, 29/11/2026)
//
// La documentation de COMMENTE (doctrine, notes, articles) vit dans une base Neon À PART de celle de CARNET :
// huit sites, huit réseaux — une base commune est le seul endroit que tous les postes atteignent.
// Seul le TEXTE est gardé, découpé en passages ; aucun fichier, aucune pièce de dossier, aucun nom de client.
//
//   DATABASE_URL (variable Vercel) — chaîne de connexion du projet Neon « commente ». Sans elle, COMMENTE marche comme avant.
//
// Les tables sont créées par la fonction elle-même au premier versement : aucune commande à taper dans Neon.
// Le fichier commence par un tiret bas : Vercel n'en fait pas une adresse publique.

let sql = null;
function base() {
  if (!process.env.DATABASE_URL) return null;
  if (!sql) { const { neon } = require("@neondatabase/serverless"); sql = neon(process.env.DATABASE_URL); }
  return sql;
}

// les rayons de la bibliothèque portent les mêmes intitulés que les types d'acte de la page (arbitrage du 27/11/2026 ; pas de rayon « général »)
const RAYONS = { vente: "Vente", promesse: "Promesse de vente", succession: "Succession", donation: "Projet de donation",
  matrimonial: "Organisation matrimoniale", bail: "Bail commercial", partage: "Partage", autre: "Autre" };

async function preparer(sql) {
  await sql`CREATE TABLE IF NOT EXISTS doc_document (
    id SERIAL PRIMARY KEY, rayon TEXT NOT NULL, titre TEXT NOT NULL, empreinte TEXT NOT NULL UNIQUE,
    caracteres INTEGER NOT NULL DEFAULT 0, passages INTEGER NOT NULL DEFAULT 0, complet BOOLEAN NOT NULL DEFAULT FALSE,
    verse_le TIMESTAMPTZ NOT NULL DEFAULT NOW(), verse_par TEXT NOT NULL DEFAULT '')`;
  await sql`CREATE TABLE IF NOT EXISTS doc_passage (
    id BIGSERIAL PRIMARY KEY, document_id INTEGER NOT NULL REFERENCES doc_document(id) ON DELETE CASCADE,
    ordre INTEGER NOT NULL DEFAULT 0, page INTEGER NOT NULL DEFAULT 0, texte TEXT NOT NULL,
    tsv tsvector GENERATED ALWAYS AS (to_tsvector('french', texte)) STORED)`;
  await sql`CREATE INDEX IF NOT EXISTS doc_passage_tsv ON doc_passage USING GIN (tsv)`;
  await sql`CREATE INDEX IF NOT EXISTS doc_passage_document ON doc_passage (document_id)`;
}

// une table absente (base neuve, rien encore versé) n'est pas une panne : la documentation est simplement vide
const tableAbsente = (e) => /does not exist|n'existe pas|42P01/i.test(String((e && (e.code || "")) + " " + (e && e.message)));

const MOTS_VIDES = new Set("alors aussi autre avec avoir bien cela cette comme dans dire donc elle elles encore entre etre faire fait faut leur leurs mais meme nous notre pour plus quand quel quelle sans sera sont sous tous tout toute toutes tres vous votre deja depuis puis ainsi celui celle ceux dont etait avait aura peut doit vont voila voici merci bonjour oui non parce quoi".split(" "));
const sansAccent = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
// mots utiles d'un propos : au moins quatre lettres, hors mots courants, sans doublon ; les accents sont gardés pour la recherche
function motsUtiles(texte, max) {
  const vus = new Set(), out = [];
  for (const m of String(texte || "").toLowerCase().match(/\p{L}{4,}/gu) || []) {
    const cle = sansAccent(m); if (MOTS_VIDES.has(cle) || vus.has(cle)) continue;
    vus.add(cle); out.push(m); if (out.length >= max) break;
  }
  return out;
}

// passages de la documentation qui se rapportent à ce qui vient d'être dit ; le rayon du type d'acte en cours passe devant.
// Un passage n'est retenu que s'il partage assez de mots utiles avec le propos : mieux vaut rien qu'un extrait hors sujet.
// v0.21 : le seuil monte avec la longueur du propos (trois mots communs pour un propos court, quatre à partir de neuf mots utiles,
// cinq à partir de seize) — avec quarante mots de recherche, trois mots communs se trouvaient dans presque n'importe quel passage.
async function chercherDoc(sql, propos, rayon, max) {
  const mots = motsUtiles(propos, 40);
  if (mots.length < 3) return [];
  const requete = mots.join(" | "), r = RAYONS[rayon] ? rayon : "";
  let lignes;
  try {
    lignes = await sql`SELECT p.texte, p.page, d.titre, d.rayon
      FROM doc_passage p JOIN doc_document d ON d.id = p.document_id, to_tsquery('french', ${requete}) q
      WHERE d.complet AND p.tsv @@ q
      ORDER BY ts_rank_cd(p.tsv, q) * (CASE WHEN d.rayon = ${r} THEN 2 ELSE 1 END) DESC LIMIT 24`;
  } catch (e) { if (tableAbsente(e)) return []; throw e; }
  const racines = mots.map((m) => sansAccent(m).slice(0, 6));
  const seuil = mots.length >= 16 ? 5 : mots.length >= 9 ? 4 : 3;
  return lignes.filter((l) => { const t = sansAccent(l.texte); return racines.filter((x) => t.includes(x)).length >= seuil; }).slice(0, max || 4);
}

// ---------- v0.26 : HISTORIQUE DES ALERTES (arbitrages JFD des 27 et 28/11/2026) ----------
// En fin de séance, le notaire peut verser le journal des alertes : ce qui a été dit et l'alerte faite en réponse, avec le type
// d'acte, le thème, la nature de l'alerte et la date. AUCUN NOM : ni client, ni confrère (la page masque et fait relire avant l'envoi).
// L'historique devient une source : les alertes passées proches de ce qui se dit sont jointes à l'analyse.
async function preparerAlertes(sql) {
  await sql`CREATE TABLE IF NOT EXISTS alerte_passee (
    id BIGSERIAL PRIMARY KEY, rayon TEXT NOT NULL, theme TEXT NOT NULL DEFAULT '', nature TEXT NOT NULL DEFAULT '', propos TEXT NOT NULL DEFAULT '',
    alerte TEXT NOT NULL, issue TEXT NOT NULL DEFAULT '', versee_le TIMESTAMPTZ NOT NULL DEFAULT NOW(), versee_par TEXT NOT NULL DEFAULT '',
    tsv tsvector GENERATED ALWAYS AS (to_tsvector('french', theme || ' ' || propos || ' ' || alerte)) STORED)`;
  await sql`CREATE INDEX IF NOT EXISTS alerte_passee_tsv ON alerte_passee USING GIN (tsv)`;
}
// alertes passées qui se rapportent à ce qui vient d'être dit ; celles du même type d'acte passent devant ; même exigence de mots communs
async function chercherAlertes(sql, propos, rayon, max) {
  const mots = motsUtiles(propos, 40);
  if (mots.length < 3) return [];
  const requete = mots.join(" | "), r = RAYONS[rayon] ? rayon : "";
  let lignes;
  try {
    lignes = await sql`SELECT a.id, a.rayon, a.theme, a.nature, a.propos, a.alerte, a.issue, a.versee_le
      FROM alerte_passee a, to_tsquery('french', ${requete}) q WHERE a.tsv @@ q
      ORDER BY ts_rank_cd(a.tsv, q) * (CASE WHEN a.rayon = ${r} THEN 2 ELSE 1 END) DESC LIMIT 12`;
  } catch (e) { if (tableAbsente(e)) return []; throw e; }
  const racines = mots.map((m) => sansAccent(m).slice(0, 6));
  const seuil = mots.length >= 16 ? 5 : mots.length >= 9 ? 4 : 3;
  return lignes.filter((l) => { const t = sansAccent(l.theme + " " + l.propos + " " + l.alerte); return racines.filter((x) => t.includes(x)).length >= seuil; }).slice(0, max || 2);
}

// ---------- v0.28 : CLAUSES ÉTOILES DE MONETA (pont du 30/11/2026) ----------
// Copie de travail des seules clauses ÉTOILES de MONETA (la rédaction de référence de l'étude, choisie à la main dans MONETA),
// relevée sur le Drive par api/moneta.js. MONETA reste la seule source de vérité : la table est entièrement remplacée à chaque
// actualisation. Texte NEUTRALISÉ par MONETA ([PRIX], [VENDEUR]…) : aucun nom de client ; le texte d'origine n'est jamais repris.
async function preparerEtoiles(sql) {
  await sql`CREATE TABLE IF NOT EXISTS moneta_etoile (
    id BIGSERIAL PRIMARY KEY, rayon TEXT NOT NULL, type_moneta TEXT NOT NULL, rubrique TEXT NOT NULL, article TEXT NOT NULL DEFAULT '',
    titre TEXT NOT NULL DEFAULT '', clause TEXT NOT NULL DEFAULT '', texte TEXT NOT NULL, choisie_le TEXT NOT NULL DEFAULT '',
    tsv tsvector GENERATED ALWAYS AS (to_tsvector('french', titre || ' ' || texte)) STORED)`;
  await sql`CREATE INDEX IF NOT EXISTS moneta_etoile_tsv ON moneta_etoile USING GIN (tsv)`;
  await sql`CREATE TABLE IF NOT EXISTS moneta_pont (id INTEGER PRIMARY KEY, actualise_le TIMESTAMPTZ NOT NULL DEFAULT NOW(), bilan JSONB NOT NULL DEFAULT '{}'::jsonb)`;
}
// clauses étoiles qui se rapportent à ce qui vient d'être dit ; celles du type d'acte en cours passent devant ; même exigence de mots communs
async function chercherEtoiles(sql, propos, rayon, max) {
  const mots = motsUtiles(propos, 40);
  if (mots.length < 3) return [];
  const requete = mots.join(" | "), r = RAYONS[rayon] ? rayon : "";
  let lignes;
  try {
    lignes = await sql`SELECT e.rayon, e.type_moneta, e.rubrique, e.article, e.titre, e.clause, e.texte
      FROM moneta_etoile e, to_tsquery('french', ${requete}) q WHERE e.tsv @@ q
      ORDER BY ts_rank_cd(e.tsv, q) * (CASE WHEN e.rayon = ${r} THEN 3 ELSE 1 END) DESC LIMIT 12`;
  } catch (e) { if (tableAbsente(e)) return []; throw e; }
  const racines = mots.map((m) => sansAccent(m).slice(0, 6));
  const seuil = mots.length >= 16 ? 5 : mots.length >= 9 ? 4 : 3;
  return lignes.filter((l) => { const t = sansAccent(l.titre + " " + l.texte); return racines.filter((x) => t.includes(x)).length >= seuil; }).slice(0, max || 2);
}

module.exports = { base, preparer, chercherDoc, preparerAlertes, chercherAlertes, preparerEtoiles, chercherEtoiles, motsUtiles, tableAbsente, RAYONS };
