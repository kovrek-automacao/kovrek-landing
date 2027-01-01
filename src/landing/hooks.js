import {useEffect, useLayoutEffect, useState} from 'react'

export function useMotion() {
  const [motion, setMotion] = useState(false)
  useLayoutEffect(() => {
    // The ordinary URL always animates. Only the explicit system view
    // follows device changes, without persisting a choice across visits.
    const system = new URLSearchParams(location.search).get('motion') === 'system'
    const media = system ? matchMedia('(prefers-reduced-motion: reduce)') : null
    const root = document.documentElement
    const stop = () => root.classList.remove('wave-intro')
    const sync = () => {
      const enabled = !media?.matches
      root.classList.toggle('motion', enabled)
      if (!enabled) stop()
      setMotion(enabled)
    }
    if (!media?.matches) root.classList.add('wave-intro')
    sync()
    const last = document.querySelector('.wave-step:last-child')
    last?.addEventListener('animationend', stop, {once:true})
    const timer = setTimeout(stop, 4000)
    media?.addEventListener('change', sync)
    window.addEventListener('pageshow', sync)
    return () => {
      last?.removeEventListener('animationend', stop)
      clearTimeout(timer)
      stop()
      root.classList.remove('motion')
      media?.removeEventListener('change', sync)
      window.removeEventListener('pageshow', sync)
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
