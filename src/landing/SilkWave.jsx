import {useEffect, useRef, useState} from 'react'

const poster = 'assets/s02-silk-wave-poster.webp'

export function SilkWave({motion, running}) {
  const video = useRef(null)
  const [started, setStarted] = useState(false)
  const [failed, setFailed] = useState(false)

  // Load only on first view. Keep the playhead when scrolling out and back.
  useEffect(()=>{
    if (!motion || failed) return
    if (!started && running) {
      setStarted(true)
      return
    }
    const player = video.current
    if (!player) return
    if (!running) {
      player.pause()
      return
    }
    player.play().catch(error=>{
      if (error.name !== 'AbortError' && video.current === player) setFailed(true)
    })
  },[motion, running, started, failed])

  if (!motion || !started || failed) {
    return <img className="flow-silk" src={poster} loading="lazy" alt=""/>
  }
  return <video ref={video} className="flow-silk" aria-hidden="true" autoPlay={running}
    muted loop playsInline preload="auto" poster={poster}
    onError={e=>{if (e.target===video.current) setFailed(true)}}>
    <source src="assets/s02-silk-wave.mp4" type="video/mp4"/>
    <source src="assets/s02-silk-wave.webm" type="video/webm" onError={()=>setFailed(true)}/>
  </video>
}
