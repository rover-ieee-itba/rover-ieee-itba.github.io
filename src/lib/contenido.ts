// Ayudas para leer el contenido de src/content/ desde las páginas.
import { getCollection, getEntry, type CollectionEntry } from 'astro:content';

export async function sitio() {
  const e = await getEntry('sitio', 'sitio');
  if (!e) throw new Error('Falta src/content/sitio.yaml');
  return e.data;
}

export type Sitio = Awaited<ReturnType<typeof sitio>>;

export async function bloque(id: string) {
  const e = await getEntry('textos', id);
  if (!e) throw new Error(`Falta el texto src/content/textos/${id}.md`);
  return e;
}

export type Bloque = CollectionEntry<'textos'>;

/** Lista ordenada como en el YAML, sin lo que tiene publicar: false. */
export async function lista<C extends 'equipos' | 'galeria' | 'piezas' | 'ficha' | 'preguntas' | 'sponsors'>(c: C) {
  const todos = (await getCollection(c)) as CollectionEntry<C>[];
  return todos
    .filter((e) => !('publicar' in e.data) || (e.data as { publicar: boolean }).publicar !== false)
    .sort((a, b) => (a.data as { orden: number }).orden - (b.data as { orden: number }).orden);
}

export async function financiamiento() {
  const e = await getEntry('financiamiento', 'financiamiento');
  if (!e) throw new Error('Falta src/content/financiamiento.yaml');
  return e.data;
}

/**
 * Convierte "/ficha" en la ruta real según dónde esté publicado el sitio. A las páginas les agrega la
 * barra final ("/ficha/"): es la dirección que sirve GitHub Pages, y sin ella cada clic pasa por una
 * redirección.
 */
export function enlace(link: string) {
  if (!link.startsWith('/')) return link;
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const [, ruta, resto] = /^([^?#]*)(.*)$/.exec(link)!;
  const conBarra = ruta.endsWith('/') || /\.[a-z0-9]+$/i.test(ruta) ? ruta : `${ruta}/`;
  return base + conBarra + resto;
}

/** Reemplaza {integrantes}, {actualizado}, etc. por el valor de sitio.yaml. */
export function rellenar(texto: string, datos: Record<string, unknown>) {
  return texto.replace(/\{(\w+)\}/g, (m, k) => (typeof datos[k] === 'string' ? (datos[k] as string) : m));
}

/** ¿Es un dato pendiente, del tipo [MAIL DE CONTACTO]? */
export const esPendiente = (t?: string) => !!t && /\[[^\]]+\]/.test(t);

/** Etiqueta de un bloque de texto, con un valor por si falta. */
export const etiqueta = (b: Bloque, clave: string, porDefecto = '') => b.data.etiquetas?.[clave] ?? porDefecto;
