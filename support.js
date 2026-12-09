/* Tag2Wear prototype runtime: renders each screen's template with Preact. */
(function () {
  document.write('<script src="./preact.min.js"><\/script>');
  var st = document.createElement('style');
  st.textContent = 'x-dc{display:none!important}html,body{width:100%!important;height:100%!important;margin:0!important;overflow:hidden!important}#dc-stage{position:absolute;left:0;top:0;transform-origin:0 0}#dc-pres{position:fixed;left:20px;top:20px;z-index:50;display:inline-flex;align-items:center;gap:8px;padding:11px 18px;border-radius:999px;background:linear-gradient(90deg,#F128A8,#EE2448);color:#fff;font:600 14px/1 Poppins,system-ui,sans-serif;text-decoration:none;box-shadow:0 6px 16px rgba(238,36,72,.3)}#dc-pres:hover{filter:brightness(1.06)}#dc-pres:focus-visible{outline:3px solid #1F1F1F;outline-offset:3px}';
  document.head.appendChild(st);

  var HOLE = /\{\{\s*([^}]*?)\s*\}\}/g, WHOLE = /^\s*\{\{\s*([^}]*?)\s*\}\}\s*$/;
  function lookup(scope, path) {
    if (path === 'true') return true; if (path === 'false') return false;
    if (path === 'null') return null; if (path === 'undefined') return undefined;
    if (/^-?\d+(\.\d+)?$/.test(path)) return +path;
    var m = /^(['"])(.*)\1$/.exec(path); if (m) return m[2];
    var parts = path.split('.'), v = scope;
    for (var i = 0; i < parts.length; i++) { if (v == null) return undefined; v = v[parts[i]]; }
    return v;
  }
  function interp(str, scope) {
    return str.replace(HOLE, function (_, p) { var v = lookup(scope, p); return v == null || v === false ? '' : String(v); });
  }
  function attrVal(raw, scope) { var m = WHOLE.exec(raw); return m ? lookup(scope, m[1]) : (raw.indexOf('{{') > -1 ? interp(raw, scope) : raw); }
  var BOOL = { selected: 1, checked: 1, disabled: 1, readonly: 1, multiple: 1, autoplay: 1, muted: 1, loop: 1, playsinline: 1, controls: 1, hidden: 1, required: 1, open: 1, autofocus: 1, novalidate: 1, default: 1, reversed: 1 };
  var MAP = { 'class': 'className', 'for': 'htmlFor', 'tabindex': 'tabIndex', 'readonly': 'readOnly', 'maxlength': 'maxLength', 'autoplay': 'autoPlay', 'playsinline': 'playsInline', 'autocomplete': 'autoComplete', 'contenteditable': 'contentEditable', 'crossorigin': 'crossOrigin', 'srcset': 'srcSet', 'colspan': 'colSpan', 'rowspan': 'rowSpan', 'inputmode': 'inputMode', 'enterkeyhint': 'enterKeyHint' };

  function build(nodes, scope, h) {
    var out = [];
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n.nodeType === 3) {
        var t = n.nodeValue;
        if (t.indexOf('{{') < 0) { out.push(t); continue; }
        var m = WHOLE.exec(t);
        if (m) { var v = lookup(scope, m[1]); if (v != null && v !== false && v !== true) out.push(typeof v === 'object' ? v : String(v)); }
        else out.push(interp(t, scope));
        continue;
      }
      if (n.nodeType !== 1) continue;
      var tag = n.tagName.toLowerCase();
      if (tag === 'helmet') continue;
      if (tag === 'sc-if') { if (attrVal(n.getAttribute('value') || '', scope)) out.push.apply(out, build(n.childNodes, scope, h)); continue; }
      if (tag === 'sc-for') {
        var list = attrVal(n.getAttribute('list') || '', scope) || [], as = n.getAttribute('as') || 'item';
        for (var k = 0; k < list.length; k++) { var s2 = Object.create(scope); s2[as] = list[k]; s2.$index = k; out.push.apply(out, build(n.childNodes, s2, h)); }
        continue;
      }
      var props = {};
      for (var a = 0; a < n.attributes.length; a++) {
        var at = n.attributes[a], name = at.name;
        if (name.indexOf('hint-') === 0) continue;
        var val = attrVal(at.value, scope);
        if (name.slice(0, 2) === 'on') { if (typeof val === 'function') props[name] = val; continue; }
        if (n.namespaceURI === 'http://www.w3.org/1999/xhtml') name = MAP[name] || name;
        if (val === '' && BOOL[name.toLowerCase()]) val = true;
        if (name === 'style' && typeof val === 'string') { props.style = val; continue; }
        props[name] = val;
      }
      var kids = tag === 'template' ? [] : build(n.childNodes, scope, h);
      out.push(h.apply(null, [n.tagName === tag.toUpperCase() ? tag : n.tagName, props].concat(kids)));
    }
    return out;
  }

  function fit() {
    var s = document.getElementById('dc-stage'); if (!s) return;
    var W = s.offsetWidth || 660, H = s.offsetHeight || 1000;
    var k = Math.min(innerWidth / W, innerHeight / H);
    s.style.transform = 'translate(' + (innerWidth - W * k) / 2 + 'px,' + (innerHeight - H * k) / 2 + 'px) scale(' + k + ')';
  }

  document.addEventListener('DOMContentLoaded', function () {
    var P = window.preact, h = P.h, root = document.querySelector('x-dc');
    if (!root) return;
    var hel = root.querySelector('helmet'); if (hel) while (hel.firstChild) document.head.appendChild(hel.firstChild);
    var tpl = Array.prototype.slice.call(root.childNodes); root.parentNode.removeChild(root);
    var sc = document.querySelector('script[data-dc-script]'), props = {};
    try { var dp = JSON.parse(sc.getAttribute('data-props') || '{}'); for (var key in dp) if (key[0] !== '$' && dp[key] && 'default' in dp[key]) props[key] = dp[key]['default']; } catch (e) {}
    function DCLogic(p) { P.Component.call(this, p); this.state = this.state || {}; }
    DCLogic.prototype = Object.create(P.Component.prototype);
    DCLogic.prototype.constructor = DCLogic;
    DCLogic.prototype.renderVals = function () { return {}; };
    DCLogic.prototype.render = function () { return h(P.Fragment, null, build(tpl, this.renderVals() || {}, h)); };
    var Comp = sc ? new Function('DCLogic', sc.textContent + '\n;return Component;')(DCLogic) : DCLogic;
    var stage = document.createElement('div'); stage.id = 'dc-stage';
    var bodyCS = getComputedStyle(document.body);
    stage.style.width = '660px'; stage.style.height = '1000px';
    document.body.appendChild(stage);
    document.documentElement.style.background = '#f2f2f3';
    P.render(h(Comp, props), stage);
    fit(); addEventListener('resize', fit);
    var cls = document.createElement('a');
    cls.href = 'presentation/index.html'; cls.target = '_blank'; cls.rel = 'noopener';
    cls.id = 'dc-pres';
    cls.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="4" width="19" height="13" rx="2"></rect><path d="M8 21h8M12 17v4"></path></svg><span>View class presentation</span>';
    document.body.appendChild(cls);
  });
})();
