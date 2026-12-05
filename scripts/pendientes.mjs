// npm run pendientes — lista todo lo que quedó [ENTRE CORCHETES] en el contenido,
// para saber qué falta completar o confirmar antes de publicar.
//
// También avisa qué elementos están ocultos con "publicar: false".

import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const raiz = path.resolve(import.meta.dirname, '..');
const carpetas = ['src/content'];
// Corchetes que empiezan con mayúscula: [MAIL DE CONTACTO], [REVISAR: ...], [Qué aporta...]
const patron = /\[(?=[A-ZÁÉÍÓÚÑ¿?])[^\]\n]{1,200}\]/g;

function archivos(dir) {
  return readdirSync(dir).flatMap((n) => {
    const p = path.join(dir, n);
    return statSync(p).isDirectory() ? archivos(p) : /\.(ya?ml|md)$/.test(n) ? [p] : [];
  });
}

let total = 0;
const ocultos = [];
for (const c of carpetas) {
  for (const f of archivos(path.join(raiz, c))) {
    const rel = path.relative(raiz, f).replaceAll('\\', '/');
    const lineas = readFileSync(f, 'utf8').split(/\r?\n/);
    const hallados = [];
    lineas.forEach((l, i) => {
      const sinComentario = l.replace(/(^|\s)#.*$/, '');
      for (const m of sinComentario.matchAll(patron)) hallados.push(`  ${String(i + 1).padStart(4)}  ${m[0]}`);
      if (/^\s*publicar:\s*false/.test(l)) ocultos.push(`  ${rel}:${i + 1}`);
    });
    if (hallados.length) {
      console.log(`\n${rel}`);
      console.log(hallados.join('\n'));
      total += hallados.length;
    }
  }
}

console.log(`\n${total} pendiente${total === 1 ? '' : 's'} entre corchetes.`);
if (ocultos.length) {
  console.log(`\n${ocultos.length} elemento${ocultos.length === 1 ? '' : 's'} oculto${ocultos.length === 1 ? '' : 's'} con "publicar: false" (no aparecen en el sitio):`);
  console.log(ocultos.join('\n'));
}
