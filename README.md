# Programas de Culto

Editor web para armar el programa del culto: **bloques que se arrastran y se renumeran solos**, textos bíblicos a una o dos columnas, himnos con número y tono, estilos de impresión y exportación a PDF.

Funciona sin conexión, sin base de datos y sin instalar nada: es HTML, CSS y JavaScript puro.

**App publicada:** https://pnxo7.github.io/programas_gen/

![Editor de programas de culto con la hoja A4 en vivo](docs/captura.png)

## Cómo abrirla

```bash
npm start          # servidor local en http://localhost:8000
npm test           # pruebas de humo (jsdom)
```

También puedes subir la carpeta a cualquier hosting estático (Netlify, Vercel, GitHub Pages) o abrir `index.html` directamente; todos los archivos son locales.

## Lo que hace

### Bloques que se ordenan y numeran solos
- Agrega bloques desde la paleta (**＋ Agregar bloque** o la tecla <kbd>B</kbd>).
- Arrastra el asa **⠿** (o el número del bloque) para moverlo arriba o abajo; también puedes usar las flechas **↑ ↓**.
- La numeración se recalcula al instante: si mueves *Santa Cena* antes de la *Predicación*, pasa de `07.` a `06.` y todo lo demás se reacomoda.
- Formatos de numeración: `01.`, `1.`, `1)`, `I.` o sin números. Puedes empezar en el número que quieras.
- Cada bloque se puede marcar como **sin número** (útil para secciones o títulos).

### Tipos de bloque incluidos
| Tipo | Campos |
|---|---|
| Lectura Bíblica | cita, versión, pasaje |
| Texto Bíblico | cita, versión, pasaje **a 1 o 2 columnas** |
| Cita bíblica | solo la referencia |
| Predicación | predicador, texto, tema |
| Canción / Himno | número, título, tono, contexto |
| Alabanzas | varias canciones |
| Oración / Oración e intercesión | quién dirige (uno o varios), motivos |
| Santa Cena | encargado, canto |
| Gratitud / Ofrenda | línea de contexto, cita, texto, canto |
| Oración y bendición apostólica | texto, oración final |
| Avisos | lista de anuncios |
| Sección | encabezado sin número |
| Personalizado | todos los campos |

Cada bloque muestra un botón **Campos** para encender o apagar personas, canciones, cita, texto, lista o columnas sin cambiar de tipo.

### Columnas por bloque
El bloque de texto bíblico tiene el interruptor **1 columna / 2 columnas**. Solo afecta a ese bloque, no al resto del programa; la columna se imprime con una línea divisoria fina.

### Cómo se imprimen las personas y los himnos
- Persona **sin cargo**: se imprime en la misma línea → `5. Santa Cena: Scott Staley.`
- Persona **con cargo**: va como línea aparte → `Predicador: Pablo Peralta.`
- Varias personas: se numeran con letras → `a.`, `b.`, `c.` (ideal para oración e intercesión).
- Himno **con número**: viñeta `●` y tono subrayado → `● N°73 RECORDAMOS HOY (Santa Cena) FA`
- Himno **sin número**: misma línea del título → `02. Canción: Himno de la Reforma`

El tono se elige de una lista (Do, Re, Mi♭, Fa♯, Si♭…) y se imprime en mayúsculas con el símbolo correcto.

### Ejemplo de salida
![Hoja A4 generada](docs/hoja.png)

Puedes ver el PDF tal como sale de **Imprimir / PDF**: [ejemplo-programa.pdf](docs/ejemplo-programa.pdf).

### Estilos
Cuatro estilos de hoja: **Clásico** (serif, centrado), **Moderno** (números en color), **Minimal** (sobrio) y **Compacto** (para que quepa en una hoja). Además puedes elegir el color de acento y el tamaño del texto.

### Plantillas
- **Culto dominical** — lectura, alabanzas, oración, predicación, santa cena y cierre.
- **Culto con Santa Cena** — invocación con texto, exaltación, intercesión, himno previo, predicación, himno posterior, mesa, gratitud, bendición y avisos.
- **Culto de oración**, **Navidad / Adviento** y **empezar en blanco**.

### Guardado, biblioteca y exportación
- Todo se guarda automáticamente en el navegador (`localStorage`).
- **Mis programas** guarda varios cultos con su fecha; puedes abrirlos, duplicarlos o eliminarlos.
- **Imprimir / PDF** abre el diálogo del navegador: elige *Guardar como PDF* y tamaño A4.
- **Copiar texto** genera una versión en texto plano lista para WhatsApp o correo.
- **Exportar / Importar (.json)** sirve de respaldo o para pasar el programa a otro equipo.
- Los títulos de himnos que ya usaste aparecen como sugerencias y completan número y tono al elegirlos.

## Atajos

| Atajo | Acción |
|---|---|
| <kbd>B</kbd> | Agregar bloque |
| <kbd>Ctrl</kbd> + <kbd>Z</kbd> | Deshacer |
| <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>Z</kbd> | Rehacer |
| <kbd>Ctrl</kbd> + <kbd>P</kbd> | Imprimir / PDF |
| <kbd>Ctrl</kbd> + <kbd>S</kbd> | Guardar ahora |
| <kbd>Esc</kbd> | Cerrar diálogos |
| <kbd>Alt</kbd> + <kbd>↑</kbd>/<kbd>↓</kbd> | Mover el bloque enfocado |

## Estructura del proyecto

```
index.html            interfaz (barra, editor, hoja, diálogos)
css/app.css           interfaz de la aplicación
css/sheet.css         hoja del programa, temas y reglas de impresión (@page A4)
js/util.js            utilidades (fechas en español, números romanos, tonos, portapapeles)
js/data.js            tipos de bloque, plantillas, estilos y normalización de datos
js/state.js           programa activo, guardado, historial de deshacer y mutaciones
js/preview.js         render de la hoja + exportación a texto plano
js/editor.js          tarjetas de bloque, campos y panel de estilo
js/dnd.js             arrastrar y soltar con indicador de inserción
js/app.js             barra de herramientas, diálogos, zoom y atajos
server.js             servidor estático para desarrollo
test/smoke.js         pruebas de humo con jsdom
docs/                 capturas y PDF de ejemplo
```

La app no necesita compilación ni dependencias en tiempo de ejecución. `jsdom` solo se usa para las pruebas (`npm test`).

### Modelo de datos (resumen)

```js
{
  meta: { title, date, dateFormat, dateText, subtitle, footer },
  style: { theme, accent, scale },
  numbering: { format: 'pad' | 'dot' | 'paren' | 'roman' | 'none', start: 1 },
  blocks: [{
    id, type, label, numbered,
    show: { heading, people, songs, ref, body, columns, list },
    heading, ref: { cita, version }, body, list, columns: 1 | 2,
    people: [{ role, name, note }],
    songs: [{ numero, titulo, tono, note }]
  }]
}
```

La hoja se genera en tiempo real desde ese objeto, y es lo que se exporta a `.json`.
