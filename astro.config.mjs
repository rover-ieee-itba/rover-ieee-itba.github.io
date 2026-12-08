// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import soloVideosUsados from './integraciones/solo-videos-usados.mjs';

// DÓNDE SE PUBLICA EL SITIO
// En GitHub Pages el workflow (.github/workflows/deploy.yml) completa estos dos valores solo.
// Para probar en tu compu no hace falta tocar nada.
const site = process.env.SITE_URL || 'https://rover-ieee-itba.github.io';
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
