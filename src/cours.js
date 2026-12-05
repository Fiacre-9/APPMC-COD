// Cours en ligne protégés : accessibles seulement avec le lien personnel reçu après paiement (FlexPay).
// Le produit numérique a pour « lien d'accès » : cours:nom-du-dossier  →  fichiers dans courses/nom-du-dossier/
// URL d'accès : /cours/<référence d'achat>/<jeton>/   (les liens relatifs du cours, ex. audio/zh-1-0.mp3, fonctionnent tels quels)
const path = require('path');
const router = require('express').Router();
const { db } = require('./db');
const digital = require('./digital');

const ROOT = path.join(__dirname, '..', 'courses');

router.get(/^\/([^/]+)\/([^/]+)(\/.*)?$/, (req, res) => {
  const [ref, token, rest] = [req.params[0], req.params[1], req.params[2]];
  res.set({ 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow' });
  const s = digital.bySale(ref, token);
  if (!s || s.status !== 'paid') return res.status(403).send('Accès refusé : lien invalide ou paiement non confirmé.');
  if (!rest) return res.redirect(`/cours/${encodeURIComponent(ref)}/${encodeURIComponent(token)}/`);   // le « / » final est nécessaire aux liens relatifs
  const p = db.prepare('SELECT digital_url FROM products WHERE id=?').get(s.product_id) || {};
  const m = /^cours:([a-z0-9-]{2,40})$/.exec(p.digital_url || '');
  if (!m) return res.status(404).send('Cours introuvable.');
  const dir = path.join(ROOT, m[1]);
  let rel; try { rel = decodeURIComponent(rest).replace(/^\/+/, ''); } catch { return res.status(400).end(); }
  const file = path.resolve(dir, rel || 'index.html');
  if (file !== dir && !file.startsWith(dir + path.sep)) return res.status(403).end();             // pas de sortie du dossier du cours
  res.sendFile(file, { dotfiles: 'deny' }, (err) => { if (err && !res.headersSent) res.status(err.status === 403 ? 403 : 404).send('Fichier introuvable.'); });
});

module.exports = router;
