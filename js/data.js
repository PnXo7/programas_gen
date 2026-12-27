/* Programas de Culto — tipos de bloque, estilos y plantillas */
(function () {
  'use strict';

  var App = window.App = window.App || {};
  var U = App.util;

  /* ───────────── tipos de bloque ───────────── */

  var TYPES = [
    {
      id: 'lectura', label: 'Lectura Bíblica', icon: 'i-book', group: 'La Palabra',
      desc: 'Cita, versión y pasaje completo',
      fields: { ref: true, body: true, columns: true }
    },
    {
      id: 'texto', label: 'Texto Bíblico', icon: 'i-book', group: 'La Palabra',
      desc: 'Pasaje con párrafo a 1 o 2 columnas',
      fields: { ref: true, body: true, columns: true }
    },
    {
      id: 'cita', label: 'Cita bíblica', icon: 'i-book', group: 'La Palabra',
      desc: 'Solo la referencia, sin párrafo',
      fields: { ref: true }
    },
    {
      id: 'predicacion', label: 'Predicación', icon: 'i-mic', group: 'La Palabra',
      desc: 'Encargado, texto y tema',
      fields: { people: true, ref: true, body: true },
      seed: function (b) { b.people = [{ role: 'Predicador' }]; }
    },
    {
      id: 'cancion', label: 'Canción / Himno', icon: 'i-note', group: 'Música',
      desc: 'Número de himno, título y tono',
      fields: { songs: true },
      seed: function (b) { b.songs = [{ numero: '', titulo: '', tono: '', note: '' }]; }
    },
    {
      id: 'alabanza', label: 'Alabanzas', icon: 'i-note', group: 'Música',
      desc: 'Varias canciones seguidas',
      fields: { songs: true },
      seed: function (b) {
        b.songs = [
          { numero: '', titulo: '', tono: '', note: '' },
          { numero: '', titulo: '', tono: '', note: '' }
        ];
      }
    },
    {
      id: 'oracion', label: 'Oración', icon: 'i-candle', group: 'Oración',
      desc: 'Motivos y quién dirige',
      fields: { people: true, list: true },
      seed: function (b) { b.people = [{ role: 'Dirige' }]; }
    },
    {
      id: 'intercesion', label: 'Oración e intercesión', icon: 'i-candle', group: 'Oración',
      desc: 'Varios hermanos y motivos',
      fields: { people: true, list: true },
      seed: function (b) {
        b.people = [{ role: '', note: 'Iglesia local' }, { role: '', note: 'Iglesia universal' }];
      }
    },
    {
      id: 'bendicion', label: 'Oración y bendición apostólica', icon: 'i-sparkle', group: 'Oración',
      desc: 'Bendición final del culto',
      fields: { body: true, people: true },
      seed: function (b) {
        b.body = '“La gracia del Señor Jesucristo, el amor de Dios y la comunión del Espíritu Santo sean con todos vosotros” (2 Corintios 13:14).';
        b.people = [{ role: 'Oración final' }];
      }
    },
    {
      id: 'santacena', label: 'Santa Cena', icon: 'i-cup', group: 'El culto',
      desc: 'Encargado y canto de la mesa',
      fields: { people: true, songs: true },
      seed: function (b) {
        b.people = [{ role: '' }];
        b.songs = [{ numero: '', titulo: '', tono: '', note: 'Santa Cena' }];
      }
    },
    {
      id: 'ofrenda', label: 'Gratitud / Ofrenda', icon: 'i-gift', group: 'El culto',
      desc: 'Texto y canto al recibir la ofrenda',
      fields: { heading: true, ref: true, body: true, songs: true },
      seed: function (b) {
        b.heading = 'Se recibe ofrenda';
        b.songs = [{ numero: '', titulo: '', tono: '', note: '' }];
      }
    },
    {
      id: 'avisos', label: 'Avisos', icon: 'i-bell', group: 'El culto',
      desc: 'Anuncios de la iglesia',
      fields: { list: true }
    },
    {
      id: 'seccion', label: 'Sección', icon: 'i-lines', group: 'Otros',
      desc: 'Encabezado sin número',
      fields: { body: true },
      numbered: false
    },
    {
      id: 'personalizado', label: 'Bloque personalizado', icon: 'i-plus', group: 'Otros',
      desc: 'Todos los campos disponibles',
      fields: { heading: true, ref: true, body: true, columns: true, list: true, people: true, songs: true }
    }
  ];

  var TYPE_MAP = {};
  TYPES.forEach(function (t) { TYPE_MAP[t.id] = t; });

  App.TYPES = TYPES;
  App.TYPE_MAP = TYPE_MAP;

  /* ───────────── opciones ───────────── */

  App.TONES = ['', 'Do', 'Do♯', 'Re♭', 'Re', 'Mi♭', 'Mi', 'Fa', 'Fa♯', 'Sol♭', 'Sol', 'Sol♯', 'La♭', 'La', 'Si♭', 'Si'];

  App.THEMES = [
    { id: 'clasico', name: 'Clásico', hint: 'Serif, centrado' },
    { id: 'moderno', name: 'Moderno', hint: 'Números en color' },
    { id: 'minimal', name: 'Minimal', hint: 'Limpio y sobrio' },
    { id: 'compacto', name: 'Compacto', hint: 'Cabe en 1 hoja' }
  ];

  App.ACCENTS = ['#1f6f6b', '#1e3a8a', '#4c1d95', '#9d174d', '#b45309', '#4d7c0f', '#0f172a', '#b91c1c'];

  /* ───────────── fábrica de bloques ───────────── */

  function emptyShow() {
    return { heading: false, people: false, songs: false, ref: false, body: false, columns: false, list: false };
  }

  App.createBlock = function (typeId, overrides) {
    var type = TYPE_MAP[typeId] || TYPE_MAP.personalizado;
    var block = {
      id: U.uid('b'),
      type: type.id,
      label: type.label,
      numbered: type.numbered !== false,
      show: emptyShow(),
      heading: '',
      ref: { cita: '', version: '' },
      body: '',
      list: '',
      columns: 1,
      people: [],
      songs: []
    };
    Object.keys(type.fields || {}).forEach(function (key) {
      if (key in block.show) block.show[key] = !!type.fields[key];
    });
    if (block.show.people) block.people = [{ role: '', note: '' }];
    if (block.show.songs) block.songs = [{ numero: '', titulo: '', tono: '', note: '' }];
    if (typeof type.seed === 'function') type.seed(block);
    if (overrides) Object.assign(block, overrides);
    return block;
  };

  App.createPerson = function (role, note) { return { role: role || '', note: note || '' }; };

  App.createSong = function (data) {
    return Object.assign({ numero: '', titulo: '', tono: '', note: '' }, data || {});
  };

  /* ───────────── programa ───────────── */

  App.newProgram = function () {
    var now = new Date();
    var sunday = U.nextSunday(now);
    return {
      id: U.uid('p'),
      name: 'Programa Culto',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      meta: {
        title: 'Programa Culto',
        date: U.todayISO(sunday),
        dateFormat: 'long',
        dateText: '',
        subtitle: '',
        footer: ''
      },
      style: {
        theme: 'clasico',
        accent: '#1f6f6b',
        scale: 1
      },
      numbering: {
        format: 'pad',
        start: 1
      },
      blocks: []
    };
  };

  /* Normaliza un programa (importaciones, versiones antiguas) */
  App.normalizeProgram = function (raw) {
    var base = App.newProgram();
    if (!raw || typeof raw !== 'object') return base;

    var program = {
      id: raw.id || base.id,
      name: raw.name || raw.meta && raw.meta.title || base.name,
      createdAt: raw.createdAt || base.createdAt,
      updatedAt: raw.updatedAt || base.updatedAt,
      meta: Object.assign({}, base.meta, raw.meta || {}),
      style: Object.assign({}, base.style, raw.style || {}),
      numbering: Object.assign({}, base.numbering, raw.numbering || {}),
      blocks: []
    };

    if (App.THEMES.every(function (t) { return t.id !== program.style.theme; })) {
      program.style.theme = 'clasico';
    }
    if (!/^#[0-9a-f]{6}$/i.test(program.style.accent || '')) program.style.accent = '#1f6f6b';
    program.style.scale = U.clamp(Number(program.style.scale) || 1, 0.86, 1.18);
    program.numbering.start = U.clamp(Number(program.numbering.start) || 0, 0, 99);
    if (['pad', 'dot', 'paren', 'roman', 'none'].indexOf(program.numbering.format) < 0) {
      program.numbering.format = 'pad';
    }

    program.blocks = (Array.isArray(raw.blocks) ? raw.blocks : []).map(function (rawBlock) {
      var typeId = rawBlock && rawBlock.type && TYPE_MAP[rawBlock.type] ? rawBlock.type : 'personalizado';
      var type = TYPE_MAP[typeId];
      var block = App.createBlock(typeId);
      block.id = rawBlock.id || block.id;
      block.label = typeof rawBlock.label === 'string' && rawBlock.label.trim()
        ? rawBlock.label
        : type.label;
      block.numbered = rawBlock.numbered !== false;
      block.heading = typeof rawBlock.heading === 'string' ? rawBlock.heading : '';
      block.body = typeof rawBlock.body === 'string' ? rawBlock.body : '';
      block.list = typeof rawBlock.list === 'string' ? rawBlock.list : '';
      block.columns = Number(rawBlock.columns) === 2 ? 2 : 1;
      block.ref = {
        cita: rawBlock.ref && rawBlock.ref.cita ? String(rawBlock.ref.cita) : '',
        version: rawBlock.ref && rawBlock.ref.version ? String(rawBlock.ref.version) : ''
      };
      block.people = (Array.isArray(rawBlock.people) ? rawBlock.people : []).map(function (p) {
        return { role: String(p && p.role || ''), name: String(p && p.name || ''), note: String(p && p.note || '') };
      });
      block.songs = (Array.isArray(rawBlock.songs) ? rawBlock.songs : []).map(function (s) {
        return {
          numero: String(s && s.numero || ''),
          titulo: String(s && s.titulo || ''),
          tono: String(s && s.tono || ''),
          note: String(s && s.note || '')
        };
      });
      block.show = Object.assign(emptyShow(), type.fields || {}, rawBlock.show || {});
      return block;
    });

    return program;
  };

  /* ───────────── plantillas ───────────── */

  function mk(type, overrides) {
    return App.createBlock(type, overrides);
  }

  App.TEMPLATES = [
    {
      id: 'dominical',
      name: 'Culto dominical',
      desc: 'Lectura, alabanzas, oración, predicación, santa cena y cierre.',
      build: function () {
        return [
          mk('lectura', {
            ref: { cita: '2 Pedro 1:19-21', version: 'NBLA' },
            body: 'Y así tenemos la palabra profética más segura, a la cual ustedes hacen bien en prestar atención como a una lámpara que brilla en el lugar oscuro, hasta que el día despunte y el lucero de la mañana aparezca en sus corazones.'
          }),
          mk('cancion', { label: 'Canción', songs: [{ titulo: 'Himno de la Reforma', tono: '' }] }),
          mk('oracion', {
            people: [{ role: '' }],
            list: 'Por nuestra iglesia, nuestros pastores y diáconos\n' +
              'Por la situación económica y laboral de nuestros hermanos\n' +
              'Por las misiones y nuestros familiares que aún no conocen a Cristo\n' +
              'Por ABAR y las autoridades de nuestro país'
          }),
          mk('cancion', { label: 'Canción', songs: [{ titulo: 'Solo en Jesús' }] }),
          mk('predicacion', {
            people: [{ role: 'Predicador' }],
            ref: { cita: 'Santiago 3:3-8', version: 'NBLA' },
            body: ''
          }),
          mk('cancion', { label: 'Canción', songs: [{ titulo: 'Oh Gran Dios' }] }),
          mk('santacena', { people: [{ role: '' }], songs: [{ titulo: 'Recibimos', note: 'Santa Cena' }] }),
          mk('cancion', { label: 'Canción', songs: [{ titulo: 'Sublime Gracia' }] }),
          mk('bendicion', { label: 'Oración final', body: '', people: [{ role: '' }] }),
          mk('avisos', { list: '' })
        ];
      }
    },
    {
      id: 'santacena',
      name: 'Culto con Santa Cena',
      desc: 'Invocación con texto, exaltación, intercesión, predicación, mesa y gratitud.',
      build: function () {
        return [
          mk('oracion', { label: 'Oración de invocación', people: [{ role: '' }] }),
          mk('lectura', { label: 'Texto bíblico', ref: { cita: 'Isaías 9:1-7', version: 'NBLA' }, columns: 2 }),
          mk('alabanza', {
            label: 'Exaltación — Alabanzas',
            songs: [
              { titulo: 'Al mundo paz', tono: 'Sol' },
              { titulo: 'Canción de la Trinidad', tono: 'Si♭' }
            ]
          }),
          mk('intercesion', {
            people: [
              { role: '', note: 'Iglesia local, situaciones generales y ABAR' },
              { role: '', note: 'Iglesia universal, misiones y autoridades' }
            ]
          }),
          mk('cancion', { label: 'Himno previo', songs: [{ titulo: 'Venid, glorificad a Dios', tono: 'Si♭', note: 'antes de la prédica' }] }),
          mk('oracion', { label: 'Oración previa', people: [{ role: '' }] }),
          mk('predicacion', { people: [{ role: 'Predicador' }], ref: { cita: '', version: 'NBLA' } }),
          mk('cancion', { label: 'Himno posterior', songs: [{ titulo: '', tono: '', note: 'después de la prédica' }] }),
          mk('santacena', { people: [{ role: '' }], songs: [{ titulo: '', note: 'Santa Cena' }] }),
          mk('ofrenda', {
            label: 'Gratitud',
            heading: 'Se recibe ofrenda',
            ref: { cita: '2 Corintios 9:7', version: '' },
            body: '“Cada uno dé como propuso en su corazón: no con tristeza, ni por necesidad, porque Dios ama al dador alegre.” (RV60)\n\n' +
              '“Cada uno debe decidir en su corazón cuánto dar; y no den de mala gana ni bajo presión, porque Dios ama a la persona que da con alegría.” (NTV)',
            songs: [{ numero: '', titulo: 'Porque bueno es Dios', tono: 'Mi' }]
          }),
          mk('bendicion', {
            label: 'Oración y bendición apostólica',
            body: '“La gracia del Señor Jesucristo, el amor de Dios y la comunión del Espíritu Santo sean con todos vosotros” (2 Corintios 13:14).',
            people: [{ role: 'Oración final' }]
          }),
          mk('avisos', { list: '' })
        ];
      }
    },
    {
      id: 'oracion',
      name: 'Culto de oración',
      desc: 'Reunión de oración con alabanzas y reflexión breve.',
      build: function () {
        return [
          mk('oracion', { label: 'Oración de invocación', people: [{ role: '' }] }),
          mk('alabanza', { songs: [{ titulo: '', tono: '' }, { titulo: '', tono: '' }] }),
          mk('lectura', { ref: { cita: '', version: 'NBLA' }, columns: 1 }),
          mk('intercesion', {
            people: [
              { role: '', note: 'Iglesia local' },
              { role: '', note: 'Misiones y autoridades' }
            ]
          }),
          mk('cancion', { label: 'Canción', songs: [{ titulo: '' }] }),
          mk('predicacion', { label: 'Reflexión', people: [{ role: 'Dirige' }], ref: { cita: '', version: 'NBLA' } }),
          mk('bendicion', { label: 'Oración final', body: '', people: [{ role: '' }] })
        ];
      }
    },
    {
      id: 'navidad',
      name: 'Navidad / Adviento',
      desc: 'Servicio de Navidad con lecturas del nacimiento.',
      build: function () {
        return [
          mk('oracion', { label: 'Oración de invocación', people: [{ role: '' }] }),
          mk('lectura', { label: 'Lectura de Adviento', ref: { cita: 'Isaías 9:1-7', version: 'NBLA' }, columns: 2 }),
          mk('alabanza', {
            label: 'Alabanzas',
            songs: [
              { titulo: 'Al mundo paz', tono: 'Sol' },
              { titulo: 'Noche de paz', tono: 'Do' }
            ]
          }),
          mk('lectura', { label: 'Lectura del nacimiento', ref: { cita: 'Lucas 2:1-20', version: 'NBLA' }, columns: 2 }),
          mk('predicacion', { people: [{ role: 'Predicador' }], ref: { cita: '', version: 'NBLA' } }),
          mk('cancion', { label: 'Canción', songs: [{ titulo: '', tono: '' }] }),
          mk('bendicion', { label: 'Oración y bendición', body: '', people: [{ role: '' }] }),
          mk('avisos', { list: '' })
        ];
      }
    },
    {
      id: 'vacio',
      name: 'Empezar en blanco',
      desc: 'Sin bloques: arma el programa desde cero.',
      build: function () { return []; }
    }
  ];
})();
