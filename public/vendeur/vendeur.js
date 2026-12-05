// Espace vendeur Mireb (vanilla JS) : produits, page produit + formulaire, commandes
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const LABEL = { nouveau: 'Nouveau', en_confirmation: 'En confirmation', confirme: 'Confirmé', en_preparation: 'En préparation',
  expedie: 'Expédié', en_livraison: 'En livraison', livre: 'Livré', paye: 'Payé', annule: 'Annulé', retourne: 'Retourné' };
let ME = { currency: '$', statuses: [] }, MODE = 'login', PRODUCTS = [];
const money = n => `${(+n || 0).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} ${ME.currency}`;
const badge = s => `<span class="badge s-${s}">${LABEL[s] || s}</span>`;

async function api(url, method = 'GET', body) {
  const r = await fetch('/vendor' + url, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const d = await r.json().catch(() => ({}));
  if (r.status === 401 && url.startsWith('/api')) { showLogin(); throw new Error('Non connecté'); }
  if (!r.ok) { toast(d.error || 'Erreur'); throw new Error(d.error || 'Erreur'); }
  return d;
}
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); setTimeout(() => t.classList.remove('on'), 2500); }
function modal(html) { $('#mbox').innerHTML = html; $('#modal').classList.remove('hidden'); }
function closeModal() { $('#modal').classList.add('hidden'); }
const formData = f => Object.fromEntries(new FormData(f));
function copy(t) { navigator.clipboard.writeText(t).then(() => toast('Copié ✅'), () => prompt('Copiez :', t)); }

// ---------- Connexion / inscription ----------
function showLogin() { $('#login').classList.remove('hidden'); $('#app').classList.add('hidden'); }
function mode(m) {
  MODE = m; const reg = m === 'register';
  document.querySelectorAll('.reg').forEach(e => { e.classList.toggle('hidden', !reg); e.required = reg; });
  $('#t-login').classList.toggle('off', reg); $('#t-reg').classList.toggle('off', !reg);
  $('#abtn').textContent = reg ? 'Créer ma boutique' : 'Se connecter'; $('#lerr').textContent = '';
}
async function auth(e) {
  e.preventDefault();
  try { await api('/auth/' + MODE, 'POST', formData(e.target)); boot(); } catch (err) { $('#lerr').textContent = err.message; }
}
async function logout() { await api('/auth/logout', 'POST'); showLogin(); }

// ---------- Navigation ----------
const PAGES = { home: ['📊 Tableau de bord', home], products: ['🛍️ Mes produits', products], orders: ['📦 Mes commandes', orders], digital: ['📥 Ventes numériques', digitalSales], shop: ['🏪 Ma boutique', shop] };
function go(p) { location.hash = p; }
async function route() {
  const p = PAGES[location.hash.slice(1)] ? location.hash.slice(1) : 'home';
  $('#nav').innerHTML = Object.entries(PAGES).map(([k, [l]]) => `<a class="${k === p ? 'on' : ''}" onclick="go('${k}')">${l}</a>`).join('');
  $('#title').textContent = PAGES[p][0]; document.body.classList.remove('open');
  $('#view').innerHTML = '<p class="mut">Chargement…</p>';
  try { await PAGES[p][1]($('#view')); } catch (e) { $('#view').innerHTML = `<p class="err">${esc(e.message)}</p>`; }
}
window.onhashchange = route;
async function boot() {
  try { ME = await api('/api/me'); } catch { return; }
  $('#shop').textContent = ME.shop_name; $('#login').classList.add('hidden'); $('#app').classList.remove('hidden'); route();
}

// ---------- Tableau de bord ----------
async function home(v) {
  const d = await api('/api/dashboard'), t = d.totals;
  v.innerHTML = `<div class="grid">
    <div class="card kpi"><b>${d.products}</b><span>Produits</span></div>
    <div class="card kpi"><b>${t.n}</b><span>Commandes</span></div>
    <div class="card kpi"><b>${t.nouveau || 0}</b><span>À confirmer</span></div>
    <div class="card kpi"><b>${money(t.ca)}</b><span>CA livré</span></div></div>
  <div class="card row"><span>🔔 Recevez une notification à chaque nouvelle commande, même téléphone verrouillé.</span>
    <button id="pushbtn2" style="flex:0 0 auto">Activer les notifications</button></div>
  <div class="card"><h3>Démarrer</h3><ol>
    <li>Ajoutez un produit dans <a href="#products">Mes produits</a> (photo, prix, description).</li>
    <li>Copiez le <b>lien de la page produit</b> : le formulaire de commande y est déjà intégré.</li>
    <li>Partagez-le sur Facebook, TikTok, WhatsApp… Les commandes arrivent dans <a href="#orders">Mes commandes</a>.</li></ol>
    <p>Votre boutique : <a target="_blank" href="/boutique/${esc(ME.slug)}">${location.origin}/boutique/${esc(ME.slug)}</a></p></div>`;
  if (window.MirebPush) MirebPush.button($('#pushbtn2'), '/vendor/api/push/subscribe');
}

