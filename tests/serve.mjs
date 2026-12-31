// Serves the finished site in out/, the way it is published.
import { createReadStream, existsSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../out', import.meta.url))
if (!existsSync(join(root, 'index.html'))) { console.error('out/ is empty. Run: npm run build'); process.exit(1) }
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg' }
createServer((q, a) => {
  let file = normalize(join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)))
  if (!file.startsWith(root)) return a.writeHead(403).end()
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html')
  const found = existsSync(file)
  a.writeHead(found ? 200 : 404, { 'content-type': TYPES[found ? extname(file) : '.html'] ?? 'application/octet-stream' })
  createReadStream(found ? file : join(root, '404.html')).pipe(a)
}).listen(4321)
