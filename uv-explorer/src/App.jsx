import { useEffect, useMemo, useRef, useState } from 'react'
import { ARCMIN, CELL, DURATION, P, colour, createSim, longAt, phaseOf, shortAt, stateAt } from './uvsim.js'

const N = P.n
const HALF = 100 // uv panel shows +/- this many cells

/** Paint a square crop of an N x N array, centred, one canvas pixel per cell. */
function paint(canvas, size, rgbAt) {
  const ctx = canvas.getContext('2d'), img = ctx.createImageData(size, size), o = (N - size) / 2
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const c = rgbAt(x + o, y + o), k = 4 * (y * size + x)
    img.data[k] = c[0]; img.data[k + 1] = c[1]; img.data[k + 2] = c[2]; img.data[k + 3] = 255
  }
  ctx.putImageData(img, 0, 0)
}

const angle = (arcmin) => (arcmin < 2 ? `${Math.round(arcmin * 60)}″` : `${arcmin.toFixed(arcmin < 10 ? 1 : 0)}′`)
const lam = (v) => `${Math.round(v).toLocaleString('en-GB')} λ`

const PIX = (P.fovDeg * 60) / N // arcminutes per image pixel
const OFFSET = { step: PIX, x: 'Offset (arcmin)', y: 'Offset (arcmin)' }
const SKY_AXES = { ...OFFSET, ticks: [-20, 0, 20] }
const BEAM_AXES = { ...OFFSET, ticks: [-5, 0, 5] }
const UV_AXES = { step: CELL / 1000, x: 'u (kλ)', y: 'v (kλ)', ticks: [-4, 0, 4] }

function Panel({ title, note, size, axes, canvasRef, children }) {
  // Zero sits at the centre of pixel size/2, hence the half-pixel shift.
  const at = (v) => `${((v / axes.step + size / 2 + 0.5) / size) * 100}%`
  const text = (v) => String(v).replace('-', '−')
  return (
    <figure>
      <figcaption><b>{title}</b> <span>{note || '\u00a0'}</span></figcaption>
      <div className="frame">
        <span className="yname">{axes.y}</span>
        <div className="yticks" aria-hidden="true">{axes.ticks.map((v) => <span key={v} style={{ bottom: `calc(${at(v)} - ${100 / size}%)` }}>{text(v)}</span>)}</div>
        <div className="plot"><canvas ref={canvasRef} width={size} height={size} role="img" aria-label={note ? `${title}: ${note}` : title} />{children}</div>
        <div className="xticks" aria-hidden="true">{axes.ticks.map((v) => <span key={v} style={{ left: at(v) }}>{text(v)}</span>)}</div>
        <span className="xname">{axes.x}</span>
      </div>
    </figure>
  )
}

export default function App({ saved }) {
  const sim = useMemo(createSim, [])
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const [t, setT] = useState(saved.t ?? 0)
  const [manual, setManual] = useState(saved.manual ?? null) // slider values once the viewer takes over
  const [playing, setPlaying] = useState(saved.playing ?? !still)
  const sky = useRef(), uv = useRef(), beam = useRef(), image = useRef()

  const { s, l } = manual ?? stateAt(t)
  const lo = shortAt(s), hi = longAt(l)
  const [head, text] = P.captions[phaseOf(s, l)]

  useEffect(() => { window.claude?.hot?.snapshot(() => ({ t, manual, playing })) }, [t, manual, playing])

  useEffect(() => {
    if (!playing) return
    let last = performance.now(), id
    const tick = (now) => {
      // Cap the step so a hidden tab does not jump ahead when it returns.
      const dt = Math.min(now - last, 100) / 1000
      last = now
      setT((v) => (v + dt) % DURATION)
      id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [playing])

  useEffect(() => paint(sky.current, N, (x, y) => colour(sim.sky[y * N + x])), [sim])

  useEffect(() => {
    const out = sim.observe(lo, hi)
    paint(image.current, N, (x, y) => colour(out.image[y * N + x]))
    paint(beam.current, P.beamZoomPx, (x, y) => colour(out.beam[y * N + x]))
    paint(uv.current, 2 * HALF, (x, y) => {
      const i = ((y + N / 2) % N) * N + ((x + N / 2) % N) // display order -> FFT order
      if (!sim.cov[i]) return [27, 27, 29]
      return sim.radius[i] >= lo && sim.radius[i] <= hi ? [226, 226, 220] : [58, 58, 62]
    })
  }, [sim, lo, hi])

  const take = (next) => { setPlaying(false); setManual({ s, l, ...next }) }
  const toggle = () => { if (!playing) setManual(null); setPlaying(!playing) }
  const small = Math.max(lo, sim.shortest), large = Math.min(hi, sim.longest)
  const ring = (r) => (r / CELL / HALF) * 50

  return (
    <main>
      <header>
        <h1>What short and long baselines show you</h1>
      </header>
      <section className="grid">
        <Panel title="Sky" note="simulated galaxy" size={N} axes={SKY_AXES} canvasRef={sky} />
        <Panel title="uv coverage" size={2 * HALF} axes={UV_AXES} canvasRef={uv}>
          <svg viewBox="-50.25 -50.25 100 100" aria-hidden="true">
            {s > 0 && <circle r={ring(lo)} />}
            {l > 0 && <circle r={ring(hi)} />}
          </svg>
        </Panel>
        <Panel title="Dirty beam" note={`centre, ${N / P.beamZoomPx}× zoom`} size={P.beamZoomPx} axes={BEAM_AXES} canvasRef={beam} />
        <Panel title="Dirty image" note="what you recover" size={N} axes={SKY_AXES} canvasRef={image} />
        <div className="bar">
          <i style={{ background: `linear-gradient(90deg, ${Array.from({ length: 41 }, (_, k) => `rgb(${colour(Math.sign(k - 20) * ((k - 20) / 20) ** 2)})`)})` }} />
          <p><span>−1</span><span>−0.25</span><span>0</span><span>0.25</span><span>1</span></p>
          <p className="unit">Brightness: same scale in every image, beam peak = 1</p>
        </div>
      </section>
      <section className="side">
        <div className="caption"><h2>{head}</h2><p>{text}</p></div>
        <div className="play">
          <button id="play" onClick={toggle}>{playing ? 'Pause' : 'Play'}</button>
          <input id="time" type="range" aria-label="Animation time" min="0" max={DURATION - 0.01} step="0.01" value={t}
            onChange={(e) => { setPlaying(false); setManual(null); setT(+e.target.value) }} />
        </div>
        <label htmlFor="short"><span>Shortest baseline used</span><output>{lam(small)}</output></label>
        <input id="short" type="range" min="0" max="1" step="0.005" value={s} onChange={(e) => take({ s: +e.target.value })} />
        <label htmlFor="long"><span>Longest baseline used</span><output>{lam(large)}</output></label>
        <input id="long" className="flip" type="range" min="0" max="1" step="0.005" value={1 - l} onChange={(e) => take({ l: 1 - e.target.value })} />
        <button id="reset" className="quiet" onClick={() => take({ s: 0, l: 0 })}>Use all baselines</button>
        <dl>
          <div><dt>Finest detail</dt><dd>{angle(ARCMIN / large)}</dd><dd>about 1 / longest</dd></div>
          <div><dt>Largest structure</dt><dd>{angle(ARCMIN / small)}</dd><dd>about 1 / shortest</dd></div>
        </dl>
        <p className="foot">Simulated data: an invented 24-antenna array tracking for 12 hours over a 1° field.</p>
      </section>
    </main>
  )
}
