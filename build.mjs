import { build } from 'esbuild'
import { mkdir, writeFile, readFile } from 'node:fs/promises'
const {
  outputFiles: [js],
} = await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  write: false,
  minify: true,
  legalComments: 'inline',
  target: 'es2020',
})
await mkdir('docs', { recursive: true })
const page = await readFile('src/game.html', 'utf8')
const license = await readFile('node_modules/three/LICENSE', 'utf8')
await writeFile(
  'docs/index.html',
  page.replace('/*GAME*/', () => js.text.replaceAll('</script', '<\\/script')) +
    '\n<!-- ' +
    license +
    ' -->',
)
await writeFile('docs/.nojekyll', '')