// ---------- Produits ----------
const pageUrl = p => `${location.origin}/p/${p.slug}`;
const widgetCode = p => `<div data-mireb-form data-product="${p.id}"></div>\n<script src="${location.origin}/widget.js"></script>`;
async function products(v) {
  PRODUCTS = await api('/api/products');
  v.innerHTML = `<div class="card"><button onclick="productForm()">+ Ajouter un produit</button></div>
  <div class="card tw"><table><tr><th></th><th>Produit</th><th>Prix</th><th>Stock</th><th>Partager</th><th></th></tr>
  ${PRODUCTS.map(p => `<tr><td>${p.image ? `<img class="pimg" src="${esc(p.image)}">` : '<div class="pimg"></div>'}</td>
    <td><b>${esc(p.name)}</b>${p.category ? `<br><span class="mut">${esc((ME.categories.find(c => c.slug === p.category) || {}).name || '')}</span>` : ''}${p.active ? '' : '<br><span class="badge s-annule">Masqué</span>'}</td>
    <td>${money(p.price)}${p.compare_price > p.price ? `<br><s class="mut">${money(p.compare_price)}</s>` : ''}</td><td>${p.stock}</td>
    <td><div class="share"><a class="btn" target="_blank" href="/p/${esc(p.slug)}">👁 Page</a>
      <button class="sm" onclick="copy(pageUrl(PRODUCTS.find(x=>x.id==${p.id})))">🔗 Lien</button>
      <a class="btn" target="_blank" href="https://wa.me/?text=${encodeURIComponent(p.name + ' ' + pageUrl(p))}">WhatsApp</a>
      <button class="sm gray" onclick="copy(widgetCode(PRODUCTS.find(x=>x.id==${p.id})))">&lt;/&gt; Code</button></div></td>
    <td><button class="sm gray" onclick="productForm(${p.id})">✏️</button> <button class="sm gray" onclick="delProduct(${p.id})">🗑</button></td></tr>`).join('')
    || '<tr><td colspan=6 class="mut">Aucun produit — ajoutez le premier !</td></tr>'}</table></div>
  <p class="mut">🔗 Lien = page produit avec formulaire de commande. Ajoutez <code>?canal=ID</code> pour suivre une pub. &lt;/&gt; Code = formulaire à coller sur votre propre site.</p>`;
}
function productForm(id) {
  ProductEditor.open({ product: PRODUCTS.find(x => x.id === id), categories: ME.categories,
    save: d => api('/api/products' + (id ? '/' + id : ''), id ? 'PUT' : 'POST', d), fileUrl: pid => `/vendor/api/products/${pid}/file`, upload: d => api('/api/uploads', 'POST', { data: d }), html: !!ME.html, done: route });
}
async function delProduct(id) { if (confirm('Supprimer ce produit ?')) { await api('/api/products/' + id, 'DELETE'); route(); } }

