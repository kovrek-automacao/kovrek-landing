import {useEffect, useLayoutEffect, useState} from 'react'

export function useMotion() {
  const [motion, setMotion] = useState(false)
  useLayoutEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setMotion(!media.matches && !navigator.connection?.saveData)
    sync()
    const root = document.documentElement
    if (!media.matches && !navigator.connection?.saveData) root.classList.add("wave-intro")
    const stop = () => root.classList.remove("wave-intro")
    const last = document.querySelector(".wave-step:last-child")
    last?.addEventListener("animationend", stop, {once:true})
    const timer = setTimeout(stop, 10000)
    media.addEventListener('change', sync)
    return () => {
      last?.removeEventListener("animationend", stop)
      clearTimeout(timer)
      stop()
      media.removeEventListener('change', sync)
    }
  }, [])
  useLayoutEffect(() => {
    const root = document.documentElement
    root.classList.remove('pre-hero')
    root.classList.toggle('motion', motion)
    if (!motion) {
      // A media query can change while the pointer is leaving a control.
      document.getAnimations().forEach(animation => animation.cancel())
    }
    return () => root.classList.remove('motion')
  }, [motion])
  return [motion, () => {
    document.documentElement.classList.remove("wave-intro")
    setMotion(value => !value)
  }]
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
