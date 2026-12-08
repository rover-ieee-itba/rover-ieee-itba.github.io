# Sitio de sponsors — Rover IEEE ITBA

Sitio estático para conseguir sponsors rumbo al European Rover Challenge 2027. Tiene cuatro páginas:
**Inicio**, **Ficha técnica y equipos**, **Explorá el rover** y **Avances**.

Todo el texto, las fotos, los videos, los sponsors y las piezas viven en archivos de contenido
(`src/content/`). **Para cambiar el sitio casi nunca hace falta tocar código.**

---

## Cómo editar sin saber programar

### Lo básico

- Todo lo editable está en la carpeta **`src/content/`**. Cada archivo empieza con un comentario que
  explica sus campos y trae un ejemplo para copiar.
- Los archivos `.yaml` son listas de datos. Respetá **las sangrías (dos espacios)**, los **dos puntos**
  y el **guion** que abre cada elemento. Si un texto tiene dos puntos o empieza con `[`, ponelo entre
  comillas: `texto: "Meta: menos de USD 100"`.
- Los archivos de `src/content/textos/` son los textos de cada sección: arriba van los datos cortos
  (título, botones) entre las líneas `---` y abajo el párrafo en texto normal.
- Si te equivocás, el sitio **no se publica** y el error dice qué archivo, qué elemento y qué corregir.
  Por ejemplo: `piezas → 1-motores-de-traccion-24-v … estado tiene que ser: disponible, en-conversacion o financiada`.

### Editar desde la web de GitHub (sin instalar nada)

1. Entrá al repositorio en GitHub y navegá hasta el archivo (por ejemplo `src/content/sitio.yaml`).
2. Tocá el lápiz (**Edit this file**), hacé el cambio y abajo tocá **Commit changes**.
3. En 2 o 3 minutos el sitio se actualiza solo. Si algo quedó mal escrito, en la pestaña **Actions**
   aparece una cruz roja: abrila y leé el mensaje.

Para subir una foto: en la carpeta `src/assets/fotos/` tocá **Add file → Upload files**.

### Recetas

| Quiero… | Archivo | Qué hago |
|---|---|---|
| Cambiar un texto de una sección | `src/content/textos/<página>-<sección>.md` | Edito el título o el párrafo |
| Cambiar la fecha de la ERC | `src/content/sitio.yaml` → `erc` | `fecha: 2027-09-03` y `hora: "09:00"` |
| Poner el mail, el calendario o las redes | `src/content/sitio.yaml` | Reemplazo `[MAIL DE CONTACTO]`, etc. |
| Actualizar cuánto llevamos financiado | `src/content/financiamiento.yaml` | `financiado: 1500` y `meta: 12000` (números, sin puntos) |
| Cambiar el estado de una pieza | `src/content/piezas.yaml` | Cambio **una palabra**: `disponible`, `en-conversacion` o `financiada` |
| Cambiar el costo de una pieza | `src/content/piezas.yaml` | `costo: "USD 350"` |
| Agregar un sponsor | logo en `src/assets/sponsors/` + `src/content/sponsors.yaml` | Copio el ejemplo del archivo; `publicar: true` cuando la empresa autorice |
| Agregar una foto a Avances | foto en `src/assets/fotos/` + `src/content/galeria.yaml` | Copio el ejemplo de arriba del archivo |
| Agregar un video a Avances | ver "Agregar material nuevo" | |
| Cambiar la fecha de "Actualizado" | `src/content/sitio.yaml` → `actualizado` | `actualizado: ENE 2027` |
| Agregar una pregunta frecuente | `src/content/preguntas.yaml` | Copio un elemento; `abierta: true` la muestra desplegada |
| Cambiar una fila de la ficha técnica | `src/content/ficha.yaml` | Edito `roverFinal` o `modelo` |
| Cambiar el menú | `src/content/sitio.yaml` → `menu` | Texto y link de cada opción |

### Fotos

- Formatos: JPG, PNG o WebP. Subila tal cual sale del celular: el sitio la achica, la convierte a
  formatos livianos y respeta la orientación del celular.
