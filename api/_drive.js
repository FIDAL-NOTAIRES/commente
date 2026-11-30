// COMMENTE — api/_drive.js — lecture du Drive côté serveur, par le compte de service de l'étude (v0.28, 30/11/2026)
//
// Compte de service outils@fidal-apps.iam.gserviceaccount.com (projet Google Cloud « FIDAL - Apps », celui de MARTEAU),
// clé JSON dans la variable Vercel GOOGLE_COMPTE_SERVICE. Le compte ne voit QUE ce que JFD partage avec lui : pour le pont
// avec MONETA, le dossier « MONETA » du Drive de JFD, partagé en LECTURE seule.
// Portée « drive.readonly » : COMMENTE ne peut rien écrire, rien déplacer, rien effacer sur le Drive.
// Aucune dépendance : le jeton est signé ici (RS256), comme dans MARTEAU (lib/google.js).
// Le fichier commence par un tiret bas : Vercel n'en fait pas une adresse publique.

const crypto = require("crypto");
const PORTEE = "https://www.googleapis.com/auth/drive.readonly", DRIVE = "https://www.googleapis.com/drive/v3/files";
let cache = null;   // { jeton, expire }

function compte() {
  const brut = process.env.GOOGLE_COMPTE_SERVICE;
  if (!brut) { const e = new Error("la variable GOOGLE_COMPTE_SERVICE manque sur Vercel"); e.code = "sans_compte"; throw e; }
  let c; try { c = JSON.parse(brut); } catch (e) { throw new Error("la variable GOOGLE_COMPTE_SERVICE n'est pas la clé JSON complète du compte de service"); }
  if (!c.client_email || !c.private_key) throw new Error("la variable GOOGLE_COMPTE_SERVICE est incomplète (client_email ou private_key manquant)");
  return c;
}
const b64url = (b) => Buffer.from(b).toString("base64").replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");

async function jeton() {
  if (cache && cache.expire > Date.now() + 60000) return cache.jeton;
  const c = compte(), maintenant = Math.floor(Date.now() / 1000);
  const tete = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const corps = b64url(JSON.stringify({ iss: c.client_email, scope: PORTEE, aud: "https://oauth2.googleapis.com/token", iat: maintenant, exp: maintenant + 3600 }));
  const signature = crypto.createSign("RSA-SHA256").update(tete + "." + corps).sign(c.private_key);
  const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: tete + "." + corps + "." + b64url(signature) }) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error("Google a refusé la clé du compte de service : " + (d.error_description || d.error || r.status));
  cache = { jeton: d.access_token, expire: Date.now() + (d.expires_in || 3600) * 1000 };
  return cache.jeton;
}
async function appel(url) {
  const r = await fetch(url, { headers: { Authorization: "Bearer " + (await jeton()) } });
  if (!r.ok) { const d = await r.json().catch(() => ({})); const e = new Error("Drive : " + ((d.error && d.error.message) || r.status)); e.status = r.status; throw e; }
  return r;
}
const echapQ = (t) => String(t).replace(/\\/g, "\\\\").replace(/'/g, "\\'");
// fichiers ou dossiers visibles du compte, par nom (et dans un dossier parent si donné)
async function chercher(nom, parent, dossier) {
  let q = "name = '" + echapQ(nom) + "' and trashed = false" + (dossier ? " and mimeType = 'application/vnd.google-apps.folder'" : "");
  if (parent) q += " and '" + parent + "' in parents";
  const r = await appel(DRIVE + "?q=" + encodeURIComponent(q) + "&fields=files(id,name,modifiedTime,owners(emailAddress))&pageSize=20&supportsAllDrives=true&includeItemsFromAllDrives=true");
  return (await r.json()).files || [];
}
async function lireJson(id) { const r = await appel(DRIVE + "/" + id + "?alt=media&supportsAllDrives=true"); return r.json(); }
async function compteEmail() { return compte().client_email; }

module.exports = { chercher, lireJson, compteEmail, _videCache: () => { cache = null; } };
