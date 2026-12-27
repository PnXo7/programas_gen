/* Programas de Culto — editor de bloques */
(function () {
  'use strict';

  var App = window.App = window.App || {};
  var U = App.util;
  var S = App.state;
  var esc = U.esc;

  var E = App.editor = {};
  var listEl = null;

  function icon(id, cls) {
    return '<svg class="icon ' + (cls || '') + '"><use href="#' + id + '"/></svg>';
  }

  function isOpen(block) {
    if (block.id in S.ui.open) return S.ui.open[block.id];
    return true;
  }

  /* ───────────── campos del bloque ───────────── */

  function inputRow(attrs) {
    return '<input ' + attrs + '>';
  }

  function peopleSection(block) {
    var rows = (block.people || []).map(function (person, index) {
      return '<div class="row people-row" data-pindex="' + index + '">' +
        inputRow('class="row-role" data-pfield="role" value="' + esc(person.role) + '" placeholder="Cargo" spellcheck="false"') +
        inputRow('class="row-main" data-pfield="name" value="' + esc(person.name) + '" placeholder="Nombre del hermano" spellcheck="false"') +
        '<button class="row-del" data-act="del-person" title="Quitar" aria-label="Quitar persona">' + icon('i-close') + '</button>' +
        inputRow('class="row-note" data-pfield="note" value="' + esc(person.note) + '" placeholder="Nota (ej. Iglesia local, misiones…)" spellcheck="false"') +
        '</div>';
    }).join('');

    return '<div class="mini-field" data-group="people">' +
      '<span>Personas <em>cargo + nombre</em></span>' +
      '<div class="row-list">' + rows + '</div>' +
      '<button class="add-row" data-act="add-person">' + icon('i-plus') + 'Persona</button>' +
      '</div>';
  }

  function songsSection(block) {
    var tones = App.TONES.map(function (tone) {
      return '<option value="' + esc(tone) + '">' + (tone ? esc(U.formatTone(tone)) : '—') + '</option>';
    }).join('');

    var rows = (block.songs || []).map(function (song, index) {
      return '<div class="row song-row" data-sindex="' + index + '">' +
        inputRow('class="row-num" data-sfield="numero" value="' + esc(song.numero) + '" placeholder="N°" inputmode="numeric" spellcheck="false"') +
        inputRow('class="row-main" data-sfield="titulo" list="songTitles" value="' + esc(song.titulo) + '" placeholder="Título del himno" spellcheck="false"') +
        '<select class="row-tone" data-sfield="tono" title="Tono">' + tones + '</select>' +
        '<button class="row-del" data-act="del-song" title="Quitar" aria-label="Quitar canción">' + icon('i-close') + '</button>' +
        inputRow('class="row-note" data-sfield="note" value="' + esc(song.note) + '" placeholder="Contexto (ej. Santa Cena, después de la prédica)" spellcheck="false"') +
        '</div>';
    }).join('');

    return '<div class="mini-field" data-group="songs">' +
      '<span>Canciones <em>número, título y tono</em></span>' +
      '<div class="row-list">' + rows + '</div>' +
      '<button class="add-row" data-act="add-song">' + icon('i-plus') + 'Canción</button>' +
      '</div>';
  }

  function fieldsHTML(block) {
    var show = block.show || {};
    var out = [];

    if (show.heading) {
      out.push('<div class="mini-field" data-group="heading">' +
        '<span>Línea de contexto</span>' +
        inputRow('data-field="heading" value="' + esc(block.heading) + '" placeholder="Ej.: Se recibe ofrenda" spellcheck="false"') +
        '</div>');
    }

    if (show.people) out.push(peopleSection(block));

    if (show.ref) {
      out.push('<div class="mini-field" data-group="ref">' +
        '<span>Cita bíblica</span>' +
        '<div class="row ref-row">' +
        inputRow('class="row-main" data-field="ref.cita" value="' + esc(block.ref.cita) + '" placeholder="Ej.: 2 Pedro 1:19-21" spellcheck="false"') +
        inputRow('class="row-version" data-field="ref.version" value="' + esc(block.ref.version) + '" placeholder="Versión (NBLA)" spellcheck="false"') +
        '</div></div>');
    }

    if (show.body) {
      var cols = '';
      if (show.columns) {
        cols = '<div class="cols-toggle" role="group" aria-label="Columnas del texto">' +
          '<button data-act="cols" data-val="1" aria-pressed="' + (block.columns !== 2) + '">1 columna</button>' +
          '<button data-act="cols" data-val="2" aria-pressed="' + (block.columns === 2) + '">2 columnas</button>' +
          '</div>';
      }
      out.push('<div class="mini-field" data-group="body">' +
        '<span>Texto</span>' +
        '<textarea data-field="body" rows="3" placeholder="Pega aquí el pasaje bíblico o el párrafo…">' + esc(block.body) + '</textarea>' +
        cols +
        '</div>');
    }

    if (show.list) {
      out.push('<div class="mini-field" data-group="list">' +
        '<span>Lista <em>un ítem por línea</em></span>' +
        '<textarea data-field="list" rows="3" placeholder="Por nuestra iglesia…&#10;Por las misiones…">' + esc(block.list) + '</textarea>' +
        '</div>');
    }

    if (show.songs) out.push(songsSection(block));

    return out.join('');
  }

  var FIELD_OPTIONS = [
    { key: 'heading', label: 'Línea de contexto' },
    { key: 'people', label: 'Personas / cargos' },
    { key: 'ref', label: 'Cita bíblica' },
    { key: 'body', label: 'Texto' },
    { key: 'columns', label: 'Columnas (1 o 2)' },
    { key: 'list', label: 'Lista de ítems' },
    { key: 'songs', label: 'Canciones' }
  ];

  function fieldMenuHTML(block) {
    var show = block.show || {};
    var items = FIELD_OPTIONS.map(function (option) {
      return '<button data-act="field-toggle" data-key="' + option.key + '" aria-pressed="' + !!show[option.key] + '">' +
        '<span class="fm-check">' + (show[option.key] ? icon('i-check') : '') + '</span>' + option.label + '</button>';
    }).join('');
    return '<div class="field-menu" hidden><div class="field-menu-title">Campos del bloque</div>' + items + '</div>';
  }

  function blockHTML(block, number) {
    var type = App.TYPE_MAP[block.type] || App.TYPE_MAP.personalizado;
    var open = isOpen(block);
    var classes = ['block-card'];
    if (open) classes.push('open');
    if (S.ui.selectedId === block.id) classes.push('selected');

    var html = '<div class="' + classes.join(' ') + '" data-id="' + esc(block.id) + '" data-type="' + esc(type.id) + '">';

    html += '<div class="bc-head">';
    html += '<button class="drag-handle" draggable="true" data-act="drag" title="Arrastrar para mover" aria-label="Mover bloque">' + icon('i-grip') + '</button>';
    html += '<span class="bc-num' + (number ? '' : ' off') + '" draggable="true" title="Arrastra para mover">' + (number || '–') + '</span>';
    html += '<input class="bc-label" data-field="label" value="' + esc(block.label) + '" placeholder="' + esc(type.label) + '" spellcheck="false" aria-label="Título del bloque">';
    html += '<div class="bc-actions">';
    html += '<button class="bc-btn" data-act="up" title="Subir" aria-label="Subir bloque">' + icon('i-up') + '</button>';
    html += '<button class="bc-btn" data-act="down" title="Bajar" aria-label="Bajar bloque">' + icon('i-down') + '</button>';
    html += '<button class="bc-btn" data-act="toggle" title="Mostrar u ocultar" aria-label="Mostrar u ocultar">' + icon('i-chevron', 'chev') + '</button>';
    html += '</div></div>';

    html += '<div class="bc-body"><div class="bc-block-inner">';
    html += '<p class="bc-type-line"><span class="bc-type">' + icon(type.icon) + esc(type.label) + '</span></p>';
    html += fieldsHTML(block);
    html += '<div class="block-foot">';
    html += '<button class="foot-btn" data-act="fields">' + icon('i-plus') + 'Campos</button>';
    html += '<button class="foot-btn" data-act="number" aria-pressed="' + !!block.numbered + '">' + icon('i-lines') + (block.numbered ? 'Numerado' : 'Sin número') + '</button>';
    html += '<button class="foot-btn" data-act="dup">' + icon('i-copy') + 'Duplicar</button>';
    html += '<button class="foot-btn danger" data-act="del">' + icon('i-trash') + 'Eliminar</button>';
    html += '</div>';
    html += fieldMenuHTML(block);
    html += '</div></div>';
    html += '</div>';
    return html;
  }

  /* ───────────── render ───────────── */

  E.render = function () {
    if (!listEl) listEl = document.getElementById('blocksList');
    var program = S.program;
    if (!program || !listEl) return;

    var numbers = S.numberedBlocks();
    listEl.innerHTML = program.blocks.map(function (block) {
      return blockHTML(block, numbers[block.id]);
    }).join('');

    var count = document.getElementById('blockCount');
    if (count) count.textContent = String(program.blocks.length);

    var empty = document.getElementById('emptyState');
    if (empty) empty.hidden = program.blocks.length > 0;
    var addBtn = document.getElementById('btnAddBlock');
    if (addBtn) addBtn.style.display = program.blocks.length ? '' : 'none';

    U.autoGrowAll(listEl);
    E.renderSongSuggestions();
    E.syncControls();
  };

  /* himnos usados antes, como sugerencias */
  E.renderSongSuggestions = function () {
    var datalist = document.getElementById('songTitles');
    if (!datalist) return;
    var seen = {};
    var titles = [];
    S.programs().forEach(function (program) {
      (program.blocks || []).forEach(function (block) {
        (block.songs || []).forEach(function (song) {
          var title = (song.titulo || '').trim();
          if (!title) return;
          var key = title.toLowerCase();
          if (seen[key]) return;
          seen[key] = true;
          titles.push(title);
        });
      });
    });
    titles.sort(function (a, b) { return a.localeCompare(b, 'es'); });
    datalist.innerHTML = titles.slice(0, 300).map(function (title) {
      return '<option value="' + esc(title) + '"></option>';
    }).join('');
  };

  /* al escribir un himno ya usado, completa número y tono si están vacíos */
  E.autocompleteSong = function (card, index) {
    var block = S.block(card.dataset.id);
    if (!block || !block.songs || !block.songs[index]) return;
    var song = block.songs[index];
    var title = (song.titulo || '').trim().toLowerCase();
    if (!title) return;

    var match = null;
    S.programs().forEach(function (program) {
      if (match) return;
      (program.blocks || []).forEach(function (b) {
        if (match) return;
        (b.songs || []).forEach(function (other) {
          if (match) return;
          if ((other.titulo || '').trim().toLowerCase() === title && (other.numero || other.tono)) {
            match = other;
          }
        });
      });
    });
    if (!match) return;

    var changed = false;
    if (!song.numero && match.numero) { song.numero = match.numero; changed = true; }
    if (!song.tono && match.tono) { song.tono = match.tono; changed = true; }
    if (!changed) return;

    var row = card.querySelector('[data-sindex="' + index + '"]');
    if (row) {
      var numero = row.querySelector('[data-sfield="numero"]');
      var tono = row.querySelector('[data-sfield="tono"]');
      if (numero) numero.value = song.numero;
      if (tono) tono.value = song.tono;
    }
    S.save();
    S.emit('text');
  };

  /* sincroniza datos, estilo y numeración */
  E.syncControls = function () {
    var program = S.program;
    if (!program) return;
    var meta = program.meta;

    setVal('mTitle', meta.title);
    setVal('mDate', meta.date);
    setVal('mDateFormat', meta.dateFormat);
    setVal('mDateText', meta.dateText);
    setVal('mSubtitle', meta.subtitle);
    setVal('mFooter', meta.footer);
    setVal('numFormat', program.numbering.format);
    setVal('numStart', program.numbering.start);
    setVal('programName', meta.title);

    var wrap = document.getElementById('mDateTextWrap');
    if (wrap) wrap.hidden = meta.dateFormat !== 'custom';

    var scale = Math.round((program.style.scale || 1) * 100);
    var range = document.getElementById('scaleRange');
    if (range && document.activeElement !== range) range.value = String(scale);
    var out = document.getElementById('scaleOut');
    if (out) out.textContent = scale + '%';

    document.querySelectorAll('#themeGrid .theme-opt').forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(btn.dataset.theme === program.style.theme));
    });
    document.querySelectorAll('#accentRow [data-accent]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(btn.dataset.accent.toLowerCase() === (program.style.accent || '').toLowerCase()));
    });
  };

  function setVal(id, value) {
    var el = document.getElementById(id);
    if (!el) return;
    if (document.activeElement === el) return;
    if (el.value !== String(value == null ? '' : value)) el.value = value == null ? '' : value;
  }

  /* ───────────── selección del bloque ───────────── */

  function cardOf(el) {
    return el && el.closest ? el.closest('.block-card') : null;
  }

  /* ───────────── eventos delegados ───────────── */

  function onListClick(event) {
    var card = cardOf(event.target);
    if (!card) return;
    var id = card.dataset.id;
    var block = S.block(id);
    if (!block) return;

    var actionEl = event.target.closest('[data-act]');
    var action = actionEl ? actionEl.dataset.act : null;

    if (!action) {
      S.select(id);
      return;
    }

    switch (action) {
      case 'toggle':
        S.ui.open[id] = !card.classList.contains('open');
        card.classList.toggle('open', S.ui.open[id]);
        break;
      case 'up':
        S.nudgeBlock(id, -1);
        break;
      case 'down':
        S.nudgeBlock(id, 1);
        break;
      case 'dup':
        S.duplicateBlock(id);
        U.toast('Bloque duplicado');
        break;
      case 'del': {
        S.removeBlock(id);
        U.toast('Bloque eliminado · Ctrl+Z para deshacer');
        break;
      }
      case 'number':
        S.updateBlock(id, { numbered: !block.numbered }, true);
        break;
      case 'cols':
        S.updateBlock(id, { columns: Number(actionEl.dataset.val) === 2 ? 2 : 1 }, true);
        break;
      case 'add-person': {
        S.updateBlock(id, { people: (block.people || []).concat([App.createPerson('', '')]) }, true);
        break;
      }
      case 'del-person': {
        var pIndex = Number(event.target.closest('[data-pindex]').dataset.pindex);
        S.updateBlock(id, {
          people: (block.people || []).filter(function (_, i) { return i !== pIndex; })
        }, true);
        break;
      }
      case 'add-song': {
        S.updateBlock(id, { songs: (block.songs || []).concat([App.createSong()]) }, true);
        break;
      }
      case 'del-song': {
        var sIndex = Number(event.target.closest('[data-sindex]').dataset.sindex);
        S.updateBlock(id, {
          songs: (block.songs || []).filter(function (_, i) { return i !== sIndex; })
        }, true);
        break;
      }
      case 'fields': {
        var menu = card.querySelector('.field-menu');
        if (menu) menu.hidden = !menu.hidden;
        break;
      }
      case 'field-toggle': {
        var key = actionEl.dataset.key;
        var next = !block.show[key];
        var nextShow = Object.assign({}, block.show);
        nextShow[key] = next;
        var patch = { show: nextShow };
        if (next) {
          if (key === 'people' && !(block.people || []).length) patch.people = [App.createPerson('', '')];
          if (key === 'songs' && !(block.songs || []).length) patch.songs = [App.createSong()];
        }
        S.updateBlock(id, patch, true);
        break;
      }
      case 'drag':
        break;
    }
  }

  function onListInput(event) {
    var card = cardOf(event.target);
    if (!card) return;
    var block = S.block(card.dataset.id);
    if (!block) return;
    var target = event.target;

    if (target.dataset.field) {
      S.setBlockValue(block.id, target.dataset.field, target.value);
      if (target.dataset.field === 'label') return;
    } else if (target.dataset.pfield != null) {
      var pIndex = Number(target.closest('[data-pindex]').dataset.pindex);
      if (!block.people[pIndex]) return;
      block.people[pIndex][target.dataset.pfield] = target.value;
      S.beginEdit();
      S.save();
      S.emit('text');
    } else if (target.dataset.sfield != null) {
      var sIndex = Number(target.closest('[data-sindex]').dataset.sindex);
      if (!block.songs[sIndex]) return;
      block.songs[sIndex][target.dataset.sfield] = target.value;
      S.beginEdit();
      S.save();
      S.emit('text');
    } else {
      return;
    }

    if (target.tagName === 'TEXTAREA') U.autoGrow(target);
  }

  /* ───────────── datos y estilo ───────────── */

  function bindMeta() {
    var title = document.getElementById('mTitle');
    if (title) title.addEventListener('input', function () {
      S.setMeta('title', title.value);
      var top = document.getElementById('programName');
      if (top && document.activeElement !== top) top.value = title.value;
    });

    var date = document.getElementById('mDate');
    if (date) date.addEventListener('change', function () {
      S.setMeta('date', date.value, true);
    });

    var dateFormat = document.getElementById('mDateFormat');
    if (dateFormat) dateFormat.addEventListener('change', function () {
      S.setMeta('dateFormat', dateFormat.value, true);
    });

    var dateText = document.getElementById('mDateText');
    if (dateText) dateText.addEventListener('input', function () {
      S.setMeta('dateText', dateText.value);
    });

    ['mSubtitle', 'mFooter'].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('input', function () {
        S.setMeta(id === 'mSubtitle' ? 'subtitle' : 'footer', el.value);
      });
    });

    var programName = document.getElementById('programName');
    if (programName) programName.addEventListener('input', function () {
      S.setMeta('title', programName.value);
      var field = document.getElementById('mTitle');
      if (field && document.activeElement !== field) field.value = programName.value;
    });

    var numFormat = document.getElementById('numFormat');
    if (numFormat) numFormat.addEventListener('change', function () {
      S.setNumbering('format', numFormat.value, true);
    });

    var numStart = document.getElementById('numStart');
    if (numStart) numStart.addEventListener('change', function () {
      S.setNumbering('start', Number(numStart.value) || 0, true);
    });

    var scale = document.getElementById('scaleRange');
    if (scale) {
      scale.addEventListener('input', function () {
        S.setStyle('scale', Number(scale.value) / 100);
      });
      scale.addEventListener('change', function () {
        S.setStyle('scale', Number(scale.value) / 100, true);
      });
    }
  }

  E.renderStylePanel = function () {
    var grid = document.getElementById('themeGrid');
    if (grid) {
      grid.innerHTML = App.THEMES.map(function (theme) {
        return '<button class="theme-opt" data-theme="' + theme.id + '" data-act="theme" aria-pressed="false">' +
          '<span class="theme-swatch"><i></i><i class="title"></i><i></i><i></i></span>' +
          '<span>' + esc(theme.name) + '<small>' + esc(theme.hint) + '</small></span>' +
          '</button>';
      }).join('');

      grid.addEventListener('click', function (event) {
        var btn = event.target.closest('[data-theme]');
        if (!btn) return;
        S.setStyle('theme', btn.dataset.theme, true);
      });
    }

    var accents = document.getElementById('accentRow');
    if (accents) {
      accents.innerHTML = App.ACCENTS.map(function (color) {
        return '<button class="swatch" data-accent="' + color + '" style="background:' + color + '" aria-label="Color ' + color + '" aria-pressed="false"></button>';
      }).join('') +
        '<label class="swatch swatch-custom" title="Color personalizado" style="background:conic-gradient(#f87171,#fbbf24,#34d399,#60a5fa,#a78bfa,#f87171)">' +
        '<input type="color" id="accentCustom" value="#1f6f6b" aria-label="Color personalizado">' +
        '</label>';

      accents.addEventListener('click', function (event) {
        var btn = event.target.closest('[data-accent]');
        if (!btn) return;
        S.setStyle('accent', btn.dataset.accent, true);
      });

      var custom = document.getElementById('accentCustom');
      if (custom) custom.addEventListener('input', function () {
        S.setStyle('accent', custom.value);
      });
    }
  };

  /* ───────────── arranque ───────────── */

  E.mount = function () {
    listEl = document.getElementById('blocksList');

    listEl.addEventListener('click', onListClick);
    listEl.addEventListener('input', onListInput);
    listEl.addEventListener('change', function (event) {
      var target = event.target;
      if (target.dataset && target.dataset.sfield) {
        onListInput(event);
        if (target.dataset.sfield === 'titulo') {
          var row = target.closest('[data-sindex]');
          var card = target.closest('.block-card');
          if (row && card) E.autocompleteSong(card, Number(row.dataset.sindex));
        }
      }
    });
    listEl.addEventListener('pointerdown', function (event) {
      var card = cardOf(event.target);
      if (card) S.select(card.dataset.id);
    });

    E.renderStylePanel();
    bindMeta();

    var allOpen = document.getElementById('btnAllOpen');
    if (allOpen) allOpen.addEventListener('click', function () {
      S.program.blocks.forEach(function (block) { S.ui.open[block.id] = true; });
      E.render();
    });

    var allClosed = document.getElementById('btnAllClosed');
    if (allClosed) allClosed.addEventListener('click', function () {
      S.program.blocks.forEach(function (block) { S.ui.open[block.id] = false; });
      E.render();
    });
  };

  /* Pinta un bloque recién agregado (scroll suave hasta él) */
  E.focusBlock = function (id) {
    var card = listEl && listEl.querySelector('[data-id="' + id + '"]');
    if (!card) return;
    if (typeof card.scrollIntoView === 'function') {
      card.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
    var input = card.querySelector('.bc-label');
    if (input) setTimeout(function () { input.focus(); input.select(); }, 120);
  };
})();
