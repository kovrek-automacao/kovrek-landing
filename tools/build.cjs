const {buildSync} = require('esbuild')
const fs = require('node:fs')
const path = require('node:path')
const {createElement} = require('react')
const {renderToString} = require('react-dom/server')

const root = path.resolve(__dirname, '..')
const source = path.join(root, 'src', 'landing')
const output = path.join(root, 'site')
const options = {bundle:true, jsx:'automatic', write:false, target:'es2020'}

// Vite preserves the existing static site. Refuse to package studio files
// even if someone accidentally copies an ignored directory into the output.
function checkPublicFiles(dir) {
  if (!fs.existsSync(dir)) return
  for (const file of fs.readdirSync(dir, {withFileTypes:true})) {
    const full = path.join(dir, file.name)
    const local = /^(review|renders|raw-renders|renders-raw|blender|blender-.*|kv-studio-.*|blendcache_.*)$/i
    const raw = /\.(blend[0-9]*|blend[@~]|exr|hdr|tiff?|dpx|tga|exe)$/i
    if (local.test(file.name) || raw.test(file.name)) {
      throw new Error('Mova o arquivo de trabalho para fora da pasta pública: ' + full)
    }
    if (file.isDirectory()) checkPublicFiles(full)
  }
}
checkPublicFiles(path.join(root, 'public'))
checkPublicFiles(output)

// Use the same component tree at build time and during hydration.
const server = buildSync({
  ...options, entryPoints:[path.join(source, 'App.jsx')],
  platform:'node', format:'cjs', packages:'external'
})
const entry = path.join(__dirname, '.render-' + process.pid + '.cjs')
fs.writeFileSync(entry, server.outputFiles[0].contents, {flag:'wx'})
let markup
try {
  const {App} = require(entry)
  markup = renderToString(createElement(App))
} finally {
  fs.unlinkSync(entry)
}
const template = fs.readFileSync(path.join(source, 'template.html'), 'utf8')
// Keep the generated site portable to a subdirectory, including dynamic chunks.
async function buildClient() {
  const {build} = await import('vite')
  await build({
    configFile:false, base:'./', publicDir:false,
    build:{
      outDir:path.join(output,'assets'), emptyOutDir:false, target:'es2020',
      rolldownOptions:{
        input:path.join(source,'main.jsx'),
        output:{entryFileNames:'landing.js', chunkFileNames:'landing-[name].js'}
      }
    }
  })
  fs.writeFileSync(path.join(output,'index.html'), template.replace('<!--landing-->', () => markup))
  checkPublicFiles(output)
}
buildClient().catch(error => {console.error(error); process.exitCode = 1})
