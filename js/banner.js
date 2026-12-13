// All plates share a 420-unit drawing surface. Time is measured in seconds.
function makePlate(canvas) {
  const ctx = canvas.getContext('2d')
  const red = '#990000',
    gold = '#ffcc00',
    paper = '#fffaf0',
    turn = Math.PI * 2
  const line = (points, color, width = 1, opacity = 1) => {
    ctx.globalAlpha = opacity
    ctx.beginPath()
    for (const [x, y] of points) ctx.lineTo(x, y)
    ctx.lineWidth = width
    ctx.strokeStyle = color
    ctx.stroke()
  }
  function dot([x, y], r, color, edge, weight = 1) {
    ctx.globalAlpha = 1
    ctx.beginPath()
    ctx.arc(x, y, r, 0, turn)
    ctx.fillStyle = color
    ctx.fill()
    if (edge) {
      ctx.strokeStyle = edge
      ctx.lineWidth = weight
      ctx.stroke()
    }
  }
  const mix = (a, b, f) => a + (b - a) * f
  const smooth = (n) => n * n * (3 - 2 * n)
  const clamp = (x) => Math.max(0, Math.min(1, x))
  function routes(t) {
    const ends = [61, 159, 257, 355],
      dest = [2, 0, 3, 1]
    const packets = []
    ends.forEach((start, i) => {
      const finish = ends[dest[i]],
        lane = 210 + (i - 1.5) * 39
      const color = i === 1 ? gold : paper
      function position(u, strand = 0) {
        const bend = smooth(clamp((u < 0.5 ? u : 1 - u) * 2.6 - 0.16))
        return [22 + 376 * u, mix(u < 0.5 ? start : finish, lane, bend) + (6 - 2 * bend) * strand]
      }
      for (let j = -4; j <= 4; j++) {
        line(
          Array.from({ length: 81 }, (_, k) => position(k / 80, j)),
          color,
          1.3,
          0.88,
        )
        dot(position(0, j), 2, color)
        dot(position(1, j), 2, color)
      }
      dot([210, lane], 8, red, color, 2)
      const u = (t * (i % 2 ? 1 / 3 : 1 / 2) + 0.19 + i * 0.225) % 1
      const p = position(u)
      packets.push(() => {
        line(
          Array.from({ length: 15 }, (_, k) => position(Math.max(0, u - (14 - k) * 0.008))),
          gold,
          4,
        )
        dot(p, 6, gold, red, 2)
        dot(p, 2.1, paper)
      })
    })
    packets.forEach((draw) => draw())
  }
  function compute(t) {
    for (let y = 0; y < 6; y++)
      for (let x = 0; x < 6; x++) {
        const a = 19 + x * 66,
          b = 19 + y * 66
        const phase = (x + y + 24 - ((t * 4 + 5) % 12)) % 12
        const active = smooth(clamp(1 - Math.min(phase, 12 - phase) / 2.4))
        const color = active > 0.27 ? gold : paper
        if (x < 5)
          line(
            [
              [a + 48, b + 24],
              [a + 66, b + 24],
            ],
            paper,
            1,
            0.62,
          )
        if (y < 5)
          line(
            [
              [a + 24, b + 48],
              [a + 24, b + 66],
            ],
            paper,
            1,
            0.62,
          )
        line(
          [
            [a, b],
            [a + 48, b],
            [a + 48, b + 48],
            [a, b + 48],
            [a, b],
          ],
          color,
          1.1 + active,
        )
        for (let i = 1; i < 8; i++) {
          const k = 6 * i
          line(
            (x + y) % 2
              ? [
                  [a + 4, b + k],
                  [a + 44, b + k],
                ]
              : [
                  [a + k, b + 4],
                  [a + k, b + 44],
                ],
            color,
            1.25 + active * 2,
            0.8 + 0.2 * active,
          )
        }
      }
  }
  function messages(t) {
    // Two peers work in parallel, then a fourth collects their replies and sends back the result.
    const nodes = [
      [210, 68],
      [66, 210],
      [354, 210],
      [210, 352],
    ]
    const time = (t + 0.48) % 3
    const active = nodes.map(() => 0)
    function packet(x, y) {
      line([
        [x, y - 14], [x + 13, y - 7], [x + 13, y + 7], [x, y + 14],
        [x - 13, y + 7], [x - 13, y - 7], [x, y - 14],
      ], gold, 2)
      ctx.fillStyle = gold
      ctx.fill()
      line([[x - 12, y - 7], [x, y], [x + 12, y - 7]], red, 2)
      line([[x, y], [x, y + 12]], red, 2)
    }
    function send(from, to, start, duration) {
      const a = nodes[from], b = nodes[to]
      line([a, b], paper, 3.5, 0.8)
      const u = (time - start) / duration
      if (u >= 0 && u <= 1) packet(mix(a[0], b[0], u), mix(a[1], b[1], u))

      // Light the recipient as the packet slips behind it, including across the loop seam.
      const arrival = start + duration - 0.18
      const age = (time - arrival + 3) % 3
      const pulse = smooth(clamp(age / 0.18)) * (1 - smooth(clamp((age - 0.18) / 0.55)))
      active[to] = Math.max(active[to], pulse)
    }
    send(0, 1, 0, 0.84)
    send(0, 2, 0.15, 0.88)
    send(1, 3, 0.95, 0.86)
    send(2, 3, 1.25, 0.84)
    send(3, 0, 2.1, 0.9)

    nodes.forEach(([x, y], i) => {
      // Draw the servers over the links so each message enters and leaves the chassis.
      const rim = (dy) => [[x - 48, y + dy], [x, y + dy + 24], [x + 48, y + dy]]
      line([...rim(24), [x + 48, y - 24], [x, y - 48], [x - 48, y - 24], [x - 48, y + 24]], paper, 4)
      ctx.fillStyle = red
      ctx.fill()
      line(rim(0), paper, 2.5)
      line([[x, y], [x, y + 48]], paper, 2.5)
      line([...rim(-24), [x, y - 48], [x - 48, y - 24]], paper, 2.5)
      ctx.fillStyle = gold
      ctx.globalAlpha = active[i]
      ctx.fill()
      for (const dy of [-12, 12]) {
        dot([x - 35, y + dy + 6], 3, gold)
        line([[x + 14, y + dy + 17], [x + 34, y + dy + 7]], paper, 3)
      }
    })
  }
  const samples = Array.from({ length: 38 * 36 }, (_, k) => {
    const u = (k % 38) / 37 - 0.5,
      v = Math.floor(k / 38) / 35 - 0.5
    return [
      u,
      v,
      90 * Math.exp(-12 * ((u + 0.16) ** 2 + (v - 0.1) ** 2)) +
        37 * Math.sin(8 * u + 3 * v) * Math.cos(v * 6),
    ]
  })
  function spatial(t) {
    const angle = 0.58 + 0.32 * Math.sin((t * turn) / 6),
      c = Math.cos(angle),
      s = Math.sin(angle)
    const sweep = 0.48 * Math.sin((t * turn) / 6 - 1)
    for (const [u, v, z] of samples) {
      const depth = s * u + c * v
      const highlight = Math.abs(u - sweep) < 0.025 || Math.abs(v + 0.15) < 0.014
      dot(
        [210 + 275 * (u * c - v * s), 235 + depth * 218 - z],
        1.65 + depth * 0.82 + (highlight ? 0.6 : 0),
        highlight ? gold : paper,
      )
    }
  }
  const render = { networking: routes, systems: compute, distributed: messages, mobile: spatial }
  return (pattern, t) => {
    ctx.setTransform(canvas.width / 420, 0, 0, canvas.height / 420, 0, 0)
    ctx.clearRect(0, 0, 420, 420)
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    render[pattern](t)
  }
}

