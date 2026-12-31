import {useEffect, useLayoutEffect, useState} from 'react'

// Local art previews can explicitly opt into full motion on a workstation
// with reduced Windows effects. Never carry that override into the public site.
function previewMotion(readQuery=false) {
  if (!['localhost','127.0.0.1','[::1]'].includes(location.hostname)) return false
  const mode = readQuery && new URLSearchParams(location.search).get('motion')
  try {
    if (mode==='on') localStorage.setItem('maatup:preview-motion','on')
    if (mode==='system') localStorage.removeItem('maatup:preview-motion')
    return localStorage.getItem('maatup:preview-motion')==='on'
  } catch {
    return mode==='on'
  }
}

export function useMotion() {
  const [motion, setMotion] = useState(false)
  useLayoutEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const root = document.documentElement
    const stop = () => root.classList.remove('wave-intro')
    let preview = previewMotion(true)
    const sync = () => {
      const enabled = !media.matches || preview
      root.classList.toggle('motion', enabled)
      if (!enabled) stop()
      setMotion(enabled)
    }
    const changed = event => {
      if (event.key==='maatup:preview-motion') {
        preview = previewMotion()
        sync()
      }
    }
    if (preview || !media.matches) root.classList.add('wave-intro')
    sync()
    const last = document.querySelector('.wave-step:last-child')
    last?.addEventListener('animationend', stop, {once:true})
    const timer = setTimeout(stop, 4000)
    media.addEventListener('change', sync)
    window.addEventListener('pageshow', sync)
    window.addEventListener('storage', changed)
    return () => {
      last?.removeEventListener('animationend', stop)
      clearTimeout(timer)
      stop()
      root.classList.remove('motion')
      media.removeEventListener('change', sync)
      window.removeEventListener('pageshow', sync)
      window.removeEventListener('storage', changed)
    }
  }, [])
  return motion
}

// Measurements stay out of React state except when the current section changes.
export function useViewport(read) {
  useEffect(() => {
    let frame = 0
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(() => { frame = 0; read() })
    }
    const observer = new ResizeObserver(queue)
    observer.observe(document.body)
    window.addEventListener('scroll', queue, {passive:true})
    window.addEventListener('resize', queue)
    read()
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('scroll', queue)
      window.removeEventListener('resize', queue)
    }
  }, [read])
}

export function navigateGroup(event, selector, activate) {
  if (event.altKey || event.ctrlKey || event.metaKey) return
  const items = Array.from(event.currentTarget.querySelectorAll(selector))
  const i = items.indexOf(event.target)
  if (i < 0) return
  const n = items.length
  const forward = (i+1)%n
  const back = (i+n-1)%n
  const index = {ArrowRight:forward, ArrowDown:forward, ArrowLeft:back, ArrowUp:back, Home:0, End:n-1}[event.key]
  if (index === undefined) return
  event.preventDefault()
  const next = items[index]
  next.focus()
  if (activate) next.click()
}
