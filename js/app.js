/* Programas de Culto — arranque, barra de herramientas y diálogos */
(function () {
  'use strict';

  var App = window.App;
  var U = App.util;
  var S = App.state;
  var E = App.editor;

  var GROUP_ORDER = ['La Palabra', 'Música', 'Oración', 'El culto', 'Otros'];

  function $(id) { return document.getElementById(id); }

  /* ───────────── zoom de la vista previa ───────────── */

  var SHEET_W = 794; // 210 mm a 96 dpi

  function applyZoom() {
    var sheet = $('sheet');
    var frame = $('sheetFrame');
    var viewport = $('previewViewport');
    var label = $('zoomLabel');
    if (!sheet || !frame || !viewport) return;

    var zoom;
    if (S.ui.zoomMode === 'fit') {
      var available = Math.max(200, viewport.clientWidth - 44);
      zoom = U.clamp(Math.min(1, available / SHEET_W), 0.3, 1);
    } else {
      zoom = S.ui.zoom;
    }
    S.ui.zoom = zoom;

    // la hoja se maqueta siempre a tamaño A4 real y se escala visualmente
    var height = sheet.offsetHeight;
    if (!height || height < 100) height = Math.round(SHEET_W * 297 / 210);
    frame.style.transform = 'scale(' + zoom + ')';
    frame.style.width = Math.round(SHEET_W * zoom) + 'px';
    frame.style.height = Math.round(height * zoom) + 'px';

    if (label) label.textContent = Math.round(zoom * 100) + '%';
    var fit = $('zoomFit');
    if (fit) fit.dataset.active = String(S.ui.zoomMode === 'fit');
  }

  function setZoom(value) {
    S.ui.zoomMode = 'manual';
    S.ui.zoom = U.clamp(value, 0.35, 1.6);
    applyZoom();
    S.save();
  }

  /* ───────────── diálogos ───────────── */

  function openDialog(id) {
    var dlg = $(id);
    if (!dlg) return;
    if (!dlg.open) dlg.showModal();
  }

  function closeDialogs() {
    document.querySelectorAll('dialog[open]').forEach(function (dlg) { dlg.close(); });
  }

  /* ───────────── paleta de bloques ───────────── */

  function renderTypes(filter) {
    var query = (filter || '').trim().toLowerCase();
    var groups = {};

    App.TYPES.forEach(function (type) {
      var haystack = (type.label + ' ' + type.desc + ' ' + type.group).toLowerCase();
      if (query && haystack.indexOf(query) < 0) return;
      (groups[type.group] = groups[type.group] || []).push(type);
    });

    var html = GROUP_ORDER.filter(function (group) { return groups[group]; }).map(function (group) {
      return '<div class="type-group"><h3>' + U.esc(group) + '</h3><div class="type-grid">' +
        groups[group].map(function (type) {
          return '<button class="type-card" data-type="' + type.id + '">' +
            '<span class="tc-icon"><svg class="icon"><use href="#' + type.icon + '"/></svg></span>' +
            '<span><strong>' + U.esc(type.label) + '</strong><small>' + U.esc(type.desc) + '</small></span>' +
            '</button>';
        }).join('') +
        '</div></div>';
    }).join('');

    if (!html) {
      html = '<p class="muted" style="font-size:13px;color:#8a92a3;text-align:center;padding:24px 0">Sin resultados para “' +
        U.esc(filter) + '”.</p>';
    }

    $('typeGroups').innerHTML = html;
  }

  function openTypes() {
    renderTypes('');
    $('typeSearch').value = '';

    var hint = $('typeHint');
    if (hint) {
      var selected = S.ui.selectedId ? S.block(S.ui.selectedId) : null;
      hint.textContent = selected
        ? 'Se agregará después de «' + ((selected.label || '').trim() || 'bloque') + '».'
        : 'Se agregará al final del programa.';
    }

    openDialog('dlgTypes');
    setTimeout(function () { $('typeSearch').focus(); }, 60);
  }

  function addBlock(typeId) {
    closeDialogs();
    var id = S.addBlock(typeId, S.ui.selectedId);
    E.focusBlock(id);
  }

  /* ───────────── plantillas ───────────── */

  function renderTemplates() {
    $('templateGrid').innerHTML = App.TEMPLATES.map(function (template) {
      var bars = template.id === 'vacio'
        ? '<i style="width:40%"></i><i style="width:65%"></i><i style="width:30%"></i>'
        : '<i></i><i style="width:80%"></i><i></i><i style="width:55%"></i><i style="width:72%"></i>';
      return '<button class="template-card" data-template="' + template.id + '">' +
        '<h4>' + U.esc(template.name) + '</h4>' +
        '<p>' + U.esc(template.desc) + '</p>' +
        '<div class="template-preview">' + bars + '</div>' +
        '</button>';
    }).join('');
  }

  /* ───────────── biblioteca ───────────── */

  function renderLibrary() {
    var list = $('libraryList');
    var programs = S.programs().slice().sort(function (a, b) {
      return (b.updatedAt || '').localeCompare(a.updatedAt || '');
    });

    list.innerHTML = programs.map(function (program) {
      var active = S.program && program.id === S.program.id;
      var date = U.formatDateShort(program.meta.date);
      var count = program.blocks.length;
      var updated = program.updatedAt ? new Date(program.updatedAt) : null;
      var updatedText = updated
        ? 'Editado ' + updated.toLocaleDateString('es-CL', { day: '2-digit', month: 'short' })
        : '';
      return '<div class="library-item' + (active ? ' active' : '') + '" data-id="' + program.id + '">' +
        '<div class="li-main" data-act="open">' +
        '<strong>' + U.esc(program.meta.title || 'Programa Culto') + '</strong>' +
        '<small>' + U.esc([date, count + (count === 1 ? ' bloque' : ' bloques'), updatedText].filter(Boolean).join(' · ')) + '</small>' +
        '</div>' +
        '<div class="li-actions">' +
        '<button class="bc-btn" data-act="duplicate" title="Duplicar">' + '<svg class="icon"><use href="#i-copy"/></svg></button>' +
        '<button class="bc-btn" data-act="delete" title="Eliminar">' + '<svg class="icon"><use href="#i-trash"/></svg></button>' +
        '</div></div>';
    }).join('');
  }

  /* ───────────── menú ───────────── */

  function hideMenu() {
    var menu = $('moreMenu');
    if (menu) menu.hidden = true;
  }

  /* ───────────── acciones ───────────── */

  function doPrint() {
    S.flush();
    App.preview.markTallBlocks();
    setTimeout(function () { window.print(); }, 80);
  }

  function doCopyText() {
    U.copy(App.preview.plainText()).then(function (ok) {
      U.toast(ok ? 'Programa copiado al portapapeles' : 'No se pudo copiar', ok ? 'i-check' : 'i-close');
    });
  }

  function doExport() {
    S.flush();
    var program = S.program;
    var name = U.slug(program.meta.title) + (program.meta.date ? '-' + program.meta.date : '') + '.json';
    U.download(name, JSON.stringify(program, null, 2));
    U.toast('Programa exportado');
  }

  function doImportFile(file) {
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var data = JSON.parse(String(reader.result));
        if (data && Array.isArray(data.programs)) {
          data.programs.forEach(function (program) { S.importProgram(program); });
          U.toast('Programas importados');
        } else if (Array.isArray(data)) {
          data.forEach(function (program) { S.importProgram(program); });
          U.toast('Programas importados');
        } else {
          S.importProgram(data);
          U.toast('Programa importado');
        }
      } catch (error) {
        U.toast('El archivo no es un programa válido', 'i-close');
      }
    };
    reader.readAsText(file);
  }

  /* ───────────── eventos ───────────── */

  function updateHistoryButtons() {
    var undo = $('btnUndo');
    var redo = $('btnRedo');
    if (undo) undo.disabled = !S.canUndo();
    if (redo) redo.disabled = !S.canRedo();
  }

  function onAppChange(event) {
    var kind = event.detail && event.detail.kind;
    if (kind === 'history') { updateHistoryButtons(); return; }

    App.preview.render();

    if (kind === 'structure' || kind === 'program') {
      E.render();
    } else if (kind === 'style') {
      E.syncControls();
    }

    updateHistoryButtons();

    applyZoom();
  }

  function bindToolbar() {
    $('btnPrint').addEventListener('click', doPrint);
    $('btnPrintTop').addEventListener('click', doPrint);
    $('btnCopyText').addEventListener('click', doCopyText);

    $('btnUndo').addEventListener('click', function () { S.undo(); });
    $('btnRedo').addEventListener('click', function () { S.redo(); });

    $('btnAddBlock').addEventListener('click', openTypes);
    $('btnEmptyAdd').addEventListener('click', openTypes);

    $('btnTemplates').addEventListener('click', function () {
      renderTemplates();
      openDialog('dlgTemplates');
    });
    $('btnEmptyTemplate').addEventListener('click', function () {
      renderTemplates();
      openDialog('dlgTemplates');
    });

    $('btnLibrary').addEventListener('click', function () {
      renderLibrary();
      openDialog('dlgLibrary');
    });

    $('btnMore').addEventListener('click', function (event) {
      event.stopPropagation();
      var menu = $('moreMenu');
      menu.hidden = !menu.hidden;
    });

    $('moreMenu').addEventListener('click', function (event) {
      var btn = event.target.closest('[data-cmd]');
      if (!btn) return;
      hideMenu();
      var cmd = btn.dataset.cmd;
      if (cmd === 'new') {
        S.newProgram();
        U.toast('Programa nuevo creado');
      } else if (cmd === 'duplicate') {
        S.duplicateProgram();
        U.toast('Programa duplicado');
      } else if (cmd === 'copy') {
        doCopyText();
      } else if (cmd === 'export') {
        doExport();
      } else if (cmd === 'import') {
        $('fileImport').click();
      } else if (cmd === 'print') {
        doPrint();
      } else if (cmd === 'help') {
        openDialog('dlgHelp');
      }
    });

    document.addEventListener('click', function (event) {
      var menu = $('moreMenu');
      if (menu && !menu.hidden && !event.target.closest('.menu-wrap')) hideMenu();
    });

    $('fileImport').addEventListener('change', function () {
      var file = this.files && this.files[0];
      if (file) doImportFile(file);
      this.value = '';
    });

    // paleta
    $('typeGroups').addEventListener('click', function (event) {
      var card = event.target.closest('[data-type]');
      if (!card) return;
      addBlock(card.dataset.type);
    });
    $('typeSearch').addEventListener('input', function () {
      renderTypes(this.value);
    });

    // plantillas
    $('templateGrid').addEventListener('click', function (event) {
      var card = event.target.closest('[data-template]');
      if (!card) return;
      var id = card.dataset.template;
      if (S.program.blocks.length && !window.confirm('Esto reemplaza los bloques del programa actual. ¿Continuar?')) return;
      closeDialogs();
      S.applyTemplate(id);
      U.toast('Plantilla aplicada');
    });

    // biblioteca
    $('libraryList').addEventListener('click', function (event) {
      var item = event.target.closest('.library-item');
      if (!item) return;
      var id = item.dataset.id;
      var action = event.target.closest('[data-act]');
      var act = action ? action.dataset.act : 'open';

      if (act === 'delete') {
        if (!window.confirm('¿Eliminar este programa? No se puede deshacer.')) return;
        if (S.deleteProgram(id)) {
          renderLibrary();
          U.toast('Programa eliminado');
        }
        return;
      }
      if (act === 'duplicate') {
        S.switchTo(id);
        S.duplicateProgram(id);
        renderLibrary();
        U.toast('Programa duplicado');
        return;
      }
      S.switchTo(id);
      closeDialogs();
      U.toast('Programa abierto');
    });

    // zoom
    $('zoomIn').addEventListener('click', function () {
      setZoom((S.ui.zoom || 1) + 0.1);
    });
    $('zoomOut').addEventListener('click', function () {
      setZoom((S.ui.zoom || 1) - 0.1);
    });
    $('zoomFit').addEventListener('click', function () {
      S.ui.zoomMode = 'fit';
      applyZoom();
      S.save();
    });

    // cerrar diálogos
    document.querySelectorAll('dialog').forEach(function (dlg) {
      dlg.addEventListener('click', function (event) {
        if (event.target === dlg) dlg.close();
        else if (event.target.closest('[data-close]')) dlg.close();
      });
    });

    // pestañas móviles
    document.querySelectorAll('.mobile-tabs button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var tab = btn.dataset.tab;
        document.body.dataset.tab = tab;
        document.querySelectorAll('.mobile-tabs button').forEach(function (other) {
          other.classList.toggle('active', other === btn);
        });
        if (tab === 'preview') requestAnimationFrame(applyZoom);
      });
    });

    window.addEventListener('beforeprint', function () { App.preview.markTallBlocks(); });

    window.addEventListener('resize', function () {
      if (S.ui.zoomMode === 'fit') applyZoom();
    });

    if (window.ResizeObserver) {
      var viewport = $('previewViewport');
      if (viewport) new ResizeObserver(function () {
        if (S.ui.zoomMode === 'fit') applyZoom();
      }).observe(viewport);
    }

    window.addEventListener('beforeunload', function () { S.flush(); });

    document.addEventListener('keydown', function (event) {
      var target = event.target;
      var tag = (target.tagName || '').toLowerCase();
      var typing = tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable;
      var mod = event.ctrlKey || event.metaKey;

      if (mod && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        if (event.shiftKey) S.redo(); else S.undo();
        return;
      }
      if (mod && event.key.toLowerCase() === 'y') {
        event.preventDefault();
        S.redo();
        return;
      }
      if (mod && event.key.toLowerCase() === 'p') {
        event.preventDefault();
        doPrint();
        return;
      }
      if (mod && event.key.toLowerCase() === 's') {
        event.preventDefault();
        S.flush();
        U.toast('Programa guardado');
        return;
      }
      if (event.key === 'Escape') {
        hideMenu();
        closeDialogs();
        return;
      }
      if (!typing && !mod && (event.key === 'b' || event.key === 'B')) {
        event.preventDefault();
        openTypes();
      }
    });
  }

  /* ───────────── arranque ───────────── */

  function boot() {
    S.init();
    E.mount();
    App.dnd.mount();
    bindToolbar();

    document.addEventListener('app:change', onAppChange);

    E.render();
    App.preview.render();
    applyZoom();
    updateHistoryButtons();

    // primera visita: plantilla dominical lista para editar
    if (S.firstRun && !S.program.blocks.length) {
      S.applyTemplate('dominical');
      U.toast('Empezamos con una plantilla de culto dominical');
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
