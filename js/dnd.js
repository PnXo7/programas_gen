/* Programas de Culto — arrastrar y soltar para reordenar bloques */
(function () {
  'use strict';

  var App = window.App = window.App || {};
  var S = App.state;

  var D = App.dnd = {};
  var listEl = null;
  var line = null;
  var dragIndex = -1;
  var dropIndex = -1;

  function cards() {
    return Array.prototype.slice.call(listEl.querySelectorAll('.block-card'));
  }

  function ensureLine() {
    // el editor se repinta tras cada cambio: la línea anterior queda desconectada
    if (line && line.isConnected) return line;
    line = document.createElement('div');
    line.className = 'drop-line';
    line.hidden = true;
    listEl.appendChild(line);
    return line;
  }

  function indexAt(clientY) {
    var items = cards();
    for (var i = 0; i < items.length; i++) {
      var rect = items[i].getBoundingClientRect();
      if (clientY < rect.top + rect.height / 2) return i;
    }
    return items.length;
  }

  function showLine(index) {
    var items = cards();
    var el = ensureLine();
    var top;
    if (!items.length) {
      top = 0;
    } else if (index >= items.length) {
      var last = items[items.length - 1];
      top = last.offsetTop + last.offsetHeight + 3;
    } else {
      top = items[index].offsetTop - 5;
    }
    el.style.top = top + 'px';
    el.hidden = false;
  }

  function clear() {
    if (line) line.hidden = true;
    cards().forEach(function (card) {
      card.classList.remove('dragging', 'drop-target');
    });
    dropIndex = -1;
    dragIndex = -1;
  }

  function autoScroll(event) {
    var scroll = document.getElementById('editorScroll');
    if (!scroll) return;
    var rect = scroll.getBoundingClientRect();
    if (event.clientY < rect.top + 70) scroll.scrollTop -= 14;
    else if (event.clientY > rect.bottom - 90) scroll.scrollTop += 14;
  }

  D.mount = function () {
    listEl = document.getElementById('blocksList');
    if (!listEl) return;

    listEl.addEventListener('dragstart', function (event) {
      var handle = event.target.closest ? event.target.closest('.drag-handle, .bc-num') : null;
      if (!handle) {
        event.preventDefault();
        return;
      }
      var card = handle.closest('.block-card');
      if (!card) return;
      dragIndex = cards().indexOf(card);
      card.classList.add('dragging');
      try {
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', card.dataset.id);
        event.dataTransfer.setDragImage(card, 30, 20);
      } catch (e) { /* algunos navegadores no permiten setDragImage con nodos */ }
    });

    listEl.addEventListener('dragover', function (event) {
      if (dragIndex < 0) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = 'move';
      autoScroll(event);
      var index = indexAt(event.clientY);
      if (index !== dropIndex) {
        dropIndex = index;
        showLine(index);
      }
    });

    listEl.addEventListener('dragleave', function (event) {
      if (!listEl.contains(event.relatedTarget)) {
        if (line) line.hidden = true;
      }
    });

    listEl.addEventListener('drop', function (event) {
      if (dragIndex < 0) return;
      event.preventDefault();
      var target = indexAt(event.clientY);
      var from = dragIndex;
      clear();
      if (target === from || target === from + 1) return;
      S.moveBlock(from, target);
    });

    listEl.addEventListener('dragend', function () {
      clear();
    });

    // teclado: Alt + flechas sobre el asa mueve el bloque
    listEl.addEventListener('keydown', function (event) {
      if (!event.altKey) return;
      var handle = event.target.closest ? event.target.closest('.drag-handle') : null;
      if (!handle) return;
      var card = handle.closest('.block-card');
      if (!card) return;
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        S.nudgeBlock(card.dataset.id, -1);
      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        S.nudgeBlock(card.dataset.id, 1);
      }
    });
  };
})();
