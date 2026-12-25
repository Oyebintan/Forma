// The official WASM build targets Node. Keep its bindings and include the binary
// in the on-demand tracing worker instead of trying to use fs in the browser.
const fs = require('node:fs')
const path = require('node:path')

module.exports = function bundleTracer(source) {
  const read = "require('fs').readFileSync(wasmPath)"
  if (!source.includes(read)) throw Error('Unexpected VTracer bindings. Check the pinned package.')
  const wasm = path.join(this.context, 'vtracer_wasm_bg.wasm')
  this.addDependency(wasm)
  const encoded = fs.readFileSync(wasm).toString('base64')
  return source.replace(read, `Uint8Array.from(atob('${encoded}'), c => c.charCodeAt(0))`)
}
