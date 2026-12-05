// Busca una imagen de src/assets/ por su nombre de archivo, como se escribe en los YAML.
import type { ImageMetadata } from 'astro';
import { existsSync } from 'node:fs';
import { join, posix } from 'node:path';

const imagenes = import.meta.glob<{ default: ImageMetadata }>(
  '/src/assets/**/*.{jpg,jpeg,png,webp,avif,gif,JPG,JPEG,PNG}',
  { eager: true },
);

/** foto('dron.jpg') → src/assets/fotos/dron.jpg. Acepta subcarpetas: 'videos/x.jpg', '../renders/y.png'. */
export function foto(nombre: string, carpeta = 'fotos'): ImageMetadata {
  const ruta = posix.normalize(`/src/assets/${carpeta}/${nombre}`);
  const m = imagenes[ruta];
  if (!m) throw new Error(`No encuentro la imagen ${ruta.slice(1)}`);
  return m.default;
}

/** ¿Existe el video ya comprimido en public/videos/? */
export const hayVideo = (nombre: string) => existsSync(join(process.cwd(), 'public', 'videos', nombre));

/** Ruta pública de un video (respeta la carpeta base del sitio). */
export function rutaVideo(nombre: string) {
  return `${import.meta.env.BASE_URL.replace(/\/$/, '')}/videos/${nombre}`;
}