// Each drawing loops over six units of animation time, independent of reading time.
export function startCover(cover) {
  const duration = Math.max(3, Number(cover.dataset.duration) || 7)
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const toggle = cover.querySelector('.playback')
  const caption = cover.querySelector('.category')
  const buttons = [...cover.querySelectorAll('[data-slide]')]
  const rows = [...document.querySelectorAll('.index .row')]
  const layers = [...cover.querySelectorAll('canvas')]
  const draws = layers.map(makePlate)
  let current = -1,
    front = 1,
    elapsed = 0
  let last = 0,
    frame,
    inView = false,
    paused = reduce.matches,
    holding = false

  function paint() {
    draws[front](buttons[current].dataset.slide, (6 * elapsed) / duration)
    cover.style.setProperty('--progress', holding || paused ? 0 : elapsed / duration)
  }

  function display(index) {
    elapsed = 0
    if (current !== index) {
      // Crossfade between drawings only after the first has been painted.
      if (current !== -1) cover.dataset.rotating = ''
      current = index
      front = 1 - front
      layers.forEach((layer, i) => layer.classList.toggle('visible', i === front))
      rows.forEach((row, i) => row.classList.toggle('showing', i === index))
      buttons.forEach((button, i) => button.setAttribute('aria-pressed', i === index))
      caption.textContent = rows[index].querySelector('h2').textContent
      caption.href = rows[index].href
    }
    paint()
  }

  function tick(now) {
    frame = requestAnimationFrame(tick)
    if (now - last < 1000 / 32) return
    elapsed += last ? Math.min(0.1, (now - last) / 1000) : 0
    last = now
    if (elapsed >= duration && !holding) display((current + 1) % buttons.length)
    else {
      elapsed %= duration
      paint()
    }
  }

  function run() {
    cancelAnimationFrame(frame)
    last = 0
    toggle.title = paused ? 'Play animation' : 'Pause animation'
    toggle.setAttribute('aria-label', toggle.title)
    toggle.classList.toggle('paused', paused)
    if (!paused && inView && !document.hidden) frame = requestAnimationFrame(tick)
  }

  cover.querySelector('.switches').hidden = false
  buttons.forEach((button, i) => (button.onclick = () => display(i)))
  toggle.onclick = () => {
    paused = !paused
    run()
  }
  function follow(i) {
    holding = true
    if (i !== undefined && !paused && i !== current) display(i)
  }
  function resume() {
    holding = false
  }
  rows.forEach((row, i) => {
    row.onpointerenter = (e) => {
      if (e.pointerType === 'mouse') follow(i)
    }
    row.onpointerleave = resume
    row.onfocus = () => follow(i)
    row.onblur = resume
  })
  caption.onfocus = caption.onpointerenter = () => follow()
  caption.onblur = caption.onpointerleave = resume
  const observer = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting && cover.isConnected
    run()
  })
  document.addEventListener('visibilitychange', run)
  reduce.addEventListener('change', () => {
    paused = reduce.matches
    run()
  })
  display(0)
  return (active) => {
    holding = false
    last = 0
    inView = active
    if (active) observer.observe(cover)
    else observer.disconnect()
    run()
  }
}
