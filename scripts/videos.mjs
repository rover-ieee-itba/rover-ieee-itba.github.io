// npm run videos — comprime los videos listados en videos.yaml.
//
// Toma cada original de videos-originales/ (carpeta que NO se sube a GitHub) y genera:
//   public/videos/<id>.mp4               H.264, 720p, sin audio salvo que se indique
//   src/assets/fotos/videos/<id>.jpg     imagen de portada (Astro la optimiza)
//
// Opciones:  npm run videos -- --forzar        rehace todos aunque ya existan
//            npm run videos -- modelo-andando  procesa solo ese id
//
// ffmpeg: usa la variable FFMPEG_PATH si existe; si no, el que trae el paquete ffmpeg-static;
// si no, el "ffmpeg" del sistema.

import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import YAML from 'yaml';

const raiz = path.resolve(import.meta.dirname, '..');
const carpetaOriginales = path.join(raiz, 'videos-originales');
const carpetaVideos = path.join(raiz, 'public', 'videos');
const carpetaPortadas = path.join(raiz, 'src', 'assets', 'fotos', 'videos');
const LIMITE_MB = 25;

function buscarFfmpeg() {
  if (process.env.FFMPEG_PATH) return process.env.FFMPEG_PATH;
  try {
    const require = createRequire(import.meta.url);
    const p = require('ffmpeg-static');
    if (p && existsSync(p)) return p;
  } catch {}
  return 'ffmpeg';
}
const ffmpeg = buscarFfmpeg();

const args = process.argv.slice(2);
const forzar = args.includes('--forzar');
const soloIds = args.filter((a) => !a.startsWith('--'));

const lista = YAML.parse(readFileSync(path.join(raiz, 'videos.yaml'), 'utf8')) ?? [];
mkdirSync(carpetaVideos, { recursive: true });
mkdirSync(carpetaPortadas, { recursive: true });

function correr(argumentos) {
  const r = spawnSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', ...argumentos], {
    stdio: ['ignore', 'inherit', 'inherit'],
  });
  if (r.error) {
    console.error(`\nNo encuentro ffmpeg (${ffmpeg}). Instalalo o definí FFMPEG_PATH.`);
    process.exit(1);
  }
  return r.status === 0;
}

function duracion(archivo) {
  const r = spawnSync(ffmpeg, ['-hide_banner', '-i', archivo], { encoding: 'utf8' });
  const m = /Duration: (\d+):(\d+):(\d+\.\d+)/.exec(r.stderr ?? '');
  return m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : 0;
}

const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

let errores = 0;
for (const v of lista) {
  if (soloIds.length && !soloIds.includes(v.id)) continue;
  const original = path.join(carpetaOriginales, v.original);
  const salida = path.join(carpetaVideos, `${v.id}.mp4`);
  const portada = path.join(carpetaPortadas, `${v.id}.jpg`);

  if (!existsSync(original)) {
    console.warn(`✗ ${v.id}: no encuentro videos-originales/${v.original}`);
    errores++;
    continue;
  }
  if (!forzar && existsSync(salida) && existsSync(portada) && statSync(salida).mtimeMs > statSync(original).mtimeMs) {
    console.log(`· ${v.id}: ya está hecho (usá --forzar para rehacerlo)`);
    continue;
  }

  // Filtros de imagen: recorte opcional a una proporción y escala al lado corto pedido.
  const filtros = [];
  if (v.recorte) {
    const [a, b] = String(v.recorte).split(':').map(Number);
    const y = v.recorteY ?? 0.5; // 0 = arriba, 0.5 = centro, 1 = abajo
    filtros.push(`crop='min(iw,ih*${a}/${b})':'min(ih,iw*${b}/${a})':(iw-ow)/2:(ih-oh)*${y}`);
  }
  const lado = v.lado ?? 720; // lado corto del video final, en píxeles
  filtros.push(`scale='if(gt(iw,ih),-2,min(${lado},iw))':'if(gt(iw,ih),min(${lado},ih),-2)'`);
  filtros.push('fps=30', 'format=yuv420p');

  const entrada = [];
  if (v.desde) entrada.push('-ss', String(v.desde));
  if (v.hasta) entrada.push('-to', String(v.hasta));

  console.log(`→ ${v.id}: comprimiendo ${v.original}…`);
  const ok = correr([
    ...entrada, '-i', original,
    '-vf', filtros.join(','),
    '-c:v', 'libx264', '-preset', 'slow', '-crf', String(v.calidad ?? 26), '-profile:v', 'high',
    ...(v.audio ? ['-c:a', 'aac', '-b:a', '96k'] : ['-an']),
    '-movflags', '+faststart',
    salida,
  ]);
  if (!ok) { console.error(`✗ ${v.id}: ffmpeg falló`); errores++; continue; }

  const dur = duracion(salida);
  const t = Math.min(v.portada ?? dur / 3, Math.max(0, dur - 0.5));
  correr(['-ss', String(t), '-i', salida, '-frames:v', '1', '-q:v', '3', portada]);

  const mb = statSync(salida).size / 1e6;
  console.log(`✓ ${v.id}: ${mb.toFixed(1)} MB, ${mmss(dur)} → public/videos/${v.id}.mp4 + portada fotos/videos/${v.id}.jpg`);
  if (mb > LIMITE_MB) {
    console.warn(`  ⚠ Pesa más de ${LIMITE_MB} MB. Conviene subirlo a YouTube sin listar y usar "tipo: youtube" en galeria.yaml.`);
  }
}
process.exit(errores ? 1 : 0);
