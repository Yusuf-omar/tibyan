// Receives the textures drawn by design/assets.html and writes them to public/art.
// Run this, then open http://localhost:4173/assets.html
import { createServer } from 'node:http'
import { mkdir, writeFile } from 'node:fs/promises'
const dir = new URL('../public/art/', import.meta.url)
await mkdir(dir, { recursive: true })
createServer(async (req, res) => {
  res.setHeader('access-control-allow-origin', 'http://localhost:4173')
  const name = req.url.slice(1)
  if (req.method !== 'POST' || !/^[\w-]+\.(webp|png|jpg)$/.test(name)) return res.writeHead(404).end()
  const parts = []; for await (const p of req) parts.push(p)
  // Next.js finds the tab icon and the link preview by their place in app/
  await writeFile(['icon.png', 'opengraph-image.jpg'].includes(name) ? new URL(`../app/${name}`, import.meta.url) : new URL(name, dir), Buffer.concat(parts)); console.log(name); res.end()
}).listen(4199, '127.0.0.1')
