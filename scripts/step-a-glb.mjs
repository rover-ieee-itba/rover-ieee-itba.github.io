// npm run modelo — convierte el STEP del rover en public/modelos/rover.glb para el visor 3D.
//
//   npm run modelo -- "ruta/al/archivo.step"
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

console.log(`→ leyendo ${entrada}…`);
const occt = await occtimportjs();
const r = occt.ReadStepFile(new Uint8Array(readFileSync(entrada)), {
  linearUnit: 'meter',
  linearDeflectionType: 'bounding_box_ratio',
  linearDeflection: 0.0015,
  angularDeflection: 0.5,
});
if (!r.success) { console.error('✗ no pude leer el STEP'); process.exit(1); }
console.log(`  ${r.meshes.length} piezas`);

const doc = new Document();
const buffer = doc.createBuffer();
const escena = doc.createScene('rover');
const materiales = new Map();
const material = (c) => {
  const rgb = c ? c.map((v) => Number(v.toFixed(3))) : [0.8, 0.8, 0.8];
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
