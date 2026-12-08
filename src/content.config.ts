// Esquemas del contenido. Si un archivo de src/content/ tiene un error (un campo mal escrito,
// una foto que no existe, un estado inválido), el build se frena y dice dónde está el problema.
// Para editar contenido NO hace falta tocar este archivo.

import { defineCollection, reference } from 'astro:content';
import { glob, type Loader } from 'astro/loaders';
import { z } from 'astro/zod';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import YAML from 'yaml';

const raiz = process.cwd();

// ---------- ayudas ----------

/** Texto obligatorio, con un mensaje claro si falta. */
const texto = (campo: string) =>
  z.string({ error: `falta "${campo}" (o no es texto)` }).min(1, { error: `"${campo}" está vacío` });

/** Nombre de un archivo dentro de src/assets/<carpeta>/ que tiene que existir. */
const archivo = (carpeta: string) =>
  z
    .string({ error: 'falta el nombre del archivo' })
    .refine((n) => existsSync(join(raiz, 'src', 'assets', carpeta, n)), {
      error: (iss) => `no encuentro el archivo src/assets/${carpeta}/${String(iss.input)}`,
    });

/** Video ya comprimido dentro de public/videos/. */
const video = z
  .string({ error: 'falta el nombre del video' })
  .refine((n) => existsSync(join(raiz, 'public', 'videos', n)), {
    error: (iss) =>
      `no encuentro public/videos/${String(iss.input)}. ¿Corriste "npm run videos"?`,
  });

/**
 * Carga un archivo YAML de src/content/. Si el archivo tiene un error de formato, frena el build
 * con el número de línea (el cargador estándar de Astro solo avisa y sigue con la lista vacía).
 * modo "lista": cada elemento empieza con "- "; si no tiene id se le pone uno (se respeta el orden).
 * modo "unico": el archivo es un solo bloque de datos.
 */
// Id para los mensajes de error: número de elemento + su título, p. ej. "3-el-equipo-con-el-modelo".
function idLegible(x: Record<string, unknown> | null, i: number) {
  const titulo = String(x?.titulo ?? x?.nombre ?? x?.pregunta ?? x?.parametro ?? '');
  const slug = titulo
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
  return slug ? `${i + 1}-${slug}` : String(i + 1);
}

function yaml(nombreArchivo: string, modo: 'lista' | 'unico'): Loader {
  const ruta = join(raiz, 'src', 'content', nombreArchivo);
  return {
    name: `yaml:${nombreArchivo}`,
    load: async ({ store, parseData, watcher, logger }) => {
      const sincronizar = async () => {
        const t = await readFile(ruta, 'utf8');
        let datos: unknown;
        try {
          datos = YAML.parse(t, { prettyErrors: true });
        } catch (e) {
          throw new Error(`src/content/${nombreArchivo}: error de formato (revisá sangrías, comillas y dos puntos)
${(e as Error).message}`);
        }
        let elementos: Record<string, unknown>[];
        if (modo === 'unico') {
          if (!datos || typeof datos !== 'object' || Array.isArray(datos)) {
            throw new Error(`src/content/${nombreArchivo}: tiene que ser un bloque de datos "campo: valor", no una lista`);
          }
          elementos = [{ ...(datos as object), id: nombreArchivo.replace(/\.ya?ml$/, '') }];
        } else {
          if (!Array.isArray(datos)) {
            throw new Error(`src/content/${nombreArchivo}: tiene que ser una lista (cada elemento empieza con "- ")`);
          }
          elementos = datos.map((x: Record<string, unknown>, i: number) => ({
            ...x,
            id: x?.id ? String(x.id) : idLegible(x, i),
            orden: i,
          }));
        }
        store.clear();
        const vistos = new Set<string>();
        for (const el of elementos) {
          const id = String(el.id);
          if (vistos.has(id)) throw new Error(`src/content/${nombreArchivo}: el id "${id}" está repetido`);
          vistos.add(id);
          const data = await parseData({ id, data: el, filePath: ruta });
          store.set({ id, data, filePath: `src/content/${nombreArchivo}` });
        }
      };
      await sincronizar();
      watcher?.add(ruta);
      watcher?.on('change', (p) => {
        if (resolve(p) === resolve(ruta)) sincronizar().catch((e) => logger.error(e.message));
      });
    },
  };
}

