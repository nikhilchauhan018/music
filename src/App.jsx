import { useEffect, useMemo, useRef, useState } from 'react'
import { playlists } from './playlists.js'

const ORDER_STORAGE_KEY = 'mood-music-playlist-orders'

function readSavedOrders() {
  try {
    const stored = localStorage.getItem(ORDER_STORAGE_KEY)
    const orders = stored ? JSON.parse(stored) : {}
    if (!orders || typeof orders !== 'object' || Array.isArray(orders)) {
      throw new Error('Saved playlist order has an invalid format')
    }
    return { orders, error: '' }
  } catch (error) {
    console.error('Could not load saved playlist order', error)
    return { orders: {}, error: 'Saved song order could not be loaded. You can still reorder songs.' }
  }
}

function getOrderedSongs(playlist, orders) {
  const savedIds = orders[playlist.id]
  if (!Array.isArray(savedIds)) return playlist.songs
  const songsById = new Map(playlist.songs.map((song) => [song.id, song]))
  const orderedSongs = savedIds.map((id) => songsById.get(id)).filter(Boolean)
  return [...orderedSongs, ...playlist.songs.filter((song) => !savedIds.includes(song.id))]
}

export default function App() {
  const [pl, setPl] = useState(null)
  const [i, setI] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [savedOrder, setSavedOrder] = useState(readSavedOrders)
  const [err, setErr] = useState(savedOrder.error)
  const [installPrompt, setInstallPrompt] = useState(null)
  const [installHint, setInstallHint] = useState('')
  const [isInstalled, setIsInstalled] = useState(false)
  const audio = useRef(null), canvas = useRef(null), ctx = useRef(null)
  const activeSong = useRef(null)
  const songs = useMemo(
    () => pl ? getOrderedSongs(pl, savedOrder.orders) : [],
    [pl, savedOrder.orders],
  )

  useEffect(() => {
    try {
      localStorage.setItem(ORDER_STORAGE_KEY, JSON.stringify(savedOrder.orders))
    } catch (error) {
      console.error('Could not save playlist order', error)
      setErr('Song order could not be saved on this device.')
    }
  }, [savedOrder.orders])

  useEffect(() => {
    setIsInstalled(window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true)
    const onBeforeInstall = (event) => {
      event.preventDefault()
      setInstallPrompt(event)
    }
    const onInstalled = () => {
      setIsInstalled(true)
      setInstallPrompt(null)
      setInstallHint('Mood Music phone mein add ho gaya.')
    }
    window.addEventListener('beforeinstallprompt', onBeforeInstall)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  useEffect(() => {
    const onPopState = (event) => {
      const playlistId = event.state?.moodMusicPlaylistId
      setPl(playlists.find((playlist) => playlist.id === playlistId) ?? null)
      setI(0)
      setErr('')
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  const installApp = async () => {
    if (!installPrompt) {
      const isAppleMobile = /iphone|ipad|ipod/i.test(navigator.userAgent)
      setInstallHint(isAppleMobile
        ? 'Safari mein Share button dabayein, phir “Add to Home Screen” chunein.'
        : 'Browser menu (⋮) kholein aur “Install app” ya “Add to Home screen” chunein.')
      return
    }
    try {
      await installPrompt.prompt()
      const choice = await installPrompt.userChoice
      setInstallPrompt(null)
      if (choice.outcome === 'accepted') setInstallHint('Mood Music phone mein add ho raha hai.')
    } catch (error) {
      console.error('Could not open the app install prompt', error)
      setInstallHint('Install prompt nahi khula. Browser menu se “Install app” chunein.')
    }
  }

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
    setI((n + songs.length) % songs.length); setErr('')
  }

  const openPlaylist = (playlist) => {
    window.history.pushState({ moodMusicPlaylistId: playlist.id }, '', window.location.href)
    setPl(playlist)
    setI(0)
    setErr('')
  }

  const goHome = () => {
    if (window.history.state?.moodMusicPlaylistId === pl?.id) {
      window.history.back()
      return
    }
    setPl(null)
    setI(0)
    setErr('')
  }

  const moveSong = (from, to) => {
    if (to < 0 || to >= songs.length) return
    const reordered = [...songs]
    const [movedSong] = reordered.splice(from, 1)
    reordered.splice(to, 0, movedSong)
    setSavedOrder((current) => ({
      orders: { ...current.orders, [pl.id]: reordered.map((song) => song.id) },
      error: '',
    }))
    if (i === from) setI(to)
    else if (from < i && to >= i) setI(i - 1)
    else if (from > i && to <= i) setI(i + 1)
    setErr('')
  }
  useEffect(() => {
    if (!pl || !songs.length || !audio.current) return
    ctx.current?.ac.resume()
    audio.current.play().then(() => setPlaying(true)).catch(() => setPlaying(false))
  }, [pl, i])

  const toggle = () => {
    const a = audio.current; ctx.current?.ac.resume()
    a.paused ? a.play() : a.pause()
  }

  const song = songs[i]
  useEffect(() => {
    activeSong.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [pl, i])

  return (
    <>
      {!pl ? (
        <main className="home">
          <button className="install-button" onClick={installApp}>
            {isInstalled ? '✓ Phone app' : '＋ Add to phone'}
          </button>
          {installHint && <p className="install-hint" aria-live="polite">{installHint}</p>}
          {err && <p className="err home-error" role="alert">{err}</p>}
          <h1>Aaj mood kaisa hai?</h1>
          <span className="signature">Nikhil</span>
          {playlists.map((p) => (
            <button key={p.id} className="card" style={{ background: p.color, color: p.bg }}
              onClick={() => openPlaylist(p)}>
              <b>{p.name}</b><span>{p.tag}</span>
            </button>
          ))}
        </main>
      ) : !song ? (
        <main className={`player player-${pl.id}`} style={{ '--c': pl.color, '--bg': pl.bg }}>
          <div className="shade" />
          <header className="player-header">
            <button className="back" onClick={goHome}>← Moods</button>
            <span className="signature">Nikhil</span>
          </header>
          <h2>Is playlist mein abhi gaane nahi hain</h2>
          <p role="status">Audio files add hone par yahan dikhengi.</p>
        </main>
      ) : (
        <main className={`player player-${pl.id}`} style={{ '--c': pl.color, '--bg': pl.bg }}>
          <div className="shade" />
          <header className="player-header">
            <button className="back" onClick={goHome}>← Moods</button>
            <span className="signature">Nikhil</span>
          </header>
          {pl.id === 'sad' ? (
            <svg className="mood-art sad-art" viewBox="0 0 360 220" role="img" aria-label="A person sitting quietly beside a rain-covered window at night">
              <defs>
                <linearGradient id="sad-night" x1="0" y1="0" x2="0" y2="1">
                  <stop stopColor="#17223a" />
                  <stop offset=".65" stopColor="#303b55" />
                  <stop offset="1" stopColor="#596174" />
                </linearGradient>
                <radialGradient id="sad-moon-glow">
                  <stop stopColor="#c7d8ed" stopOpacity=".42" />
                  <stop offset="1" stopColor="#a9bdd8" stopOpacity="0" />
                </radialGradient>
                <linearGradient id="sad-sweater" x1="0" y1="0" x2="1" y2="1">
                  <stop stopColor="#555d77" />
                  <stop offset="1" stopColor="#252c40" />
                </linearGradient>
                <clipPath id="sad-window">
                  <rect x="18" y="16" width="324" height="188" rx="30" />
                </clipPath>
              </defs>
              <g clipPath="url(#sad-window)">
                <rect x="18" y="16" width="324" height="188" fill="url(#sad-night)" />
                <circle cx="109" cy="70" r="58" fill="url(#sad-moon-glow)" />
                <path d="M44 118l24-23 19 16 28-33 29 37 24-23 35 29v46H44z" fill="#253149" opacity=".8" />
                <path d="M35 143h158v4H35zm77-107h4v112h-4z" fill="#9daac0" opacity=".44" />
                <path d="M39 93h150v3H39" fill="#9daac0" opacity=".34" />
                <circle cx="75" cy="68" r="2" fill="#d9e6f3" opacity=".8" />
                <circle cx="143" cy="56" r="1.5" fill="#d9e6f3" opacity=".7" />
                <circle cx="165" cy="113" r="2" fill="#d9e6f3" opacity=".55" />
                <path className="sad-rain-streak" d="M52 39l-8 26m31 16-7 22m37-61-8 28m34 19-8 26m43-68-8 25m-60 15-8 24" fill="none" stroke="#c7d9ed" strokeOpacity=".42" strokeWidth="2" strokeLinecap="round" />
                <path d="M173 204c2-32 13-49 36-57l20-7 21 8c25 8 37 27 40 56z" fill="url(#sad-sweater)" />
                <path d="M213 144c-8-15-13-27-12-43 1-22 14-37 32-37 18 0 31 14 31 34 0 16-8 30-20 39l-2 19-25 3z" fill="#b18f84" />
                <path d="M211 91c2-26 17-39 37-36 15 2 24 15 22 33-8-3-15-10-19-20-7 11-20 18-40 23z" fill="#202638" />
                <path d="M211 97c-7 1-10 8-7 15 3 6 8 7 14 5" fill="#b18f84" />
                <path d="M208 117q7 8 14 1" fill="none" stroke="#765e60" strokeWidth="2" strokeLinecap="round" />
                <path d="M228 111q7 4 13 0" fill="none" stroke="#765e60" strokeWidth="2" strokeLinecap="round" />
                <path d="M211 125c-13 2-22 10-29 22l-14 20 8 7 24-16 22-10z" fill="#b18f84" />
                <path d="M31 177h183v8H31z" fill="#b5a28d" opacity=".8" />
                <path d="M32 185h183v19H32z" fill="#25293a" opacity=".8" />
                <path d="M54 178h83" stroke="#ffe0a3" strokeOpacity=".44" strokeWidth="2" />
              </g>
              <rect x="18" y="16" width="324" height="188" rx="30" fill="none" stroke="#b8c8df" strokeOpacity=".23" strokeWidth="2" />
            </svg>
          ) : pl.id === 'trip' ? (
            <svg className="mood-art trip-art" viewBox="0 0 360 220" role="img" aria-label="A car driving along a scenic road at sunset">
              <defs>
                <linearGradient id="trip-sky" x1="0" y1="0" x2="0" y2="1">
                  <stop stopColor="#51324f" />
                  <stop offset=".7" stopColor="#dc806e" />
                  <stop offset="1" stopColor="#ffc477" />
                </linearGradient>
                <linearGradient id="trip-road" x1="0" y1="0" x2="0" y2="1">
                  <stop stopColor="#554154" />
                  <stop offset="1" stopColor="#171522" />
                </linearGradient>
                <radialGradient id="trip-sun-glow">
                  <stop stopColor="#ffe6a7" stopOpacity=".65" />
                  <stop offset="1" stopColor="#ffc477" stopOpacity="0" />
                </radialGradient>
              </defs>
              <rect x="18" y="16" width="324" height="188" rx="30" fill="url(#trip-sky)" />
              <circle className="trip-sun-glow" cx="180" cy="103" r="65" fill="url(#trip-sun-glow)" />
              <circle className="trip-sun" cx="180" cy="102" r="31" fill="#ffd994" />
              <path d="M18 126l56-38 38 27 44-47 46 51 42-34 66 42v42H18z" fill="#54364f" />
              <path d="M18 142l67-28 43 24 45-32 47 34 46-20 76 27v35H18z" fill="#35283f" />
              <path d="M18 157q65-29 129 0t128 0q35-16 67-5v52H18z" fill="#24343d" />
              <path d="M154 122h52l103 82H51z" fill="url(#trip-road)" />
              <path className="road-dashes" d="M180 126v8m0 12v10m0 15v13m0 15v6" fill="none" stroke="#ffd994" strokeWidth="3" strokeLinecap="round" />
              <path d="M104 171q3-14 18-17h24q11 3 15 17l-4 9h-50z" fill="#f4b56f" stroke="#ffe3ad" strokeWidth="2" />
              <path d="M124 157h20l8 11h-36z" fill="#7fc2d1" />
              <circle cx="119" cy="180" r="5" fill="#171522" stroke="#f9dca9" strokeWidth="2" />
              <circle cx="149" cy="180" r="5" fill="#171522" stroke="#f9dca9" strokeWidth="2" />
              <path d="M24 52h4m-2-2v4M326 67h4m-2-2v4M64 76h4m-2-2v4" stroke="#ffe7c6" strokeOpacity=".8" strokeWidth="2" strokeLinecap="round" />
            </svg>
          ) : (
          <svg className="couple-art mood-art" viewBox="0 0 360 220" role="img" aria-label="A girl and a boy looking at each other with a heart between them">
            <defs>
              <linearGradient id="left-clothes" x1="0" y1="0" x2="1" y2="1">
                <stop stopColor="#f08cb5" />
                <stop offset="1" stopColor="#9b5caa" />
              </linearGradient>
              <linearGradient id="right-clothes" x1="0" y1="0" x2="1" y2="1">
                <stop stopColor="#70c5d7" />
                <stop offset="1" stopColor="#5274b8" />
              </linearGradient>
              <linearGradient id="heart-fill" x1="0" y1="0" x2="1" y2="1">
                <stop stopColor="#ff9eb5" />
                <stop offset="1" stopColor="#ff547e" />
              </linearGradient>
            </defs>
            <ellipse cx="180" cy="197" rx="130" ry="12" fill="#050a1880" />
            <path d="M35 196c4-39 30-59 67-59s63 20 67 59v8H35z" fill="url(#left-clothes)" />
            <path d="M191 196c4-39 30-59 67-59s63 20 67 59v8H191z" fill="url(#right-clothes)" />
            <path d="M91 111v34c0 13 22 19 33 0v-34" fill="#d99475" />
            <path d="M236 111v34c0 13 22 19 33 0v-34" fill="#c78368" />
            <path d="M71 76c0-29 19-48 45-48 25 0 44 20 44 47v18c0 28-19 47-44 47-26 0-45-20-45-47z" fill="#21192b" />
            <path d="M81 78c0-22 15-38 35-38 18 0 32 14 32 34v15c-8-6-13-15-15-24-10 13-26 20-52 21z" fill="#302036" />
            <path d="M148 75c9 8 12 19 10 30-2 12-10 20-21 21l-7-10 5-13-8-5 9-5 1-14z" fill="#e8ad8c" />
            <path d="M111 142c-22 0-39-18-39-42V76c8 0 17-2 26-6 10 12 23 18 42 18v12c0 24-11 42-29 42z" fill="#edb795" />
            <path d="M140 95l8 4-8 4" fill="none" stroke="#a9655e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M127 85h7" stroke="#38242a" strokeWidth="3" strokeLinecap="round" />
            <path d="M92 59c5-16 18-25 33-24 19 1 31 14 32 32-9-3-17-9-21-18-10 11-25 17-44 18z" fill="#21192b" />
            <path d="M86 59c-13 12-19 31-15 49l-12-8c-8-24-2-51 17-67 8-7 18-11 28-12-11 10-16 22-18 38z" fill="#21192b" />
            <path d="M77 126c-9-11-10-27-3-39 8 9 18 14 29 16-4 12-13 20-26 23z" fill="#21192b" />
            <path d="M219 76c0-29 19-48 45-48 25 0 44 20 44 47v18c0 28-19 47-44 47-26 0-45-20-45-47z" fill="#302036" />
            <path d="M288 78c0-22-15-38-35-38-18 0-32 14-32 34v15c8-6 13-15 15-24 10 13 26 20 52 21z" fill="#3a2937" />
            <path d="M221 75c-9 8-12 19-10 30 2 12 10 20 21 21l7-10-5-13 8-5-9-5-1-14z" fill="#d89979" />
            <path d="M258 142c22 0 39-18 39-42V76c-8 0-17-2-26-6-10 12-23 18-42 18v12c0 24 11 42 29 42z" fill="#e4ab88" />
            <path d="M229 95l-8 4 8 4" fill="none" stroke="#a9655e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M239 85h-7" stroke="#38242a" strokeWidth="3" strokeLinecap="round" />
            <path d="M231 59c-5-16-18-25-33-24-19 1-31 14-32 32 9-3 17-9 21-18 10 11 25 17 44 18z" fill="#302036" />
            <path d="M276 59c13 12 19 31 15 49l12-8c8-24 2-51-17-67-8-7-18-11-28-12 11 10 16 22 18 38z" fill="#302036" />
            <path d="M285 126c9-11 10-27 3-39-8 9-18 14-29 16 4 12 13 20 26 23z" fill="#302036" />
            <path className="love-heart" d="M180 83c-5-9-19-7-19 5 0 11 19 23 19 23s19-12 19-23c0-12-14-14-19-5z" fill="url(#heart-fill)" />
            <path d="M171 87c2-3 6-3 8-1" fill="none" stroke="#fff4f7" strokeWidth="2" strokeLinecap="round" />
            <circle className="sparkle sparkle-one" cx="178" cy="58" r="2.5" fill="#ffe0e8" />
            <circle className="sparkle sparkle-two" cx="145" cy="102" r="2" fill="#ffd1df" />
            <circle className="sparkle sparkle-three" cx="214" cy="102" r="2" fill="#ffd1df" />
            <path d="M76 165c11-9 24-13 39-13s28 4 39 13" fill="none" stroke="#ffc0d4" strokeOpacity=".65" strokeWidth="3" strokeLinecap="round" />
            <path d="M206 165c11-9 24-13 39-13s28 4 39 13" fill="none" stroke="#a7e7f0" strokeOpacity=".65" strokeWidth="3" strokeLinecap="round" />
          </svg>
          )}
          <h2>{song.title}</h2>
          <p>{pl.name} playlist</p>
          {err && <p className="err">{err}</p>}
          <canvas ref={canvas} width="340" height="90" aria-hidden="true" />
          <div className="ctl">
            <button aria-label="Previous" onClick={() => play(i - 1)}>⏮</button>
            <button className="big" aria-label={playing ? 'Pause' : 'Play'} onClick={toggle}>{playing ? '⏸' : '▶'}</button>
            <button aria-label="Next" onClick={() => play(i + 1)}>⏭</button>
          </div>
          <section className="song-list" aria-label={`${pl.name} songs`}>
            <h3>Up next</h3>
            <ul>{songs.map((s, k) => (
              <li key={s.id}>
                <button className="song-select" ref={k === i ? activeSong : null} aria-current={k === i} onClick={() => play(k)}>{s.title}</button>
                <span className="reorder-controls">
                  <button className="reorder-button" aria-label={`Move ${s.title} up`} disabled={k === 0} onClick={() => moveSong(k, k - 1)}>↑</button>
                  <button className="reorder-button" aria-label={`Move ${s.title} down`} disabled={k === songs.length - 1} onClick={() => moveSong(k, k + 1)}>↓</button>
                </span>
              </li>
            ))}</ul>
          </section>
        </main>
      )}
      <audio ref={audio} src={song?.file} onEnded={() => pl && play(i + 1)}
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
        onError={() => setErr(`“${song?.title ?? 'Song'}” play nahi ho saka. Koi aur gaana try karein.`)} />
    </>
  )
}