// ---------- Commandes ----------
async function orders(v, status = '') {
  const rows = await api('/api/orders' + (status ? '?status=' + status : ''));
  v.innerHTML = `<div class="card row"><select onchange="orders($('#view'),this.value)"><option value="">Tous les statuts</option>
    ${ME.statuses.map(s => `<option value="${s}" ${s === status ? 'selected' : ''}>${LABEL[s]}</option>`).join('')}</select></div>
  <div class="card tw"><table><tr><th>#</th><th>Client</th><th>Produit</th><th>Montant</th><th>Statut</th></tr>
  ${rows.map(o => `<tr><td>${o.id}<br><span class="mut">${esc(o.created_at)}</span></td>
    <td><b>${esc(o.name)}</b><br><a href="tel:${esc(o.phone)}">${esc(o.phone)}</a> · <a target="_blank" href="https://wa.me/${esc(o.phone).replace(/\D/g, '')}">WhatsApp</a>
    <br><span class="mut">${esc(o.address)} ${esc(o.city)}</span></td><td>${esc(o.product_name)} × ${o.qty}</td><td>${money(o.amount)}</td>
    <td><select onchange="api('/api/orders/${o.id}/status','PUT',{status:this.value}).then(()=>toast('Statut mis à jour'))">
    ${ME.statuses.map(s => `<option value="${s}" ${s === o.status ? 'selected' : ''}>${LABEL[s]}</option>`).join('')}</select></td></tr>`).join('')
    || '<tr><td colspan=5 class="mut">Aucune commande pour le moment</td></tr>'}</table></div>`;
}

// ---------- Ventes numériques ----------
async function digitalSales(v) {
  const rows = await api('/api/digital-sales');
  const ST = { paid: '✅ Payé', pending: '⏳ En attente', failed: '❌ Échoué' };
  const paid = rows.filter(r => r.status === 'paid'), total = {};
  paid.forEach(r => total[r.currency] = (total[r.currency] || 0) + r.amount);
  v.innerHTML = `<div class="grid"><div class="card kpi"><b>${paid.length}</b><span>Ventes payées</span></div>
    <div class="card kpi"><b>${Object.entries(total).map(([c, n]) => n.toLocaleString('fr-FR') + ' ' + c).join(' + ') || '0'}</b><span>Encaissé en ligne</span></div>
    <div class="card kpi"><b>${rows.filter(r => r.status === 'pending').length}</b><span>En attente de paiement</span></div></div>
  <div class="card tw"><table><tr><th>Date</th><th>Produit</th><th>Client</th><th>Montant</th><th>Paiement</th><th>Statut</th><th>Téléch.</th></tr>
  ${rows.map(r => `<tr><td>${esc(r.paid_at || r.created_at)}</td><td>${esc(r.product_name)}${r.vendor ? `<br><span class="mut">🏪 ${esc(r.vendor)}</span>` : ''}</td>
    <td><b>${esc(r.name)}</b><br>${esc(r.phone)}${r.email ? '<br>' + esc(r.email) : ''}</td><td>${r.amount} ${esc(r.currency)}</td>
    <td>${r.method === 'card' ? '💳 Carte' : '📱 Mobile Money'}</td><td>${ST[r.status] || esc(r.status)}</td><td>${r.downloads}</td></tr>`).join('')
    || '<tr><td colspan=7 class="mut">Aucune vente numérique pour le moment</td></tr>'}</table></div>`;
}

// ---------- Ma boutique ----------
async function shop(v) {
  v.innerHTML = `<div class="card"><p>Lien de votre boutique : <a target="_blank" href="/boutique/${esc(ME.slug)}">${location.origin}/boutique/${esc(ME.slug)}</a>
    <button class="sm" onclick="copy('${location.origin}/boutique/${esc(ME.slug)}')">Copier</button></p>
  <form class="f" onsubmit="event.preventDefault();api('/api/me','PUT',formData(this)).then(()=>{toast('Enregistré');boot()})">
    <input name="shop_name" placeholder="Nom de la boutique" value="${esc(ME.shop_name)}" required>
    <input name="phone" placeholder="Téléphone" value="${esc(ME.phone)}"><input name="whatsapp" placeholder="WhatsApp" value="${esc(ME.whatsapp)}">
    <div class="mdbar"><button type="button" onclick="MdTools.link(document.getElementById('shop-desc'))">🔗 Lien</button><button type="button" onclick="MdTools.video(document.getElementById('shop-desc'))">🎬 Vidéo</button><button type="button" onclick="MdTools.image(document.getElementById('shop-desc'), d => api('/api/uploads', 'POST', { data: d }), this)">🖼️ Image / GIF</button></div>
    <textarea id="shop-desc" name="description" rows="5" placeholder="Présentation de la boutique (liens, vidéos, images et GIF acceptés)">${esc(ME.description)}</textarea>
    <input name="password" type="password" minlength="8" placeholder="Nouveau mot de passe (laisser vide pour ne pas changer)" autocomplete="new-password">
    <button>Enregistrer</button></form></div>`;
}

if (location.hash === '#inscription') mode('register');
boot();