const conAlt = <T extends { foto?: string; alt?: string }>(x: T, ctx: z.RefinementCtx) => {
  if (x.foto && !x.alt) {
    ctx.addIssue({ code: 'custom', path: ['alt'], message: 'si hay foto, falta "alt" (qué muestra la foto, para lectores de pantalla)' });
  }
};

const boton = z.object({ texto: texto('texto'), link: texto('link') }).strict();

// ---------- colecciones ----------

const sitio = defineCollection({
  loader: yaml('sitio.yaml', 'unico'),
  schema: z
    .object({
      id: z.string(),
      nombre: texto('nombre'),
      organizacion: texto('organizacion'),
      lema: texto('lema'),
      descripcion: texto('descripcion'),
      compartir: archivo('fotos').optional(),
      mail: texto('mail'),
      calendario: texto('calendario'),
      redes: z.array(z.object({ nombre: texto('nombre'), link: texto('link') }).strict()),
      erc: z
        .object({
          fecha: z.coerce.date({ error: 'erc.fecha tiene que ser una fecha AAAA-MM-DD' }),
          hora: z.string().regex(/^\d{2}:\d{2}$/, { error: 'erc.hora tiene que ser HH:MM' }),
          zonaHoraria: z.string().regex(/^[+-]\d{2}:\d{2}$/, { error: 'erc.zonaHoraria tiene que ser como +02:00' }),
          aviso: z.string().optional(),
        })
        .strict(),
      numeros: z.array(z.object({ valor: texto('valor'), texto: texto('texto') }).strict()),
      integrantes: texto('integrantes'),
      actualizado: texto('actualizado'),
      portada: z.object({ foto: archivo('fotos'), alt: texto('alt'), credito: z.string().optional() }).strict(),
      fotoGrupal: z
        .object({
          foto: archivo('fotos'),
          alt: texto('alt'),
          publicar: z.boolean({ error: 'fotoGrupal.publicar tiene que ser true o false' }),
          reemplazo: archivo('fotos'),
          altReemplazo: texto('altReemplazo'),
        })
        .strict(),
      menu: z.array(boton),
      botonSponsor: boton,
      analitica: z
        .object({ activa: z.boolean(), proveedor: z.enum(['plausible']), dominio: z.string().optional() })
        .strict(),
    })
    .strict(),
});

const tarjeta = z
  .object({
    titulo: texto('titulo'),
    texto: texto('texto'),
    foto: archivo('fotos'),
    alt: texto('alt'),
    video: video.optional(),
  })
  .strict();

const textos = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/textos' }),
  schema: z
    .object({
      rotulo: z.string().optional(),
      titulo: z.string().optional(),
      acento: z.string().optional(),
      destacado: z.string().optional(),
      video: z
        .object({ video, foto: archivo('fotos'), alt: texto('alt'), leyenda: z.string().optional() })
        .strict()
        .optional(),
      botones: z.array(boton).optional(),
      enlaces: z.array(boton).optional(),
      lista: z.array(z.string()).optional(),
      pasos: z.array(z.object({ numero: texto('numero'), titulo: texto('titulo'), texto: texto('texto') }).strict()).optional(),
      tarjetas: z.array(tarjeta).optional(),
      fotos: z
        .array(
          z
            .object({ foto: archivo('fotos'), alt: texto('alt'), ajuste: z.enum(['cubrir', 'contener']).default('cubrir') })
            .strict(),
        )
        .optional(),
      nota: z.string().optional(),
      intro: z.string().optional(),
      aparte: z.string().optional(),
      etiquetas: z.record(z.string(), z.string()).optional(),
    })
    .strict(),
});

const equipos = defineCollection({
  loader: yaml('equipos.yaml', 'lista'),
  schema: z
    .object({
      id: z.string().regex(/^[a-z0-9-]+$/, { error: 'el id va en minúsculas, sin espacios ni tildes' }),
      orden: z.number(),
      nombre: texto('nombre'),
      corto: texto('corto'),
      texto: texto('texto'),
      ahora: texto('ahora'),
      foto: archivo('fotos').optional(),
      alt: z.string().optional(),
      falta: z.string().optional(),
      publicar: z.boolean({ error: 'falta "publicar: true" o "publicar: false"' }),
    })
    .strict()
    .superRefine(conAlt),
});

