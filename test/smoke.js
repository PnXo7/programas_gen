/* Prueba de humo con jsdom: carga la app y ejercita el flujo principal */
const fs = require('fs');
const path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

const errors = [];
const vc = new VirtualConsole();
vc.on('jsdomError', (e) => errors.push('jsdomError: ' + e.message + '\n' + (e.stack || '')));
vc.on('error', (msg) => errors.push('console.error: ' + msg));

const dom = new JSDOM(html, {
  runScripts: 'dangerously',
  resources: undefined,
  url: 'http://localhost/',
  pretendToBeVisual: true,
  virtualConsole: vc,
  beforeParse(window) {
    // stubs de APIs no implementadas
    window.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
    window.HTMLDialogElement.prototype.close = function () { this.open = false; };
    window.confirm = () => true;
    window.print = () => {};
    window.ResizeObserver = class { observe() {} disconnect() {} };
  }
});

// inyectar los scripts manualmente (jsdom no descarga recursos)
const scripts = ['js/util.js', 'js/data.js', 'js/state.js', 'js/preview.js', 'js/editor.js', 'js/dnd.js', 'js/app.js'];
const doc = dom.window.document;
for (const src of scripts) {
  const code = fs.readFileSync(path.join(root, src), 'utf8');
  const el = doc.createElement('script');
  el.textContent = code;
  doc.body.appendChild(el);
}

const { window } = dom;
const { App } = window;
const $ = (id) => doc.getElementById(id);

function assert(cond, msg) {
  if (!cond) { errors.push('ASSERT: ' + msg); console.log('✗ ' + msg); }
  else console.log('✓ ' + msg);
}

// dispara DOMContentLoaded / boot
window.document.dispatchEvent(new window.Event('DOMContentLoaded'));

assert(!!App, 'App cargado');
assert(App.state.program, 'programa activo');
assert(App.state.program.blocks.length === 10, 'plantilla dominical tiene 10 bloques (obtenido: ' + App.state.program.blocks.length + ')');
assert(doc.querySelectorAll('.block-card').length === 10, 'el editor pintó 10 tarjetas');
assert(doc.querySelectorAll('#sheet .blk').length === 10, 'la hoja pintó 10 bloques');

// numeración
const nums = Array.from(doc.querySelectorAll('#sheet .blk-num')).map((n) => n.textContent);
assert(nums[0] === '01.' && nums[1] === '02.' && nums[9] === '10.', 'numeración 01..10 → ' + nums.join(' '));

// mover el bloque 5 (predicación) al inicio
const before = App.state.program.blocks.map((b) => b.label);
App.state.moveBlock(6, 0);
const after = App.state.program.blocks.map((b) => b.label);
assert(after[0] === before[6], 'moveBlock movió el bloque al inicio');
const nums2 = Array.from(doc.querySelectorAll('#sheet .blk-num')).map((n) => n.textContent);
assert(nums2[0] === '01.' && nums2[9] === '10.', 'renumeró tras mover');

// undo
App.state.undo();
const undone = App.state.program.blocks.map((b) => b.label);
assert(undone[0] === before[0], 'undo restauró el orden');

// agregar bloque
const id = App.state.addBlock('oracion', null);
assert(App.state.program.blocks.length === 11, 'addBlock agregó un bloque');
assert(doc.querySelectorAll('.block-card').length === 11, 'el editor repintó 11 tarjetas');

// editar un campo de texto
App.state.setBlockValue(id, 'label', 'Oración de prueba');
assert(App.state.block(id).label === 'Oración de prueba', 'setBlockValue cambió la etiqueta');
assert(doc.querySelector('#sheet [data-id="' + id + '"] .blk-label').textContent.startsWith('Oración de prueba'), 'la hoja refleja la etiqueta');

// columnas por bloque
const lectura = App.state.program.blocks.find((b) => b.type === 'lectura');
App.state.updateBlock(lectura.id, { columns: 2 }, true);
assert(doc.querySelector('#sheet [data-id="' + lectura.id + '"]').classList.contains('cols-2'), 'bloque de lectura a 2 columnas');
assert(!doc.querySelector('#sheet [data-id="' + id + '"]').classList.contains('cols-2'), 'las columnas son solo de ese bloque');

