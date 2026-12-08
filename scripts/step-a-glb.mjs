// npm run modelo — convierte el CAD del rover (STEP u OBJ) en public/modelos/rover.glb para el visor 3D.
//
//   npm run modelo -- "ruta/al/archivo.obj"   (o .step)
//
// Lee el STEP con OpenCascade (occt-import-js, corre en Node, no instala nada afuera), arma un GLB
// con un material por color del CAD, en metros, suelda vértices, simplifica y cuantiza
// (sin compresión que necesite un decodificador aparte). Avisa si pasa de 5 MB.

import { readFileSync, writeFileSync, mkdirSync, statSync } from 'node:fs';
import path from 'node:path';
import occtimportjs from 'occt-import-js';
import { Document, NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { weld, simplify, dedup, prune, join, flatten, center, quantize } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';

const entrada = process.argv[2];
if (!entrada) { console.error('Uso: npm run modelo -- "archivo.step"'); process.exit(1); }
const raiz = path.resolve(import.meta.dirname, '..');
const salida = path.join(raiz, 'public', 'modelos', 'rover.glb');
const ERROR_SIMPLIFICAR = Number(process.env.SIMPLIFICAR ?? 0.0005);

// OBJ (por ejemplo, exportado de Fusion): se lee acá mismo, agrupado por material del .mtl.
// Fusion lo exporta en mm y con normales sin normalizar.
function leerObj(archivo) {
  const MM = 0.001;
  const colores = new Map();
  const mtl = /^mtllib\s+(.+)$/m.exec(readFileSync(archivo, 'utf8').slice(0, 4096))?.[1]?.trim();
  if (mtl) {
    let actual = null;
    for (const l of readFileSync(path.join(path.dirname(archivo), mtl), 'utf8').split(/\r?\n/)) {
      if (l.startsWith('newmtl ')) actual = l.slice(7).trim();
      else if (l.startsWith('Kd ') && actual) colores.set(actual, l.slice(3).trim().split(/\s+/).map(Number));
    }
  }
  const v = [], vn = [], porMaterial = new Map();
  let grupo = null;
  const usar = (nombre) => {
    if (!porMaterial.has(nombre)) porMaterial.set(nombre, { name: nombre, color: colores.get(nombre), pos: [], nor: [] });
    grupo = porMaterial.get(nombre);
  };
  usar('(sin material)');
  for (const l of readFileSync(archivo, 'utf8').split(/\r?\n/)) {
    if (l.startsWith('v ')) { const [, x, y, z] = l.split(/\s+/); v.push(+x * MM, +y * MM, +z * MM); }
    else if (l.startsWith('vn ')) {
      const [, x, y, z] = l.split(/\s+/); const n = Math.hypot(+x, +y, +z) || 1; vn.push(+x / n, +y / n, +z / n);
    }
    else if (l.startsWith('usemtl ')) usar(l.slice(7).trim());
    else if (l.startsWith('f ')) {
      const pts = l.slice(2).trim().split(/\s+/).map((t) => t.split('/').map((s) => (s ? Number(s) : 0)));
      for (let i = 1; i + 1 < pts.length; i++) {
        for (const [pi, , ni] of [pts[0], pts[i], pts[i + 1]]) {
          const a = (pi < 0 ? v.length / 3 + pi : pi - 1) * 3;
          grupo.pos.push(v[a], v[a + 1], v[a + 2]);
          if (ni) { const b = (ni < 0 ? vn.length / 3 + ni : ni - 1) * 3; grupo.nor.push(vn[b], vn[b + 1], vn[b + 2]); }
        }
      }
    }
  }
  const meshes = [...porMaterial.values()].filter((g) => g.pos.length).map((g) => ({
    name: g.name,
    color: g.color,
    attributes: {
      position: { array: g.pos },
      // Sin normales: el visor usa sombreado plano y la malla se puede soldar y simplificar de verdad.
      ...(process.env.NORMALES && g.nor.length === g.pos.length ? { normal: { array: g.nor } } : {}),
    },
    index: { array: Array.from({ length: g.pos.length / 3 }, (_, i) => i) },
  }));
  return { success: true, meshes };
}

console.log(`→ leyendo ${entrada}…`);
let r;
if (/\.obj$/i.test(entrada)) {
  r = leerObj(entrada);
} else {
  const occt = await occtimportjs();
  r = occt.ReadStepFile(new Uint8Array(readFileSync(entrada)), {
    linearUnit: 'meter',
    linearDeflectionType: 'bounding_box_ratio',
    linearDeflection: 0.0015,
    angularDeflection: 0.5,
  });
}
if (!r.success) { console.error('✗ no pude leer el archivo'); process.exit(1); }
const conTriangulos = r.meshes.filter((m) => m.index?.array?.length).length;
console.log(`  ${r.meshes.length} piezas (${conTriangulos} con triángulos)`);
if (!conTriangulos) {
  console.error('✗ El archivo no trae triángulos. Exportá el modelo como OBJ desde el CAD y probá con ese.');
  process.exit(1);
}

const doc = new Document();
const buffer = doc.createBuffer();
const escena = doc.createScene('rover');
const materiales = new Map();
const material = (c) => {
  // Los colores del CAD vienen en sRGB y glTF los pide lineales: sin pasarlos, todo se ve lavado.
  const lineal = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const rgb = (c ?? [0.8, 0.8, 0.8]).map((v) => Number(lineal(v).toFixed(4)));
  const k = rgb.join(',');
  if (!materiales.has(k)) {
    materiales.set(k, doc.createMaterial(`color-${materiales.size}`).setBaseColorFactor([...rgb, 1]).setRoughnessFactor(0.6).setMetallicFactor(0.1));
  }
  return materiales.get(k);
};

for (const m of r.meshes) {
  // Piezas vacías (sin triángulos) rompen el paso de unir mallas: se saltean.
  if (!m.index?.array?.length || !m.attributes?.position?.array?.length) continue;
  const pos = doc.createAccessor().setType('VEC3').setArray(new Float32Array(m.attributes.position.array)).setBuffer(buffer);
  const prim = doc.createPrimitive().setAttribute('POSITION', pos)
    .setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(m.index.array)).setBuffer(buffer));
  if (m.attributes.normal) {
    prim.setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(new Float32Array(m.attributes.normal.array)).setBuffer(buffer));
  }
  // Las caras pueden traer su propio color (brep_faces); si no, el color de la pieza.
  prim.setMaterial(material(m.color));
  escena.addChild(doc.createNode(m.name || 'pieza').setMesh(doc.createMesh(m.name || 'pieza').addPrimitive(prim)));
}

await MeshoptSimplifier.ready;
await doc.transform(
  center({ pivot: 'below' }),
  dedup(),
  flatten(),
  join(),
  weld(),
  simplify({ simplifier: MeshoptSimplifier, error: ERROR_SIMPLIFICAR }),
  prune(),
  quantize(),
);

mkdirSync(path.dirname(salida), { recursive: true });
const io = new NodeIO().registerExtensions([KHRMeshQuantization]);
writeFileSync(salida, await io.writeBinary(doc));
const mb = statSync(salida).size / 1e6;
console.log(`✓ public/modelos/rover.glb: ${mb.toFixed(2)} MB, ${materiales.size} colores`);
if (mb > 5) console.warn('  ⚠ Pesa más de 5 MB: probá SIMPLIFICAR=0.002 npm run modelo -- …');