const galeria = defineCollection({
  loader: yaml('galeria.yaml', 'lista'),
  schema: z
    .object({
      id: z.string(),
      orden: z.number(),
      tipo: z.enum(['foto', 'video', 'youtube'], { error: 'tipo tiene que ser foto, video o youtube' }).default('foto'),
      titulo: texto('titulo'),
      area: reference('equipos'),
      fecha: z.string().optional(), // sin fecha conocida, se omite (no se inventa)
      texto: texto('texto'),
      foto: archivo('fotos').optional(),
      alt: z.string().optional(),
      falta: z.string().optional(),
      video: video.optional(),
      youtube: z.string().optional(),
      duracion: z.string().optional(),
      destacado: z.boolean().default(false),
      publicar: z.boolean({ error: 'falta "publicar: true" o "publicar: false"' }),
    })
    .strict()
    .superRefine(conAlt)
    .superRefine((x, ctx) => {
      if (x.tipo === 'video' && !x.video) ctx.addIssue({ code: 'custom', path: ['video'], message: 'tipo video: falta "video: archivo.mp4"' });
      if (x.tipo === 'youtube' && !x.youtube) ctx.addIssue({ code: 'custom', path: ['youtube'], message: 'tipo youtube: falta "youtube: <código del video>"' });
      if (x.tipo === 'foto' && !x.foto && !x.falta) ctx.addIssue({ code: 'custom', path: ['foto'], message: 'falta "foto: archivo.jpg"' });
    }),
});

const piezas = defineCollection({
  loader: yaml('piezas.yaml', 'lista'),
  schema: z
    .object({
      id: z.string(),
      orden: z.number(),
      nombre: texto('nombre'),
      cantidad: texto('cantidad'),
      costo: texto('costo'),
      estado: z.enum(['disponible', 'en-conversacion', 'financiada'], {
        error: 'estado tiene que ser: disponible, en-conversacion o financiada',
      }),
      visor: z
        .object({
          numero: z.number().int().positive(),
          nombre: texto('visor.nombre'),
          texto: texto('visor.texto'),
          x: z.number().min(0).max(100, { error: 'x es un porcentaje entre 0 y 100' }),
          y: z.number().min(0).max(100, { error: 'y es un porcentaje entre 0 y 100' }),
          posicion3d: z.string().optional(),
          normal3d: z.string().optional(),
        })
        .strict()
        .optional(),
    })
    .strict(),
});

const financiamiento = defineCollection({
  loader: yaml('financiamiento.yaml', 'unico'),
  schema: z
    .object({
      id: z.string(),
      moneda: texto('moneda'),
      meta: z.union([z.number().positive(), z.string()]),
      aproximada: z.boolean().optional(),
      financiado: z.number({ error: 'financiado tiene que ser un número, sin puntos ni signos' }).min(0),
    })
    .strict(),
});

const ficha = defineCollection({
  loader: yaml('ficha.yaml', 'lista'),
  schema: z
    .object({ id: z.string(), orden: z.number(), parametro: texto('parametro'), roverFinal: texto('roverFinal'), modelo: texto('modelo') })
    .strict(),
});

const preguntas = defineCollection({
  loader: yaml('preguntas.yaml', 'lista'),
  schema: z
    .object({ id: z.string(), orden: z.number(), pregunta: texto('pregunta'), respuesta: texto('respuesta'), abierta: z.boolean().default(false) })
    .strict(),
});

const sponsors = defineCollection({
  loader: yaml('sponsors.yaml', 'lista'),
  schema: z
    .object({
      id: z.string(),
      orden: z.number(),
      nombre: texto('nombre'),
      logo: archivo('sponsors').optional(),
      link: z.string().optional(),
      aporte: texto('aporte'),
      destacado: z.boolean().default(false),
      publicar: z.boolean({ error: 'falta "publicar: true" o "publicar: false"' }),
    })
    .strict(),
});

export const collections = { sitio, textos, equipos, galeria, piezas, financiamiento, ficha, preguntas, sponsors };
