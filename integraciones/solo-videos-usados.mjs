// Después del build, borra de dist/videos los videos que ninguna página usa.
// Así un video marcado `publicar: false` (por ejemplo, porque aparecen caras sin permiso)
// no queda subido en una dirección que alguien podría adivinar.
import { readdir, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

async function archivosHtml(dir) {
  const salida = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const ruta = join(dir, e.name);
    if (e.isDirectory()) salida.push(...(await archivosHtml(ruta)));
    else if (e.name.endsWith('.html')) salida.push(ruta);
  }
  return salida;
}

export default function soloVideosUsados() {
  return {
    name: 'solo-videos-usados',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const raiz = fileURLToPath(dir);
        const carpeta = join(raiz, 'videos');
        let videos;
        try { videos = await readdir(carpeta); } catch { return; }
        const html = (await Promise.all((await archivosHtml(raiz)).map((f) => readFile(f, 'utf8')))).join('\n');
        for (const v of videos) {
          if (!html.includes(`videos/${v}`)) {
            await rm(join(carpeta, v));
            logger.info(`no se publica videos/${v} (ninguna página lo usa)`);
          }
        }
      },
    },
  };
}
