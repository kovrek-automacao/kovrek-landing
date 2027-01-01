import {gsap} from 'gsap'
import {SplitText} from 'gsap/SplitText'

gsap.registerPlugin(SplitText)

// React Bits: only the masked word rise and the top-hinged paper fold.
// Keep the rendered keyword outside both animation targets.
function reveal(copy) {
  const line = copy.querySelector('.wave-rise')
  const letters = copy.querySelectorAll('.fold-text-piece')
  const split = SplitText.create(line, {type:'words', mask:'words', tag:'span', aria:'none'})
  const timeline = gsap.timeline({onComplete:reset})
  timeline.fromTo(split.words, {opacity:0, y:14}, {
    opacity:1, y:0, duration:.9, stagger:{each:.045, from:'start'}, ease:'power3.out'
  })
  timeline.fromTo(letters, {rotationX:-60, opacity:0, '--fold-crease':.3}, {
    rotationX:0, opacity:1, '--fold-crease':0, duration:.6, stagger:.04, ease:'power3.out'
  })
  function reset() {
    split.revert()
    letters.forEach(letter=>letter.removeAttribute('style'))
  }
  return () => {
    timeline.kill()
    reset()
  }
}

export function startHeroTitle(copy) {
  const root = document.documentElement
  const media = matchMedia('(prefers-reduced-motion: reduce)')
  const force = new URLSearchParams(location.search).get('motion') === 'on'
  const pairs = copy.querySelectorAll('.wave-changes > span')
  let index=0, timer, stop, disposed=false
  function sync() {
    clearInterval(timer)
    if (media.matches && !force) {
      stop?.()
      root.classList.remove('title-pending')
      return
    }
    timer=setInterval(()=>{
      if (document.hidden) return
      pairs[index].setAttribute('aria-hidden','true')
      index=(index+1)%pairs.length
      pairs[index].setAttribute('aria-hidden','false')
    },3200)
  }
  sync()
  media.addEventListener('change',sync)
  document.fonts.ready.then(()=>{
    if (disposed || !root.classList.contains('title-pending')) return
    try {
      stop = reveal(copy)
    } finally {
      root.classList.remove('title-pending')
    }
  })
  return () => {
    disposed=true
    stop?.()
    clearInterval(timer)
    media.removeEventListener('change',sync)
  }
}