- Nombres de archivo **sin espacios ni tildes**: `placa-soldada.jpg`, no `Placa Soldada (2).JPG`.
- En el contenido se escribe solo el nombre: `foto: placa-soldada.jpg`. Si el archivo no existe, el
  error lo avisa.
- Toda foto lleva `alt`: una frase que diga qué muestra, para quien no la ve.

### Caras de personas: el campo `publicar`

Todo elemento que puede mostrar personas (galería, equipos, sponsors, foto grupal) tiene
`publicar: true | false`. Las caras de los integrantes del equipo tienen permiso: van con `true`.
Con `false` (por ejemplo, si aparece gente ajena al equipo) el sitio lo saca por completo: no queda en
ninguna página ni se sube el video.

### Datos pendientes: `[FALTA]`, `[REVISAR]` y otros corchetes

Un texto entre corchetes en mayúscula (`[MAIL DE CONTACTO]`, `[COSTO]`, `[REVISAR: …]`) se muestra tal
cual en el sitio para que se note que falta. Para ver la lista completa:

```
npm run pendientes
```

Muestra cada corchete con archivo y línea, y la lista de elementos ocultos con `publicar: false`.

---

## Agregar material nuevo (videos y fotos)

1. **Copiá el original** a `videos-originales/` (esa carpeta no se sube a GitHub).
2. **Miralo entero antes de usarlo.** Anotá qué muestra de verdad, si aparecen caras, si hay audio con
   voces y en qué segundos conviene cortar.
3. **Sumá una entrada** en `videos.yaml` (los campos están explicados arriba del archivo): `desde` y
   `hasta` para cortar, `recorte` para cambiar la proporción, `audio: true` solo si hace falta sonido.
4. **Corré** `npm run videos`. Genera `public/videos/<id>.mp4` (H.264, 720 p, sin audio) y la portada
   en `src/assets/fotos/videos/<id>.jpg`. Si el video pasa de unos 25 MB te avisa: en ese caso subilo a
   YouTube como "no listado" y usá `tipo: youtube` en la galería.
   Si pesa mucho, probá `calidad: 28` a `30` o `lado: 540` en `videos.yaml` y corré
   `npm run videos -- <id> --forzar`.
5. **Sumalo a `src/content/galeria.yaml`** con `tipo: video`, `video: <id>.mp4`,
   `foto: videos/<id>.jpg`, `duracion` y un texto que diga **solo lo que el video muestra**.
6. Si aparece gente ajena al equipo o algo privado (el interior de una casa), cortalo o usá `publicar: false`.

`npm run videos` usa el ffmpeg que viene con el proyecto. Si tenés otro, podés indicarlo con la
variable `FFMPEG_PATH`.

### Videos en YouTube

Los videos de **Avances** van a YouTube como **"No listado"**: así el sitio no los aloja y la página
no pesa. El sitio carga YouTube recién cuando alguien toca play (desde `youtube-nocookie.com`).
Los dos videos cortos que corren solos (la portada y la tarjeta "Dónde estamos hoy") se quedan en
el sitio, porque YouTube no permite un video de fondo mudo y en bucle sin su logo y sus controles.

1. Los archivos listos para subir están en `videos-para-youtube/` (no se publica), con un `LEEME.txt`
   que dice el título de cada uno.
2. Subilos con la cuenta del equipo como **No listado**.
3. En `src/content/galeria.yaml`, en cada video, cambiá `tipo: video` por `tipo: youtube` y
   `video: archivo.mp4` por `youtube: <código>`. El código es lo que va después de `watch?v=` en el
   link (en `https://www.youtube.com/watch?v=AbC123xyz`, es `AbC123xyz`). La `foto` de portada queda.
4. El build deja de publicar el mp4 solo, porque ninguna página lo usa.

---

## Trabajar en tu computadora

