// COMMENTE — écart des redites (v0.23, 29/11/2026).
// Le modèle, malgré la consigne, redonne le même point à chaque analyse sous une autre formulation (essai réel du 29/11 :
// la règle des 9 m² donnée dix fois en trente secondes). Le serveur écarte donc lui-même un élément dont les mots utiles
// se retrouvent, pour l'essentiel, dans un élément déjà donné. Aucune donnée n'est gardée : la comparaison se fait sur la
// liste « déjà donnés » que la page envoie à chaque analyse.
const VIDES = new Set(("avec avant apres ainsi alors aussi autre autres avoir cette celle celui comme dans depuis donc dont elle elles entre etre "
  + "fait faire leur leurs mais meme moins plus pour quel quelle quels quelles sans selon sera serait soit sont sous tout toute tous toutes "
  + "tres votre vous nous cela ceci doit doivent peut peuvent faut bien bail acte point demander verifier confirmer confrere").split(" "));
function mots(texte) {
  const brut = String(texte || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/(\d)[\s\u00a0\u202f](?=\d{3}\b)/g, "$1");
  const liste = brut.match(/[a-z]{4,}|\d+(?:[.,]\d+)?/g) || [];
  return new Set(liste.map((m) => (/^[a-z]/.test(m) && m.length > 5 ? m.replace(/(es|s|e)$/, "") : m)).filter((m) => !VIDES.has(m)));
}
// vrai si « texte » redit un des éléments de « anciens » : la moitié de ses mots utiles (seuil réglable) déjà présents dans un même élément
function redite(texte, anciens, seuil) {
  const a = mots(texte); if (a.size < 3) return false;
  const s = seuil || 0.5;
  for (const ancien of anciens || []) {
    const b = mots(ancien); if (!b.size) continue;
    let communs = 0; for (const m of a) if (b.has(m)) communs++;
    if (communs / a.size >= s || (b.size >= 5 && communs / b.size >= 0.85)) return true;
  }
  return false;
}
module.exports = { redite, mots };
