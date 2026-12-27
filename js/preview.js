/* Programas de Culto — render de la hoja */
(function () {
  'use strict';

  var App = window.App = window.App || {};
  var U = App.util;
  var esc = U.esc;

  var P = App.preview = {};

  /* ───────────── utilidades ───────────── */

  function dateText(meta) {
    if (meta.dateFormat === 'none') return '';
    if (meta.dateFormat === 'custom') return (meta.dateText || '').trim();
    return U.formatDate(meta.date, meta.dateFormat);
  }

  function withColon(label) {
    var text = String(label || '').trim();
    if (!text) return '';
    return /[:;.,]$/.test(text) ? text : text + ':';
  }

  function shown(block, key) {
    return !!(block.show && block.show[key]);
  }

  function blockLabel(block, type) {
    return (block.label || type.label || '').trim();
  }

  /* Datos visibles de un bloque según los campos activos */
  function content(block) {
    var people = shown(block, 'people') ? (block.people || []).filter(function (p) {
      return (p.name || '').trim() || (p.note || '').trim();
    }) : [];

    var songs = shown(block, 'songs') ? (block.songs || []).filter(function (s) {
      return (s.titulo || '').trim() || (s.numero || '').trim() || (s.tono || '').trim();
    }) : [];

    return {
      heading: shown(block, 'heading') ? (block.heading || '').trim() : '',
      people: people,
      songs: songs,
      ref: shown(block, 'ref') ? (block.ref || {}) : {},
      body: shown(block, 'body') ? (block.body || '').trim() : '',
      list: shown(block, 'list') ? U.lines(block.list) : [],
      columns: shown(block, 'columns') && Number(block.columns) === 2 ? 2 : 1
    };
  }

  /* ───────────── piezas HTML ───────────── */

  function songInlineHTML(song) {
    var parts = ['<span class="song-inline">'];
    if (song.numero) parts.push('<span class="song-num">N°' + esc(song.numero) + '</span> ');
    if (song.titulo) parts.push('<span class="song-title">' + esc(song.titulo) + '</span>');
    if (song.note) parts.push(' <span class="song-note">(' + esc(song.note) + ')</span>');
    if (song.tono) parts.push(' <span class="tone">' + esc(U.formatTone(song.tono)) + '</span>');
    parts.push('</span>');
    return parts.join('');
  }

  function songListItemHTML(song) {
    var parts = ['<span class="song-dot">●</span>'];
    if (song.numero) parts.push('<span class="song-num">N°' + esc(song.numero) + '</span>');
    if (song.titulo) parts.push('<span class="song-title">' + esc(song.titulo) + '</span>');
    if (song.note) parts.push('<span class="song-note">(' + esc(song.note) + ')</span>');
    if (song.tono) parts.push('<span class="tone">' + esc(U.formatTone(song.tono)) + '</span>');
    return '<li>' + parts.join(' ') + '</li>';
  }

  function personTextHTML(person, withRole) {
    var html = '';
    if (withRole && (person.role || '').trim()) html += '<span class="person-role">' + esc(person.role.trim()) + ':</span> ';
    if ((person.name || '').trim()) html += '<span class="person-name">' + esc(person.name.trim()) + '</span>';
    if ((person.note || '').trim()) html += ' <span class="person-note">(' + esc(person.note.trim()) + ')</span>';
    return html.trim();
  }

  function headHTML(program) {
    var meta = program.meta;
    var title = (meta.title || '').trim() || 'Programa Culto';
    var when = dateText(meta);
    var html = '<header class="doc-head">';
    html += '<h1 class="doc-title">' + esc(title) + '</h1>';
    if (when) html += '<div class="doc-date">' + esc(when) + '</div>';
    if ((meta.subtitle || '').trim()) html += '<div class="doc-sub">' + esc(meta.subtitle.trim()) + '</div>';
    html += '</header>';
    return html;
  }

  /* ───────────── bloque ───────────── */

  function blockHTML(block, number) {
    var type = App.TYPE_MAP[block.type] || App.TYPE_MAP.personalizado;
    var label = blockLabel(block, type);
    var data = content(block);

    var inline = [];
    if (data.heading) inline.push(esc(data.heading));

    var singlePerson = data.people.length === 1 && !(data.people[0].role || '').trim() &&
      (data.people[0].name || '').trim();
    if (singlePerson) inline.push(personTextHTML(data.people[0], false));

    var songsInline = data.songs.length === 1 && !(data.songs[0].numero || '').trim();
    if (songsInline) inline.push(songInlineHTML(data.songs[0]));

    var refText = (data.ref.cita || '').trim();
    var peopleBlock = data.people.length > 1;

    var hasContent = inline.length > 0 || !!refText || !!data.body || data.list.length > 0 ||
      peopleBlock || (data.songs.length > 0 && !songsInline);

    var classes = ['blk', 'blk-' + type.id];
    if (!number) classes.push('no-num');
    if (data.columns === 2) classes.push('cols-2');
    if (!hasContent) classes.push('blk-empty');

    var html = '<section class="' + classes.join(' ') + '" data-id="' + esc(block.id) + '">';
    html += '<div class="blk-num">' + esc(number || '') + '</div>';
    html += '<div class="blk-main">';

    html += '<h3 class="blk-title"><span class="blk-label">' + esc(withColon(label)) + '</span>' +
      (inline.length ? ' <span class="blk-inline">' + inline.join(' ') + '</span>' : '') +
      '</h3>';

    if (data.people.length === 1 && !singlePerson) {
      html += '<div class="blk-people-single">' + personTextHTML(data.people[0], true) + '</div>';
    }

    if (refText) {
      html += '<div class="blk-ref">' + esc(refText) +
        ((data.ref.version || '').trim() ? ' <span class="ref-version">(' + esc(data.ref.version.trim()) + ')</span>' : '') +
        '</div>';
    }

    if (data.body) {
      html += '<div class="blk-body">' + U.paragraphs(data.body) + '</div>';
    }

    if (data.list.length) {
      html += '<ul class="blk-list">' + data.list.map(function (line) {
        return '<li>' + esc(line) + '</li>';
      }).join('') + '</ul>';
    }

    if (data.songs.length && !songsInline) {
      html += '<ul class="blk-songs">' + data.songs.map(songListItemHTML).join('') + '</ul>';
    }

    if (peopleBlock) {
      html += '<ul class="blk-people">' + data.people.map(function (person, index) {
        return '<li><span class="person-letter">' + U.letters(index) + '</span>' +
          personTextHTML(person, true) + '</li>';
      }).join('') + '</ul>';
    }

    if (!hasContent) {
      html += '<div class="blk-empty-hint">Bloque vacío: completa los datos en el editor</div>';
    }

    html += '</div></section>';
    return html;
  }

  /* ───────────── hoja ───────────── */

  P.render = function () {
    var sheet = document.getElementById('sheet');
    if (!sheet) return;
    var program = App.state.program;
    if (!program) return;

    sheet.dataset.theme = program.style.theme || 'clasico';
    sheet.style.setProperty('--accent', program.style.accent || '#1f6f6b');
    sheet.style.setProperty('--scale', program.style.scale || 1);

    var meta = program.meta;
    var numbers = App.state.numberedBlocks();
    var html = headHTML(program);

    if (!program.blocks.length) {
      html += '<div class="sheet-placeholder">' +
        '<div class="ph-title">Tu programa aparecerá aquí</div>' +
        '<div class="ph-sub">Agrega bloques desde el editor o empieza con una plantilla. Arrastra los bloques para reordenarlos: la numeración se actualiza sola.</div>' +
        '</div>';
    } else {
      html += '<div class="doc-blocks">' + program.blocks.map(function (block) {
        return blockHTML(block, numbers[block.id]);
      }).join('') + '</div>';
    }

    if ((meta.footer || '').trim()) {
      html += '<footer class="doc-foot">' + esc(meta.footer.trim()) + '</footer>';
    }

    sheet.innerHTML = html;
    P.markTallBlocks();
  };

  /* Un bloque más alto que una hoja no puede "evitar cortarse": si se le
     deja break-inside:avoid, el navegador lo empuja a la página siguiente y
     deja la anterior casi vacía. Se marca para que pueda partirse. */
  P.markTallBlocks = function () {
    var sheet = document.getElementById('sheet');
    if (!sheet) return;
    var pageHeightPx = 1009; // A4 (297mm) menos 15mm de margen arriba y abajo, a 96 dpi
    var blocks = sheet.querySelectorAll('.blk');
    for (var i = 0; i < blocks.length; i++) {
      var tall = blocks[i].offsetHeight > pageHeightPx * 0.78;
      blocks[i].classList.toggle('blk-breakable', tall);
    }
  };

  /* ───────────── texto plano (copiar / WhatsApp) ───────────── */

  P.plainText = function () {
    var program = App.state.program;
    var numbers = App.state.numberedBlocks();
    var lines = [];

    lines.push((program.meta.title || 'Programa Culto').trim().toUpperCase());
    var when = dateText(program.meta);
    if (when) lines.push(when);
    if ((program.meta.subtitle || '').trim()) lines.push(program.meta.subtitle.trim());
    lines.push('');

    program.blocks.forEach(function (block) {
      var type = App.TYPE_MAP[block.type] || App.TYPE_MAP.personalizado;
      var label = blockLabel(block, type);
      var data = content(block);
      var num = numbers[block.id];

      var inline = [];
      if (data.heading) inline.push(data.heading);

      var singlePerson = data.people.length === 1 && !(data.people[0].role || '').trim() &&
        (data.people[0].name || '').trim();
      if (singlePerson) inline.push(data.people[0].name.trim());

      var songsInline = data.songs.length === 1 && !(data.songs[0].numero || '').trim();
      if (songsInline) {
        var song = data.songs[0];
        inline.push((song.titulo || '') + (song.note ? ' (' + song.note + ')' : '') +
          (song.tono ? '  ' + U.formatTone(song.tono) : ''));
      }

      lines.push((num ? num + ' ' : '') + withColon(label) + (inline.length ? ' ' + inline.join(' ') : ''));

      if (data.people.length === 1 && !singlePerson) {
        var person = data.people[0];
        lines.push('  ' + ((person.role || '').trim() ? person.role.trim() + ': ' : '') +
          (person.name || '').trim() + ((person.note || '').trim() ? ' (' + person.note.trim() + ')' : ''));
      }

      if ((data.ref.cita || '').trim()) {
        lines.push('  ' + data.ref.cita.trim() +
          ((data.ref.version || '').trim() ? ' (' + data.ref.version.trim() + ')' : ''));
      }

      if (data.body) {
        data.body.split(/\n+/).forEach(function (line) {
          if (line.trim()) lines.push('  ' + line.trim());
        });
      }

      data.list.forEach(function (line) { lines.push('  • ' + line); });

      if (data.songs.length && !songsInline) {
        data.songs.forEach(function (songItem) {
          lines.push('  ● ' + (songItem.numero ? 'N°' + songItem.numero + ' ' : '') +
            (songItem.titulo || '') +
            (songItem.note ? ' (' + songItem.note + ')' : '') +
            (songItem.tono ? '  ' + U.formatTone(songItem.tono) : ''));
        });
      }

      if (data.people.length > 1) {
        data.people.forEach(function (personItem, index) {
          lines.push('  ' + U.letters(index) + ' ' +
            ((personItem.role || '').trim() ? personItem.role.trim() + ': ' : '') +
            (personItem.name || '').trim() +
            ((personItem.note || '').trim() ? ' (' + personItem.note.trim() + ')' : ''));
        });
      }

      lines.push('');
    });

    if ((program.meta.footer || '').trim()) lines.push(program.meta.footer.trim());
    return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  };
})();
