import { defineConfig } from 'vite';

export default defineConfig({
  // Relativ base slik at bygget fungerer fra hvilken som helst mappe/statisk host.
  base: './',
  server: { port: 5180 },
  // Fysikken (lekeklossene) lastes dynamisk; forhåndsbunt den, så første innlasting i dev ikke feiler.
  optimizeDeps: { include: ['cannon-es'] },
  // three.js alene er ~600 kB minifisert; det er forventet.
  build: {
    chunkSizeWarningLimit: 900,
    // Tre sider: forsiden (index.html), simulatoren (app/) og About & credits (about/).
    rolldownOptions: {
      input: { main: 'index.html', app: 'app/index.html', about: 'about/index.html' },
      // Bibliotek og store domener får egne cachebare pakker; unngå én stor app-pakke.
      output: {
        codeSplitting: {
          groups: [
            { name: 'three', test: /node_modules[\\/]three[\\/]/ },
            { name: 'letters', test: /src[\\/]gen[\\/]letters/ },
            { name: 'arcade', test: /src[\\/](?:core[\\/]arcade|audio[\\/]arcade-blips)/ },
            { name: 'props', test: /src[\\/]world[\\/]props/ },
            { name: 'world', test: /src[\\/]world[\\/]/ },
            { name: 'gen', test: /src[\\/]gen[\\/]/ },
          ],
        },
      },
    },
  },
  test: {
    environment: 'node',
    include: ['test/**/*.test.js'],
    // Mange tester genererer hele nivåer (varianter og motiver, gen/variants.js og gen/motifs.js); med alle filene i
    // parallell og en travel maskin går de over standardgrensen på 5 s uten at noe er galt.
    testTimeout: 20000,
  },
});
