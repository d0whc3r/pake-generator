import starlight from '@astrojs/starlight'
import { defineConfig } from 'astro/config'

export default defineConfig({
  base: '/pake-generator',
  integrations: [
    starlight({
      customCss: [
        '@fontsource-variable/source-sans-3/index.css',
        '@fontsource-variable/space-grotesk/index.css',
        './src/styles/manual.css',
      ],
      favicon: '/favicon.svg',
      logo: { src: './src/mark.svg' },
      sidebar: [
        { items: ['start', 'registry'], label: 'Build an app' },
        { items: ['cli', 'troubleshooting', 'contributing'], label: 'Reference' },
      ],
      social: [
        { href: 'https://github.com/d0whc3r/pake-generator', icon: 'github', label: 'GitHub' },
      ],
      title: 'pake-generator',
    }),
  ],
  site: 'https://d0whc3r.github.io',
})