// estilos
App.state.setStyle('theme', 'moderno', true);
assert($('sheet').dataset.theme === 'moderno', 'tema aplicado');
assert(doc.querySelectorAll('#themeGrid .theme-opt').length === 4, 'paleta de estilos');

// numeración romana
App.state.setNumbering('format', 'roman', true);
assert(doc.querySelector('#sheet .blk-num').textContent === 'I.', 'numeración romana');

// sin números
App.state.setNumbering('format', 'none', true);
assert(doc.querySelectorAll('#sheet .blk-num')[0].textContent === '', 'sin numeración');

// texto plano
const plain = App.preview.plainText();
assert(plain.includes('LECTURA BÍBLICA') || plain.includes('Lectura Bíblica') || plain.length > 80, 'texto plano generado (' + plain.length + ' chars)');

// bloques vacíos / sin contenido no rompen el render
App.state.addBlock('personalizado', null);
assert(doc.querySelectorAll('#sheet .blk').length === 12, 'bloque personalizado vacío renderiza');

// guardar y recargar estado
App.state.flush();
const saved = window.localStorage.getItem('programas-culto.v2');
assert(!!saved && JSON.parse(saved).programs.length >= 1, 'persistió en localStorage');

// normalización de importación
const normal = App.normalizeProgram({ blocks: [{ type: 'cancion', songs: [{ titulo: 'X' }] }] });
assert(normal.blocks.length === 1 && normal.blocks[0].show.songs === true, 'normalizeProgram completa campos');

// plantillas
assert(App.TEMPLATES.length === 5, 'hay 5 plantillas');
App.TEMPLATES.forEach((t) => {
  const blocks = t.build();
  assert(Array.isArray(blocks), 'plantilla ' + t.id + ' construye ' + blocks.length + ' bloques');
});

/* ── interacciones de UI ── */
function click(el, label) {
  const ev = new window.MouseEvent('click', { bubbles: true, cancelable: true });
  el.dispatchEvent(ev);
}

// abrir paleta y agregar bloque desde el diálogo
click($('btnAddBlock'));
assert($('dlgTypes').open === true, 'abre el diálogo de tipos');
const typeBtn = doc.querySelector('#typeGroups [data-type="santacena"]');
assert(!!typeBtn, 'la paleta lista el tipo Santa Cena');
const countBefore = App.state.program.blocks.length;
click(typeBtn);
assert(App.state.program.blocks.length === countBefore + 1, 'agregar bloque desde la paleta');
assert(App.state.program.blocks[App.state.program.blocks.length - 1].type === 'santacena', 'el bloque agregado es del tipo elegido');

// mover con los botones del editor
const firstCard = doc.querySelector('.block-card');
const firstName = App.state.program.blocks[0].label;
click(firstCard.querySelector('[data-act="down"]'));
assert(App.state.program.blocks[1].label === firstName, 'el botón bajar mueve el bloque');

// editar etiqueta desde el input
const card = doc.querySelector('.block-card');
const labelInput = card.querySelector('.bc-label');
labelInput.value = 'Etiqueta editada';
labelInput.dispatchEvent(new window.Event('input', { bubbles: true }));
assert(App.state.program.blocks[0].label === 'Etiqueta editada', 'input de etiqueta actualiza el estado');
assert(doc.querySelector('#sheet .blk-label').textContent.includes('Etiqueta editada'), 'y la hoja');

// desactivar numeración de un bloque
const numBtn = card.querySelector('[data-act="number"]');
click(numBtn);
assert(App.state.program.blocks[0].numbered === false, 'botón numerado desactiva el número');
assert(doc.querySelector('#sheet .blk').classList.contains('no-num'), 'el bloque pierde la columna de número');

// personas
const addPerson = card.querySelector('[data-act="add-person"]');
if (addPerson) {
  const before = App.state.program.blocks[0].people.length;
  click(addPerson);
  assert(App.state.program.blocks[0].people.length === before + 1, 'agrega persona');
}

