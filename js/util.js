/* Programas de Culto — utilidades */
(function () {
  'use strict';

  var App = window.App = window.App || {};
  var U = App.util = {};

  U.uid = function (prefix) {
    return (prefix || 'id') + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  };

  U.esc = function (value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  U.debounce = function (fn, ms) {
    var t;
    return function () {
      var args = arguments, self = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(self, args); }, ms == null ? 300 : ms);
    };
  };

  U.clamp = function (v, min, max) { return Math.min(max, Math.max(min, v)); };

  U.clone = function (obj) { return JSON.parse(JSON.stringify(obj)); };

  U.lines = function (text) {
    return String(text == null ? '' : text)
      .split('\n')
      .map(function (line) { return line.trim(); })
      .filter(function (line) { return line.length > 0; });
  };

  /* Texto con saltos de línea → párrafos HTML seguros */
  U.paragraphs = function (text) {
    var chunks = String(text == null ? '' : text)
      .split(/\n{2,}/)
      .map(function (chunk) { return chunk.trim(); })
      .filter(Boolean);
    return chunks.map(function (chunk) {
      return '<p>' + U.esc(chunk).replace(/\n/g, '<br>') + '</p>';
    }).join('');
  };

  var DAYS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  var MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio',
    'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  U.DAYS = DAYS;
  U.MONTHS = MONTHS;

  U.parseISO = function (iso) {
    if (!iso) return null;
    var parts = String(iso).split('-');
    if (parts.length !== 3) return null;
    var d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return isNaN(d.getTime()) ? null : d;
  };

  U.todayISO = function (date) {
    var d = date || new Date();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  };

  U.nextSunday = function (from) {
    var d = from ? new Date(from.getTime()) : new Date();
    var add = (7 - d.getDay()) % 7;
    d.setDate(d.getDate() + add);
    return d;
  };

  U.formatDate = function (iso, mode) {
    var d = U.parseISO(iso);
    if (!d || mode === 'none') return '';
    var day = DAYS[d.getDay()];
    var dd = d.getDate();
    var mm = d.getMonth();
    if (mode === 'short') {
      return day + ' ' + String(dd).padStart(2, '0') + '-' + String(mm + 1).padStart(2, '0') + '-' + d.getFullYear();
    }
    return day + ' ' + dd + ' de ' + MONTHS[mm] + ' de ' + d.getFullYear();
  };

  U.formatDateShort = function (iso) {
    var d = U.parseISO(iso);
    if (!d) return '';
    return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear();
  };

  var ROMAN = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'],
    [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];

  U.roman = function (num) {
    var n = Math.floor(Number(num) || 0);
    if (n <= 0) return String(n);
    var out = '';
    for (var i = 0; i < ROMAN.length; i++) {
      while (n >= ROMAN[i][0]) { out += ROMAN[i][1]; n -= ROMAN[i][0]; }
    }
    return out;
  };

  U.formatNumber = function (num, format) {
    switch (format) {
      case 'pad': return String(num).padStart(2, '0') + '.';
      case 'dot': return num + '.';
      case 'paren': return num + ')';
      case 'roman': return U.roman(num) + '.';
      case 'none': return '';
      default: return num + '.';
    }
  };

  U.letters = function (index) {
    return String.fromCharCode(97 + (index % 26)) + '.';
  };

  /* Tono musical: "Sib" → "SI♭" */
  U.formatTone = function (tone) {
    var t = String(tone || '').trim();
    if (!t) return '';
    var out = t.toUpperCase()
      .replace(/B$/, '♭')
      .replace(/#$/, '♯');
    return out;
  };

  U.download = function (filename, text, mime) {
    var blob = new Blob([text], { type: mime || 'application/json;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  };

  U.copy = function (text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; })
        .catch(function () { return U.copyFallback(text); });
    }
    return Promise.resolve(U.copyFallback(text));
  };

  U.copyFallback = function (text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  };

  U.toast = function (message, icon) {
    var wrap = document.getElementById('toasts');
    if (!wrap) return;
    var el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = '<svg class="icon"><use href="#' + (icon || 'i-check') + '"/></svg>' +
      '<span>' + U.esc(message) + '</span>';
    wrap.appendChild(el);
    setTimeout(function () {
      el.style.transition = 'opacity .25s, transform .25s';
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px)';
      setTimeout(function () { el.remove(); }, 260);
    }, 2100);
  };

  U.autoGrow = function (el) {
    if (!el || el.tagName !== 'TEXTAREA') return;
    el.style.height = 'auto';
    el.style.height = el.scrollHeight + 2 + 'px';
  };

  U.autoGrowAll = function (root) {
    (root || document).querySelectorAll('textarea').forEach(U.autoGrow);
  };

  U.setPath = function (obj, path, value) {
    var parts = path.split('.');
    var cur = obj;
    for (var i = 0; i < parts.length - 1; i++) {
      if (cur[parts[i]] == null || typeof cur[parts[i]] !== 'object') cur[parts[i]] = {};
      cur = cur[parts[i]];
    }
    cur[parts[parts.length - 1]] = value;
  };

  U.getPath = function (obj, path) {
    return path.split('.').reduce(function (acc, key) {
      return acc == null ? undefined : acc[key];
    }, obj);
  };

  U.slug = function (text) {
    return String(text || 'programa')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .toLowerCase() || 'programa';
  };
})();
