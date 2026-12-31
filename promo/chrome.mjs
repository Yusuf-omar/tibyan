// Drives a headless Chrome over its debugging port. No library needed: Node has WebSocket built in.
import { spawn } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const PATH = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe'

export const open = async (port = 9333) => {
  const chrome = spawn(PATH, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'promo-'))}`, '--hide-scrollbars', '--force-color-profile=srgb', '--allow-file-access-from-files', 'about:blank'], { stdio: 'ignore' })
  let target
  for (let i = 0; i < 60 && !target; i++) {
    await new Promise((r) => setTimeout(r, 250))
    target = await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json()).then((l) => l.find((t) => t.type === 'page')).catch(() => null)
  }
  if (!target) throw Error('Chrome did not start')
  const ws = new WebSocket(target.webSocketDebuggerUrl), waiting = new Map(), events = []
  await new Promise((ok) => { ws.onopen = ok })
  let id = 0
  ws.onmessage = ({ data }) => {
    const m = JSON.parse(data)
    if (m.id) { const w = waiting.get(m.id); waiting.delete(m.id); m.error ? w.no(Error(m.error.message)) : w.ok(m.result) }
    else for (const e of [...events]) if (e.name === m.method) { events.splice(events.indexOf(e), 1); e.ok(m.params) }
  }
  const send = (method, params = {}) => new Promise((ok, no) => { waiting.set(++id, { ok, no }); ws.send(JSON.stringify({ id, method, params })) })
  const once = (name) => new Promise((ok) => events.push({ name, ok }))
  await send('Page.enable'); await send('Runtime.enable')
  const run = async (code) => {
    const r = await send('Runtime.evaluate', { expression: `(async()=>{${code}})()`, awaitPromise: true, returnByValue: true })
    if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text)
    return r.result.value
  }
  return {
    send, run,
    size: (width, height, scale, mobile = false) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile }),
    go: async (url) => { const loaded = once('Page.loadEventFired'); await send('Page.navigate', { url }); await loaded; await run('await document.fonts.ready; await new Promise(r=>setTimeout(r,500))') },
    shot: async (options = {}) => Buffer.from((await send('Page.captureScreenshot', { format: 'jpeg', quality: 92, ...options })).data, 'base64'),
    close: () => { ws.close(); chrome.kill() },
  }
}
