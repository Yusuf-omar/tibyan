// Smooth random field: the same place always gets the same value, so the paper never flickers.
const hash = (x, y, s) => { const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n) }
const noise = (x, y, s, period = 1e9) => {                                        // period: repeat every so many cells
  const i = Math.floor(x), j = Math.floor(y), f = (t) => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j)
  const h = (a, b) => hash(a % period, b % period, s)
  const top = h(i, j) * (1 - u) + h(i + 1, j) * u
  return top * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v
}
const cloud = (x, y, s) => noise(x, y, s) * .55 + noise(x * 2.1, y * 2.1, s + 1) * .28 + noise(x * 4.3, y * 4.3, s + 2) * .17
const clamp = (v) => Math.max(0, Math.min(1, v))

const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
const rgb = (name) => {
  const el = document.createElement('i'); el.style.color = `var(${name})`; document.body.append(el)
  probe.fillStyle = getComputedStyle(el).color; el.remove(); probe.fillRect(0, 0, 1, 1)
  return [...probe.getImageData(0, 0, 1, 1).data]
}
const paint = (canvas, scale, pixel, W = canvas.offsetWidth, H = canvas.offsetHeight) => {
  if (!W || !H) return
  const w = canvas.width = Math.ceil(W / scale), h = canvas.height = Math.ceil(H / scale)
  const g = canvas.getContext('2d'), img = g.createImageData(w, h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) img.data.set(pixel(x * scale, y * scale, W, H), (y * w + x) * 4)
  g.putImageData(img, 0, 0)
}
// Large, soft stains are drawn small and enlarged; fine grain is one tile laid over them.
const surface = (canvas, stains, grain, W = canvas.offsetWidth, H = canvas.offsetHeight) => {
  if (!W || !H) return
  const small = document.createElement('canvas'), tile = document.createElement('canvas')
  paint(small, 5, stains, W, H)
  paint(tile, 1, (x, y) => { const v = grain(x, y); return v < 0 ? [70, 45, 15, -v * 255] : [255, 240, 205, v * 255] }, 256, 256)
  canvas.width = W; canvas.height = H
  const g = canvas.getContext('2d')
  g.imageSmoothingQuality = 'high'
  g.drawImage(small, 0, 0, W, H)
  g.fillStyle = g.createPattern(tile, 'repeat'); g.fillRect(0, 0, W, H)
}

const fibres = (x, y) => (hash(Math.floor(((x + hash(0, y, 7) * 256) % 256) / 32), y, 8) - .5) * .07 + (hash(x, y, 9) - .5) * .06
const paper = (canvas, W, H) => {
  const s = +canvas.dataset.paper, a = rgb('--paper'), b = rgb('--stain')
  surface(canvas, (x, y, W, H) => {
    const edge = Math.min(x, W - x, y, H - y) + (cloud(x / 34, y / 34, s) - .5) * 46
    const damp = cloud(x / 210, y / 210, s + 9)                                  // old water stain
    const rim = clamp((damp - .56) * 9) * .13 + clamp((damp - .6) * 3) * .12
    const k = clamp(.06 + clamp(1 - edge / 46) ** 2 * .4 + (cloud(x / 95, y / 95, s + 5) - .4) * .34 + rim)
    return [0, 1, 2].map((c) => a[c] + (b[c] - a[c]) * k).concat(255)
  }, fibres, W, H)
}

// Gold leaf: uneven tone, rubbed away near the edges so the paper shows through.
// band: gild only a border this wide, for the frame of a whole page.
const gilding = (canvas, W, H, band = Infinity) => paint(canvas, band < Infinity ? 2 : 1.5, (x, y, W, H) => {
  const t = clamp(cloud(x / 40, y / 22, 60) * 1.5 - .3 + (hash(x, y, 61) - .5) * .12)
  const edge = Math.min(x, W - x, y, H - y)
  const worn = clamp((cloud(x / 13, y / 13, 62) - .67) * 7) * .55
  const alpha = clamp((edge - 1 + (cloud(x / 9, y / 9, 63) - .5) * 5) / 2) * (1 - worn) * clamp((band - edge + (cloud(x / 9, y / 9, 64) - .5) * 5) / 2)
  return [176 + 32 * t, 134 + 38 * t, 76 + 36 * t, 255 * alpha]
}, W, H)

