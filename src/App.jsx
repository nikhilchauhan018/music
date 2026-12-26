import { useEffect, useRef, useState } from 'react'
import { playlists } from './playlists.js'

export default function App() {
  const [pl, setPl] = useState(null)
  const [i, setI] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [err, setErr] = useState('')
  const audio = useRef(null), canvas = useRef(null), ctx = useRef(null)

  // Awaaz ko live padh kar bars banata hai
  useEffect(() => {
    if (!pl || !audio.current) return
    if (!ctx.current) {
      const ac = new (window.AudioContext || window.webkitAudioContext)()
      const an = ac.createAnalyser(); an.fftSize = 128
      ac.createMediaElementSource(audio.current).connect(an); an.connect(ac.destination)
      ctx.current = { ac, an }
    }
    const { an } = ctx.current, data = new Uint8Array(an.frequencyBinCount)
    let raf
    const draw = () => {
      const c = canvas.current; if (!c) return
      const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height)
      an.getByteFrequencyData(data)
      const n = 32, w = c.width / n
      let bass = 0
      for (let k = 0; k < 6; k++) bass += data[k]
      c.parentElement.style.setProperty('--beat', (bass / 6 / 255).toFixed(2))
      g.fillStyle = pl.color
      for (let k = 0; k < n; k++) {
        const h = Math.max(4, (data[k] / 255) * c.height)
        g.fillRect(k * w + 2, c.height - h, w - 4, h)
      }
      raf = requestAnimationFrame(draw)
    }
    draw()
    return () => cancelAnimationFrame(raf)
  }, [pl])

  const play = (n) => {
    setI((n + pl.songs.length) % pl.songs.length); setErr('')
  }
  useEffect(() => {
    if (!pl || !audio.current) return
    ctx.current?.ac.resume()
    audio.current.play().then(() => setPlaying(true)).catch(() => setPlaying(false))
  }, [pl, i])

  const toggle = () => {
    const a = audio.current; ctx.current?.ac.resume()
    a.paused ? a.play() : a.pause()
  }

  const song = pl?.songs[i]
  return (
    <>
      {!pl ? (
        <main className="home">
          <h1>Aaj mood kaisa hai?</h1>
          {playlists.map((p) => (
            <button key={p.id} className="card" style={{ background: p.color, color: p.bg }}
              onClick={() => { setPl(p); setI(0) }}>
              <b>{p.name}</b><span>{p.tag}</span>
            </button>
          ))}
        </main>
      ) : (
        <main className="player" style={{ '--c': pl.color, '--bg': pl.bg }}>
          <div className="shade" />
          <button className="back" onClick={() => setPl(null)}>← Moods</button>
          <div className="pulse" aria-hidden="true"><i /><i /><i /></div>
          <h2>{song.title}</h2>
          <p>{pl.name} playlist</p>
          {err && <p className="err">{err}</p>}
          <canvas ref={canvas} width="340" height="90" aria-hidden="true" />
          <div className="ctl">
            <button aria-label="Previous" onClick={() => play(i - 1)}>⏮</button>
            <button className="big" aria-label={playing ? 'Pause' : 'Play'} onClick={toggle}>{playing ? '⏸' : '▶'}</button>
            <button aria-label="Next" onClick={() => play(i + 1)}>⏭</button>
          </div>
          <ul>{pl.songs.map((s, k) => (
            <li key={k}><button aria-current={k === i} onClick={() => play(k)}>{s.title}</button></li>
          ))}</ul>
        </main>
      )}
      <audio ref={audio} src={song?.file} onEnded={() => pl && play(i + 1)}
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
        onError={() => setErr('Ye gaana nahi mila. File ka naam playlists.js se match karo.')} />
    </>
  )
}