// menú de campos (volver a consultar la tarjeta: el editor se repintó)
const freshCard = doc.querySelector('.block-card');
click(freshCard.querySelector('[data-act="fields"]'));
assert(freshCard.querySelector('.field-menu').hidden === false, 'abre el menú de campos');
const songsBefore = App.state.program.blocks[0].show.songs;
click(freshCard.querySelector('[data-act="field-toggle"][data-key="songs"]'));
assert(App.state.program.blocks[0].show.songs === !songsBefore, 'el menú de campos alterna Canciones');

// inyección HTML escapada
App.state.setBlockValue(App.state.program.blocks[0].id, 'label', '<img src=x onerror=alert(1)>');
assert(!doc.querySelector('#sheet img'), 'el HTML del editor se escapa');

// el programa no pierde bloques al cambiar de tema y numeración
App.state.setStyle('theme', 'minimal', true);
App.state.setNumbering('format', 'dot', true);
assert(doc.querySelectorAll('#sheet .blk').length === App.state.program.blocks.length, 'render estable tras cambios de estilo');

/* diálogos y biblioteca */
click($('btnTemplates'));
assert($('dlgTemplates').open === true, 'abre el diálogo de plantillas');
assert(doc.querySelectorAll('#templateGrid .template-card').length === 5, 'lista las 5 plantillas');
click(doc.querySelector('#templateGrid [data-template="santacena"]'));
assert(App.state.program.blocks.length === 12, 'aplica la plantilla Santa Cena');

click($('btnLibrary'));
assert($('dlgLibrary').open === true, 'abre Mis programas');
assert(doc.querySelectorAll('#libraryList .library-item').length >= 1, 'lista los programas guardados');

const firstProgramId = App.state.program.id;
App.state.duplicateProgram();
assert(App.state.program.id !== firstProgramId, 'duplica el programa');
assert(App.state.programs().length === 2, 'quedan 2 programas');
App.state.switchTo(firstProgramId);
assert(App.state.program.id === firstProgramId, 'cambia de programa');
assert(App.state.deleteProgram(App.state.programs().filter((p) => p.id !== firstProgramId)[0].id), 'elimina el otro programa');

/* numeración con "empezar en" */
App.state.setNumbering('format', 'dot', true);
App.state.setNumbering('start', 5, true);
assert(doc.querySelector('#sheet .blk-num').textContent === '5.', 'empieza en 5 → ' + doc.querySelector('#sheet .blk-num').textContent);
App.state.setNumbering('start', 1, true);

/* texto plano con formato */
const txt = App.preview.plainText();
assert(txt.split('\n').length > 6, 'texto plano multilínea');
assert(/\d+\./.test(txt), 'texto plano conserva la numeración');

/* deshacer tras escribir */
const target = App.state.program.blocks[0];
const beforeLabel = target.label;
const card2 = doc.querySelector('.block-card');
const inp = card2.querySelector('.bc-label');
inp.value = 'Texto escrito a mano';
inp.dispatchEvent(new window.Event('input', { bubbles: true }));
assert(App.state.program.blocks[0].label === 'Texto escrito a mano', 'escribe en el input');
App.state.undo();
assert(App.state.program.blocks[0].label === beforeLabel, 'un solo Ctrl+Z revierte la escritura (' + App.state.program.blocks[0].label + ')');

/* regresión: al imprimir, el texto a 2 columnas debe repartirse */
const sheetCss = fs.readFileSync(path.join(root, 'css/sheet.css'), 'utf8');
const printCss = sheetCss.slice(sheetCss.indexOf('@media print'));
assert(/\.blk\.cols-2 \.blk-body \{ column-fill: balance; \}/.test(printCss),
  'impresión: el bloque a 2 columnas usa column-fill: balance (si no, imprime en una sola columna)');
assert(!/column-fill: auto/.test(printCss), 'impresión: ningún bloque queda con column-fill: auto');
assert(/\.blk\.blk-breakable \{ break-inside: auto/.test(printCss),
  'impresión: los bloques más largos que una hoja se pueden partir');

/* los bloques se marcan como "partibles" según su alto */
App.state.applyTemplate('dominical', true);
App.preview.render();
assert(typeof App.preview.markTallBlocks === 'function', 'existe markTallBlocks');

console.log('\n--- errores ---');
if (!errors.length) console.log('ninguno');
else errors.forEach((e) => console.log(e));
process.exit(errors.length ? 1 : 0);