Necesitás [Node.js](https://nodejs.org) 22.23 o más nuevo.

```
npm install          # una sola vez
npm run dev          # sitio en http://localhost:4321, se actualiza al guardar
npm run check        # revisa que el contenido esté bien escrito (rápido)
npm run build        # arma el sitio final en dist/
npm run preview      # muestra dist/ como quedaría publicado
npm run pendientes   # lista de datos faltantes y elementos ocultos
npm run videos       # procesa los videos de videos.yaml
npm run modelo -- "archivo.obj"    # convierte el CAD (OBJ o STEP) en el modelo 3D del visor
```

Si ya tenés `npm run dev` andando en una terminal, no abras otro: usá esa misma dirección.

### Dónde está cada cosa

```
src/content/        contenido editable (YAML y textos)
src/assets/         fotos, renders, logos de sponsors y marcas (se optimizan solos)
public/videos/      videos ya procesados
public/modelos/     acá va rover.glb si hay modelo 3D
src/pages/          las 4 páginas
src/components/     piezas reutilizables (menú, pie, visor del rover…)
src/styles/global.css   colores, tipografías y tamaños (tokens)
scripts/            npm run pendientes, npm run videos y npm run modelo
integraciones/      paso final del build que no publica videos sin usar
```

Los colores y tamaños de títulos están en `src/styles/global.css`, arriba de todo. Cambiar uno lo
cambia en todo el sitio.

---

## Modelo 3D del rover

Hoy el visor usa `public/modelos/rover.glb` (1,1 MB), hecho con `Chasis Rover.obj` exportado de
Fusion en diciembre 2026. Si se borra ese archivo, **Explorá el rover** vuelve solo al render
frontal con los puntos numerados.

El 3D se carga recién cuando la persona empieza a usar la página (mueve el mouse, desplaza o toca);
hasta ese momento se ve el render en el mismo lugar. Así la página abre igual de rápido.

Para cambiar el modelo:

1. **Exportá un OBJ desde Fusion** (Archivo → Exportar → OBJ, con su `.mtl` al lado) y corré
   `npm run modelo -- "ruta/al/rover.obj"`. Lo pasa de mm a metros, toma los colores del `.mtl`, le
   baja detalle y deja `public/modelos/rover.glb`. El sitio lo detecta solo.
   Tiene que ser el **ensamble completo**, con ruedas y suspensión.
   El script también acepta STEP, pero el `Chasis Rover.step` que exporta Fusion llega sin
   triángulos (el script avisa): con Fusion, usá OBJ.
   El modelo sale con sombreado plano a propósito: así pesa 1 MB y no 10.
   Si cambiás el modelo, volvé a ubicar los puntos (abajo) y el logo (`LOGO_3D` en
   `src/components/VisorRover.astro`).
2. **Peso máximo: 5 MB.** Si pasa, `SIMPLIFICAR=0.002 npm run modelo -- …` baja más el detalle.
   Si exportás el GLB por tu cuenta, no uses compresión `meshopt` ni `draco`: el visor necesitaría
   un decodificador aparte. Sirve `--compress quantize`:

   ```
   npx @gltf-transform/cli optimize rover-original.glb public/modelos/rover.glb --compress quantize --texture-compress webp --texture-size 2048
   ```

3. **Logo sobre el chasis (opcional):** si en el modelo hay un plano con un material llamado
   exactamente `logo-chasis`, el logo que sube la empresa se pega ahí como textura. Sin ese
   material (como hoy), el logo va como etiqueta sobre el lateral del chasis, en la posición
   `LOGO_3D` de `src/components/VisorRover.astro`, y gira con el rover.

### Puntos del modelo 3D

1. Abrí `http://localhost:4321/explorar?editar-puntos`.
2. Hacé clic sobre la pieza en el modelo (con `?editar-puntos` el 3D carga enseguida). Abajo
   aparecen `posicion3d` y `normal3d` listos para copiar.
3. Pegalos en la pieza correspondiente de `src/content/piezas.yaml`, dentro de `visor`:

   ```yaml
   visor:
     numero: 1
     x: 9
     y: 67
     posicion3d: "0.21m 0.05m 0.18m"
     normal3d: "0m 1m 0m"
   ```

Sin modelo 3D, el mismo modo muestra `x` e `y` (en %) para ubicar los puntos sobre el render.

---

## Publicar

### Dónde se publica: GitHub Pages, desde la organización del equipo

El sitio se publica en **`https://rover-ieee-itba.github.io/`**, desde una organización de GitHub
del equipo. Así la dirección no muestra el usuario de nadie y el sitio no depende de una persona.

**La primera vez (unos 15 minutos):**

1. En github.com: **+ → New organization → Free**. Nombre: `rover-ieee-itba` (o el que esté libre).
   Sumá como dueños a dos personas del equipo, para que nunca quede sin acceso.
2. Dentro de la organización, creá un repositorio **público** que se llame exactamente
   `rover-ieee-itba.github.io`. Con ese nombre, el sitio queda en la raíz, sin subcarpeta.
3. Subí esta carpeta (`sitio/`) a ese repositorio, rama `main`.
4. En el repositorio: **Settings → Pages → Source: GitHub Actions**.
5. En 1 o 2 minutos el sitio está en línea. La pestaña **Actions** muestra el progreso.

**Antes de subir:** cada commit lleva el nombre y el mail de quien lo hizo, y en un repositorio
público eso se ve. Usá el mail privado que da GitHub (Settings → Emails → "Keep my email
addresses private") con `git config user.email`.

**Después:** cada cambio que se sube a `main` (desde la computadora o editando en la web de GitHub)
se publica solo.

### Otras opciones

| Opción | Dirección | Costo | Comentario |
|---|---|---|---|
| **GitHub Pages** (la elegida) | `rover-ieee-itba.github.io` | gratis | Ya preparado en `.github/workflows/deploy.yml` |
| Netlify | `rover-ieee-itba.netlify.app` | gratis, uso comercial permitido | Ya preparado en `netlify.toml` |
| Vercel | `rover-ieee-itba.vercel.app` | gratis solo para uso personal no comercial; Pro, USD 20 por mes | Muy común, pero un sitio de sponsors queda en zona gris |
| Cloudflare Pages | `rover-ieee-itba.pages.dev` | gratis | Rápido, menos conocido |

Un **dominio propio** (por ejemplo `roveritba.com.ar`) se suma en cualquiera, en la misma pantalla
de Pages; cuesta alrededor de USD 10 a 15 por año.

**Netlify, si algún día se cambia:** Add new site → Import an existing project → elegir el
repositorio. Lee `netlify.toml` solo. Cambiá `SITE_URL` ahí por la dirección final.

### Antes de publicar

- `npm run pendientes`: que no quede ningún `[REVISAR]` que no deba verse.
- Revisá los elementos con `publicar: false`: siguen ocultos hasta que alguien los cambie.
- Logos de IEEE e ITBA: confirmar que se pueden usar.

---

## Estadísticas de visitas (apagadas)

El sitio no usa cookies ni rastreo. Está preparado para [Plausible](https://plausible.io), que no usa
cookies. Para activarlo, en `src/content/sitio.yaml`:

```yaml
analitica:
  activa: true
  proveedor: plausible
  dominio: "rover-ieee-itba.org"   # el dominio cargado en Plausible
```

---

## Opcional: un editor visual (Decap CMS)

Si el equipo prefiere formularios en lugar de editar YAML, se puede sumar
[Decap CMS](https://decapcms.org): una página `/admin` con formularios para cada colección que guarda
los cambios en GitHub. Pros: no hay que tocar sangrías ni comillas. Contras: hay que configurar el
inicio de sesión con GitHub (en Pages necesita un servicio externo de autenticación; en Netlify viene
resuelto) y mantener sus campos alineados con `src/content.config.ts`. **No está instalado.**

---

## Decisiones técnicas

- **Astro**, sitio 100 % estático, sin React. JavaScript solo donde hace falta: menú en celular,
  cuenta regresiva, visor del rover, galería de Avances y el video en bucle.
- **Contenido validado** (`src/content.config.ts`): campos obligatorios, estados válidos, fotos que
  existen y `alt` en toda foto. Un error frena el build con un mensaje en castellano.
- **Imágenes** optimizadas a AVIF y WebP en varios tamaños; respetan la orientación del celular.
- **Videos** con `preload="none"`, portada y `playsinline`. Un paso al final del build borra de
  `dist/videos` los que ninguna página usa, para que un video oculto no quede accesible por su dirección.
- **YouTube** se carga recién al tocar reproducir, desde `youtube-nocookie.com`.
- **Accesibilidad**: navegación con teclado, foco visible, textos alternativos, contraste AA,
  respeto de "reducir movimiento".