// Vegetal scroll: one stem waves along the band and curls into each loop, putting out leaves.
const vine = (W, H) => {
  const R = H * .33, count = Math.max(2, Math.round(W / (2 * R))), step = W / count
  let stem = '', leaves = ''
  for (let i = 0; i < count; i++) {
    const cx = step * (i + .5), cy = H / 2, up = i % 2 ? -1 : 1, pts = []
    const p = (a, r) => [cx + Math.cos(a) * r * (step / 2 / R), cy + Math.sin(a) * r * up]
    for (let a = Math.PI; a <= 4.5 * Math.PI; a += .16) {
      const r = a < 2 * Math.PI ? R : R * (1 - .82 * (a - 2 * Math.PI) / (2.5 * Math.PI))
      pts.push(p(a, r))
      const n = pts.length
      if (n % 5 === 0) {
        const [x, y] = p(a, r), side = n % 10 ? 1 : -1
        const turn = (Math.atan2(y - pts[n - 2][1], x - pts[n - 2][0]) * 180) / Math.PI + side * 48
        const L = R * (a < 2 * Math.PI ? .42 : .3)
        leaves += `<path transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn.toFixed()})" d="M0 0C${L * .3} ${-L * .42} ${L * .8} ${-L * .3} ${L} 0C${L * .7} ${L * .1} ${L * .35} ${L * .26} 0 0"/>`
      }
    }
    stem += 'M' + pts.map((q) => q.map((v) => v.toFixed(1)).join(' ')).join('L')
    const [fx, fy] = pts.at(-1)
    for (let k = 0; k < 5; k++) leaves += `<circle cx="${fx + Math.cos(k * 1.257) * R * .13}" cy="${fy + Math.sin(k * 1.257) * R * .13}" r="${R * .09}"/>`
  }
  return `<path d="${stem}" fill="none" stroke="var(--vine,#7a5527)" stroke-width="1.5"/><g fill="var(--vine,#85602f)">${leaves}</g>`
}
const box = (d, W, H, w) => `<rect x="${d}" y="${d}" width="${W - 2 * d}" height="${H - 2 * d}" fill="none" stroke="var(--vine,#6f4a22)" stroke-width="${w}"/>`

// A single panel: the scroll fades towards the middle, where the title goes.
const tawriq = (svg) => {
  const id = svg.id, W = svg.clientWidth, H = svg.clientHeight
  svg.innerHTML = `<defs><radialGradient id="${id}-clear" gradientUnits="userSpaceOnUse" cx="${W / 2}" cy="${H / 2}" r="${W * .4}" gradientTransform="translate(0 ${H * .05}) scale(1 .9)"><stop offset=".35" stop-color="#000"/><stop offset=".8" stop-color="#fff"/></radialGradient><mask id="${id}-m"><rect width="100%" height="100%" fill="url(#${id}-clear)"/></mask></defs>
    <g filter="url(#hand)"><g mask="url(#${id}-m)" opacity=".8">${vine(W, H)}</g>${box(3, W, H, 1.6)}${box(7, W, H, .8)}</g>`
}
// A border around a whole page, as on the opening pages of a manuscript.
const border = (svg, band) => {
  const W = svg.clientWidth, H = svg.clientHeight, long = W - 2 * band, tall = H - 2 * band
  svg.innerHTML = `<g filter="url(#hand)"><g opacity=".8">
    <g transform="translate(${band} 0)">${vine(long, band)}</g><g transform="translate(${band} ${H}) scale(1 -1)">${vine(long, band)}</g>
    <g transform="translate(${band} ${band}) rotate(90)">${vine(tall, band)}</g><g transform="translate(${W - band} ${band}) scale(-1 1) rotate(90)">${vine(tall, band)}</g></g>
    ${box(2, W, H, 2)}${box(6, W, H, .8)}${box(band - 5, W, H, .8)}${box(band - 1, W, H, 1.8)}</g>`
}
