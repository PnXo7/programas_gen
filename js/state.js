/* Programas de Culto — estado, persistencia e historial */
(function () {
  'use strict';

  var App = window.App = window.App || {};
  var U = App.util;
  var KEY = 'programas-culto.v2';

  var S = App.state = {};

  var db = { version: 2, activeId: null, programs: [], prefs: {} };
  var past = [];
  var future = [];
  var pendingSnap = null;
  var snapTimer = null;

  S.program = null;
  S.ui = {
    selectedId: null,
    open: {},
    zoomMode: 'fit',
    zoom: 1
  };

  /* ───────────── eventos ───────────── */

  S.emit = function (kind) {
    document.dispatchEvent(new CustomEvent('app:change', { detail: { kind: kind || 'text' } }));
  };

  /* ───────────── persistencia ───────────── */

  var saveTimer = null;

  function writeDB() {
    var program = S.program;
    if (program) {
      program.updatedAt = new Date().toISOString();
      var index = db.programs.findIndex(function (p) { return p.id === program.id; });
      if (index >= 0) db.programs[index] = program; else db.programs.push(program);
    }
    db.activeId = program ? program.id : null;
    db.prefs = { zoomMode: S.ui.zoomMode, zoom: S.ui.zoom };
    try {
      localStorage.setItem(KEY, JSON.stringify(db));
    } catch (e) {
      console.warn('No se pudo guardar', e);
    }
  }

  function setSaveState(state) {
    var el = document.getElementById('saveState');
    if (!el) return;
    el.textContent = state === 'saving' ? 'Guardando…' : state === 'dirty' ? 'Sin guardar' : 'Guardado';
    el.dataset.dirty = state === 'saved' ? '0' : '1';
  }

  S.save = function () {
    setSaveState('saving');
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      writeDB();
      setSaveState('saved');
    }, 320);
  };

  S.flush = function () {
    clearTimeout(saveTimer);
    writeDB();
    setSaveState('saved');
  };

  /* ───────────── historial ───────────── */

  function pushSnapshot(snapshot) {
    past.push(snapshot || U.clone(S.program));
    if (past.length > 80) past.shift();
    future.length = 0;
    S.emit('history');
  }

  function flushPending() {
    clearTimeout(snapTimer);
    if (pendingSnap) {
      past.push(pendingSnap);
      if (past.length > 80) past.shift();
      future.length = 0;
      pendingSnap = null;
      S.emit('history');
    }
  }

  /* Registra el estado previo a una edición de texto (agrupada por inactividad) */
  S.beginEdit = function () {
    if (!pendingSnap) pendingSnap = U.clone(S.program);
    clearTimeout(snapTimer);
    snapTimer = setTimeout(flushPending, 900);
  };

  S.canUndo = function () { return past.length > 0 || !!pendingSnap; };
  S.canRedo = function () { return future.length > 0; };

  function replaceProgram(program) {
    var index = db.programs.findIndex(function (p) { return p.id === S.program.id; });
    S.program = program;
    if (index >= 0) db.programs[index] = program;
    S.save();
    S.emit('program');
  }

  S.undo = function () {
    if (pendingSnap) {
      clearTimeout(snapTimer);
      past.push(pendingSnap);
      if (past.length > 80) past.shift();
      pendingSnap = null;
      future.length = 0;
    }
    if (!past.length) return;
    future.push(U.clone(S.program));
    replaceProgram(past.pop());
  };

  S.redo = function () {
    if (!future.length) return;
    past.push(U.clone(S.program));
    replaceProgram(future.pop());
  };

  /* ───────────── carga ───────────── */

  S.init = function () {
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { raw = null; }

    S.firstRun = !(raw && Array.isArray(raw.programs) && raw.programs.length);

    if (raw && Array.isArray(raw.programs) && raw.programs.length) {
      db.programs = raw.programs.map(App.normalizeProgram);
      db.activeId = raw.activeId;
      db.prefs = raw.prefs || {};
      S.ui.zoomMode = db.prefs.zoomMode || 'fit';
      S.ui.zoom = Number(db.prefs.zoom) || 1;
    } else {
      var program = App.newProgram();
      db.programs = [program];
      db.activeId = program.id;
    }

    S.program = db.programs.find(function (p) { return p.id === db.activeId; }) || db.programs[0];
    db.activeId = S.program.id;
    S.ui.selectedId = null;
  };

  S.programs = function () { return db.programs; };

  /* ───────────── programas ───────────── */

  S.setMeta = function (path, value, structural) {
    if (!S.program) return;
    if (structural) { flushPending(); pushSnapshot(); } else { S.beginEdit(); }
    U.setPath(S.program.meta, path, value);
    S.save();
    S.emit(structural ? 'structure' : 'text');
  };

  S.setStyle = function (key, value, structural) {
    if (!S.program) return;
    if (structural) { flushPending(); pushSnapshot(); } else { S.beginEdit(); }
    S.program.style[key] = value;
    S.save();
    S.emit(structural ? 'style' : 'text');
  };

  S.setNumbering = function (key, value, structural) {
    if (!S.program) return;
    if (structural) { flushPending(); pushSnapshot(); } else { S.beginEdit(); }
    S.program.numbering[key] = value;
    S.save();
    S.emit(structural ? 'structure' : 'text');
  };

  S.newProgram = function (templateId) {
    flushPending();
    var program = App.newProgram();
    var template = App.TEMPLATES.find(function (t) { return t.id === templateId; });
    if (template) program.blocks = template.build();
    if (template && template.id !== 'vacio') {
      program.meta.title = 'Programa Culto';
    }
    db.programs.push(program);
    db.activeId = program.id;
    S.program = program;
    past = [];
    future = [];
    S.ui.selectedId = null;
    S.ui.open = {};
    S.save();
    S.emit('program');
    return program;
  };

  S.applyTemplate = function (templateId) {
    var template = App.TEMPLATES.find(function (t) { return t.id === templateId; });
    if (!template) return;
    flushPending();
    pushSnapshot();
    S.program.blocks = template.build();
    S.ui.selectedId = null;
    S.ui.open = {};
    S.save();
    S.emit('program');
  };

  S.switchTo = function (id) {
    var program = db.programs.find(function (p) { return p.id === id; });
    if (!program || program === S.program) return;
    flushPending();
    S.flush();
    S.program = program;
    db.activeId = id;
    past = [];
    future = [];
    S.ui.selectedId = null;
    S.ui.open = {};
    writeDB();
    S.emit('program');
  };

  S.duplicateProgram = function (id) {
    var source = db.programs.find(function (p) { return p.id === id; }) || S.program;
    flushPending();
    var copy = App.normalizeProgram(U.clone(source));
    copy.id = U.uid('p');
    copy.createdAt = new Date().toISOString();
    copy.meta.title = source.meta.title + ' (copia)';
    db.programs.push(copy);
    S.program = copy;
    db.activeId = copy.id;
    past = [];
    future = [];
    S.ui.selectedId = null;
    S.save();
    S.emit('program');
    return copy;
  };

  S.deleteProgram = function (id) {
    if (db.programs.length <= 1) {
      U.toast('Debe quedar al menos un programa');
      return false;
    }
    db.programs = db.programs.filter(function (p) { return p.id !== id; });
    if (db.activeId === id) {
      S.program = db.programs[0];
      db.activeId = S.program.id;
      past = [];
      future = [];
      S.emit('program');
    }
    S.save();
    return true;
  };

  S.importProgram = function (raw) {
    var program = App.normalizeProgram(raw);
    program.id = U.uid('p');
    db.programs.push(program);
    S.program = program;
    db.activeId = program.id;
    past = [];
    future = [];
    S.ui.selectedId = null;
    S.save();
    S.emit('program');
    return program;
  };

  /* ───────────── bloques ───────────── */

  function indexOf(id) {
    return S.program.blocks.findIndex(function (b) { return b.id === id; });
  }

  S.block = function (id) { return S.program.blocks.find(function (b) { return b.id === id; }); };

  S.addBlock = function (typeId, afterId) {
    var block = App.createBlock(typeId);
    var index = afterId ? indexOf(afterId) + 1 : S.program.blocks.length;
    if (index <= 0) index = S.program.blocks.length;
    flushPending();
    pushSnapshot();
    S.program.blocks.splice(index, 0, block);
    S.ui.selectedId = block.id;
    S.ui.open[block.id] = true;
    S.save();
    S.emit('program');
    return block.id;
  };

  S.removeBlock = function (id) {
    var index = indexOf(id);
    if (index < 0) return;
    flushPending();
    pushSnapshot();
    S.program.blocks.splice(index, 1);
    if (S.ui.selectedId === id) S.ui.selectedId = null;
    delete S.ui.open[id];
    S.save();
    S.emit('program');
  };

  S.duplicateBlock = function (id) {
    var index = indexOf(id);
    if (index < 0) return;
    flushPending();
    pushSnapshot();
    var copy = U.clone(S.program.blocks[index]);
    copy.id = U.uid('b');
    S.program.blocks.splice(index + 1, 0, copy);
    S.ui.selectedId = copy.id;
    S.ui.open[copy.id] = true;
    S.save();
    S.emit('program');
  };

  S.moveBlock = function (fromIndex, toIndex) {
    var blocks = S.program.blocks;
    if (fromIndex === toIndex || fromIndex < 0 || fromIndex >= blocks.length) return;
    flushPending();
    pushSnapshot();
    var item = blocks.splice(fromIndex, 1)[0];
    if (toIndex > fromIndex) toIndex -= 1;
    toIndex = U.clamp(toIndex, 0, blocks.length);
    blocks.splice(toIndex, 0, item);
    S.save();
    S.emit('program');
  };

  S.nudgeBlock = function (id, delta) {
    var index = indexOf(id);
    if (index < 0) return;
    var target = index + delta;
    if (target < 0 || target >= S.program.blocks.length) return;
    flushPending();
    pushSnapshot();
    var blocks = S.program.blocks;
    var item = blocks.splice(index, 1)[0];
    blocks.splice(target, 0, item);
    S.save();
    S.emit('program');
  };

  /* Edición de un campo (sin re-render del editor para no perder el foco) */
  S.setBlockValue = function (id, path, value, structural) {
    var block = S.block(id);
    if (!block) return;
    if (structural) { flushPending(); pushSnapshot(); } else { S.beginEdit(); }
    U.setPath(block, path, value);
    S.save();
    S.emit(structural ? 'structure' : 'text');
  };

  S.updateBlock = function (id, patch, structural) {
    var block = S.block(id);
    if (!block) return;
    if (structural) { flushPending(); pushSnapshot(); } else { S.beginEdit(); }
    Object.assign(block, patch);
    S.save();
    S.emit(structural ? 'structure' : 'text');
  };

  S.select = function (id) {
    S.ui.selectedId = id;
    document.querySelectorAll('.block-card').forEach(function (card) {
      card.classList.toggle('selected', card.dataset.id === id);
    });
  };

  /* Numeración calculada */
  S.numberedBlocks = function () {
    var format = S.program.numbering.format;
    var n = Number(S.program.numbering.start) || 0;
    var map = {};
    S.program.blocks.forEach(function (block) {
      if (block.numbered && format !== 'none') {
        map[block.id] = U.formatNumber(n, format);
        n += 1;
      } else {
        map[block.id] = '';
      }
    });
    return map;
  };
})();
