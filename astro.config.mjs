// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import soloVideosUsados from './integraciones/solo-videos-usados.mjs';

// DÓNDE SE PUBLICA EL SITIO (sirve para el sitemap, la dirección canónica y la vista previa al compartir)
// - SITE_URL, si está: la completa el workflow de GitHub Pages, o se pone a mano en otro servicio.
// - URL: la completa Netlify sola con la dirección principal del sitio.
// Para probar en tu compu no hace falta tocar nada.
const site = process.env.SITE_URL || process.env.URL || 'https://rover-ieee-itba.github.io';
const base = process.env.BASE_PATH || '/';

export default defineConfig({
  site,
  base,
  trailingSlash: 'ignore',
  integrations: [sitemap(), soloVideosUsados()],
  image: {
    responsiveStyles: false,
  },
});
