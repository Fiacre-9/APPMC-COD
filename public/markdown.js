// Markdown minimal et sûr pour les descriptions produits (serveur + aperçu navigateur).
// Tout le texte est échappé AVANT la mise en forme : aucun HTML saisi par un vendeur n'est interprété.
// Pris en charge : # titres, **gras**, *italique*, `code`, [lien](https://…), ![image](https://…),
// listes - / 1., > citation, --- séparateur, retours à la ligne, liens nus cliquables,
// vidéo YouTube / TikTok / Instagram / Facebook / Vimeo ou fichier .mp4 seule sur sa ligne → lecteur intégré ;
// lien direct vers une image / un GIF seul sur sa ligne → image affichée ;
// bloc :::html … ::: = page web autonome (HTML, CSS, JavaScript) affichée dans un cadre ISOLÉ (sandbox sans accès au site).
(function (root) {
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  // Seules les adresses http(s) et les images hébergées ici sont acceptées (pas de javascript:)
  var safeUrl = function (u) { return /^(https?:\/\/|\/uploads\/)[^\s]*$/i.test(u) ? u : ''; };

  // Vidéo d'un réseau social seule sur sa ligne → lecteur intégré (l'identifiant est vérifié, jamais d'URL brute dans l'iframe)
  function embed(line) {
    var u = line.trim().replace(/&amp;/g, '&'), m, src, tall = false;
    if ((m = /^https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/.exec(u))) {
      src = 'https://www.youtube-nocookie.com/embed/' + m[1]; tall = /\/shorts\//.test(u);
    } else if ((m = /^https?:\/\/(?:www\.)?tiktok\.com\/@[\w.-]+\/video\/(\d{6,25})/.exec(u))) {
      src = 'https://www.tiktok.com/embed/v2/' + m[1]; tall = true;
    } else if ((m = /^https?:\/\/(?:www\.)?instagram\.com\/(p|reel|tv)\/([\w-]{5,40})/.exec(u))) {
      src = 'https://www.instagram.com/' + m[1] + '/' + m[2] + '/embed'; tall = true;
    } else if ((m = /^https?:\/\/(?:www\.|m\.|web\.)?facebook\.com\/(?:[\w.-]+\/videos\/(?:[\w.-]+\/)?(\d{6,25})|watch\/?\?v=(\d{6,25})|reel\/(\d{6,25}))/.exec(u))) {
      var vid = m[1] || m[2] || m[3]; tall = !!m[3];
      src = 'https://www.facebook.com/plugins/video.php?href=' + encodeURIComponent('https://www.facebook.com/' + (m[3] ? 'reel/' : 'watch/?v=') + vid) + '&show_text=false';
    } else if ((m = /^https?:\/\/(?:www\.)?vimeo\.com\/(\d{5,15})/.exec(u))) {
      src = 'https://player.vimeo.com/video/' + m[1];
    }
    if (!src) return '';
    return '<div class="mdv" style="position:relative;width:100%;max-width:' + (tall ? '340px' : '640px') + ';aspect-ratio:' + (tall ? '9/16' : '16/9') +
      ';margin:12px auto;border-radius:12px;overflow:hidden;background:#000"><iframe src="' + src.replace(/&/g, '&amp;') + '" loading="lazy" allowfullscreen ' +
      'allow="autoplay; encrypted-media; picture-in-picture; clipboard-write" referrerpolicy="strict-origin-when-cross-origin" ' +
      'style="position:absolute;inset:0;width:100%;height:100%;border:0" title="Vidéo"></iframe></div>';
  }
  // ---------- Page web autonome : bloc :::html … ::: ----------
  // Le code est placé dans un iframe « sandbox » SANS allow-same-origin : la page a une origine opaque, elle ne peut lire ni les
  // cookies, ni le stockage, ni l'admin du site ; ni formulaires ni redirection de la page parente. Ses liens s'ouvrent dans un nouvel onglet.
  var HTML_BLOCK = /(^|\n)[ \t]*:::html[ \t]*\n([\s\S]*?)\n[ \t]*:::[ \t]*(?=\n|$)/g;
  var MAX_HTML = 300000, MAX_BLOCKS = 5, seq = 0;
  var EMBED_SCRIPT = '<script>(function(){var id="__ID__";function s(){try{parent.postMessage({mirebEmbed:id,h:Math.ceil(Math.max(document.documentElement.scrollHeight,document.body?document.body.scrollHeight:0))},"*")}catch(e){}}' +
    'addEventListener("load",s);if(window.ResizeObserver)new ResizeObserver(s).observe(document.documentElement);setTimeout(s,300);s()})()<\/script>';
  function wrapDoc(src, id) {
    var base = '<base target="_blank">', s = String(src);
    if (/<head[^>]*>/i.test(s)) s = s.replace(/<head[^>]*>/i, function (m) { return m + base; });
    else if (/<html[^>]*>/i.test(s)) s = s.replace(/<html[^>]*>/i, function (m) { return m + '<head>' + base + '</head>'; });
    else s = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' + base +
      '<style>body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif}</style></head><body>' + s + '</body></html>';
    var sc = EMBED_SCRIPT.replace('__ID__', id);
    return /<\/body>/i.test(s) ? s.replace(/<\/body>/i, function () { return sc + '</body>'; }) : s + sc;
  }
  function htmlEmbed(code) {
    if (code.length > MAX_HTML) return '<p><em>Page HTML trop longue (300 000 caractères maximum).</em></p>';
    var id = 'e' + (++seq) + Math.random().toString(36).slice(2, 8);
    return '<iframe class="mdhtml" data-embed="' + id + '" sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox" referrerpolicy="no-referrer" loading="lazy" ' +
      'title="Contenu intégré" style="display:block;width:100%;height:420px;min-height:80px;border:0;margin:14px 0;background:transparent" srcdoc="' + esc(wrapDoc(code, id)) + '"></iframe>';
  }
  // Même description sans les blocs HTML (flux Meta, balise description, résumés)
  function stripHtml(src) { return String(src == null ? '' : src).replace(/\r/g, '').replace(HTML_BLOCK, '$1'); }

  // Lien direct vers une vidéo (.mp4, .webm…) ou une image / un GIF, seul sur sa ligne → lecteur ou image intégrés
  function media(line) {
    var u = line.trim().replace(/&amp;/g, '&');
    if (!/^(https?:\/\/[^\s<>"']+|\/uploads\/[\w.-]+)$/i.test(u)) return '';
    var p = u.split('#')[0];
    if (/^https?:/i.test(u) && /\.(mp4|webm|mov|m4v)(\?[^\s]*)?$/i.test(p))
      return '<video class="mdv" controls playsinline preload="metadata" src="' + esc(u) + '" style="display:block;width:100%;max-width:640px;margin:12px auto;border-radius:12px;background:#000"></video>';
    if (/\.(png|jpe?g|gif|webp)(\?[^\s]*)?$/i.test(p)) return '<img src="' + esc(u) + '" alt="" loading="lazy">';
    return '';
  }
  // Liens nus (https://…) rendus cliquables ; réseaux sociaux reconnus avec leur icône
  var SOCIAL = [[/(^|\.)facebook\.com$|^fb\.(watch|me)$/, '📘 Facebook'], [/(^|\.)instagram\.com$/, '📸 Instagram'], [/(^|\.)tiktok\.com$/, '🎵 TikTok'],
    [/(^|\.)(youtube\.com|youtu\.be)$/, '▶️ YouTube'], [/^(wa\.me|chat\.whatsapp\.com|(www\.)?whatsapp\.com)$/, '💬 WhatsApp'], [/(^|\.)(twitter|x)\.com$/, '𝕏'],
    [/^t\.me$/, '✈️ Telegram'], [/(^|\.)snapchat\.com$/, '👻 Snapchat'], [/(^|\.)linkedin\.com$/, '💼 LinkedIn']];
  function autolink(t) {
    return t.replace(/(^|[\s(])(https?:\/\/[^\s<]+[^\s<.,;:!?)'])/g, function (all, pre, url) {
      var host = (/^https?:\/\/([^/?#:]+)/i.exec(url) || [])[1] || '', label = url.replace(/^https?:\/\/(www\.)?/, '');
      for (var i = 0; i < SOCIAL.length; i++) if (SOCIAL[i][0].test(host.toLowerCase().replace(/^www\./, ''))) { label = SOCIAL[i][1]; break; }
      if (label.length > 45) label = label.slice(0, 42) + '…';
      return pre + '<a href="' + url + '" target="_blank" rel="noopener nofollow">' + label + '</a>';
    });
  }

  function inline(t) {
    return autolink(t
      .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, function (m, alt, u) {
        return safeUrl(u) ? '<img src="' + u + '" alt="' + alt + '" loading="lazy">' : m;
      })
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (m, txt, u) {
        return safeUrl(u) ? '<a href="' + u + '" target="_blank" rel="noopener nofollow">' + txt + '</a>' : m;
      })
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>')
      .replace(/(^|\W)_([^_\s][^_]*)_(?=\W|$)/g, '$1<em>$2</em>'));
  }

  function render(src) {
    var blocks = [];
    src = String(src == null ? '' : src).replace(/\r/g, '').replace(HTML_BLOCK, function (all, pre, code) {
      blocks.push(blocks.length < MAX_BLOCKS ? htmlEmbed(code) : '');
      return pre + '\n@@MIREB_HTML_' + (blocks.length - 1) + '@@\n';
    });
    var lines = esc(src).split('\n'), out = [], para = [], list = null;
    var flushPara = function () { if (para.length) { out.push('<p>' + para.map(inline).join('<br>') + '</p>'); para = []; } };
    var flushList = function () { if (list) { out.push('<' + list.tag + '>' + list.items.map(function (i) { return '<li>' + inline(i) + '</li>'; }).join('') + '</' + list.tag + '>'); list = null; } };
    lines.forEach(function (l) {
      var m;
      if (!l.trim()) { flushPara(); flushList(); return; }
      if ((m = /^@@MIREB_HTML_(\d+)@@$/.exec(l.trim()))) { flushPara(); flushList(); out.push(blocks[+m[1]] || ''); return; }
      var v = embed(l) || media(l); if (v) { flushPara(); flushList(); out.push(v); return; }
      if ((m = /^(#{1,3})\s+(.*)$/.exec(l))) { flushPara(); flushList(); var n = m[1].length + 1; out.push('<h' + n + '>' + inline(m[2]) + '</h' + n + '>'); return; }
      if (/^\s*(---+|\*\*\*+)\s*$/.test(l)) { flushPara(); flushList(); out.push('<hr>'); return; }
      if ((m = /^&gt;\s?(.*)$/.exec(l))) { flushPara(); flushList(); out.push('<blockquote>' + inline(m[1]) + '</blockquote>'); return; }
      if ((m = /^\s*(?:[-*•]|✅|✔️?)\s+(.*)$/.exec(l))) {
        flushPara(); if (!list || list.tag !== 'ul') { flushList(); list = { tag: 'ul', items: [] }; }
        list.items.push(/^\s*(✅|✔)/.test(l) ? '✅ ' + m[1] : m[1]); return;
      }
      if ((m = /^\s*\d+[.)]\s+(.*)$/.exec(l))) {
        flushPara(); if (!list || list.tag !== 'ol') { flushList(); list = { tag: 'ol', items: [] }; }
        list.items.push(m[1]); return;
      }
      flushList(); para.push(l);
    });
    flushPara(); flushList();
    return out.join('\n');
  }

  var api = { render: render, escape: esc, stripHtml: stripHtml };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.MirebMarkdown = api;
})(this);
