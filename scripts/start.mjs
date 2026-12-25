// Windows launcher. Run npm only against the checked-out app and keep the server private.
import { spawnSync, spawn } from 'node:child_process'
import { statSync, existsSync, readdirSync, writeFileSync, readFileSync } from 'node:fs'
import { setTimeout as wait } from 'node:timers/promises'
import { createServer } from 'node:net'
const windows = process.platform === 'win32'
const url = 'http://127.0.0.1:3000'
const stamp = '.next/forma-inputs'
function inputs(file) {
  const item = statSync(file)
  if (item.isDirectory())
    return readdirSync(file)
      .map((f) => inputs(file + '/' + f))
      .join('\n')
  return file + ' ' + item.size + ' ' + item.mtimeMs
}
function run(args) {
  const result = spawnSync('npm', args, { shell: windows, stdio: 'inherit' })
  if (result.status !== 0) process.exit(result.status || 1)
}
if (Number(process.versions.node.split('.')[0]) < 24) {
  console.error('Install Node.js 24 LTS or newer from https://nodejs.org/')
  process.exit(1)
}
const probe = createServer()
probe.on('error', () => {
  console.error(
    'Port 3000 is busy. Check for an existing Forma window and close it before restarting.',
  )
  process.exit(1)
})
await new Promise((resolve) => probe.listen(3000, '127.0.0.1', resolve))
probe.close()
const lock = inputs('package-lock.json') + inputs('package.json') + process.versions.node
const source = [
  'app',
  'lib',
  'scripts/vtracer-loader.cjs',
  'public',
  'tsconfig.json',
  'next.config.mjs',
  '.env.local',
  '.env',
  '.env.production',
  '.env.production.local',
]
  .filter((f) => existsSync(f))
  .map(inputs)
  .join('\n')
const previous = existsSync(stamp) ? readFileSync(stamp, 'utf8') : ''
const install = !previous.startsWith(lock + '\n') || !existsSync('node_modules/next/dist/bin/next')
if (install) run(['ci'])
if (install || previous !== lock + '\n' + source || !existsSync('.next/BUILD_ID')) {
  run(['run', 'build'])
  writeFileSync(stamp, lock + '\n' + source)
}
console.log('Open ' + url + '. Keep this window open. Press Ctrl+C to stop.')
const server = spawn(
  process.execPath,
  ['node_modules/next/dist/bin/next', 'start', '--hostname', '127.0.0.1', '--port', '3000'],
  { stdio: 'inherit' },
)
server.once('exit', (code) => process.exit(code ?? 0))
if (windows) {
  for (let i = 0; i < 40; i++) {
    await wait(500)
    try {
      const res = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(1500) })
      if (res.ok) {
        spawnSync('cmd.exe', ['/d', '/c', 'start', '', url])
        break
      }
    } catch {}
  }
}
