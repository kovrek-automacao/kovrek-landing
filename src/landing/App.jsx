import {useState, useEffect} from 'react'
import {Artwork} from './Artwork'
import {Header} from './Navigation'
import {Overview} from './Overview'
import {Film, FAQ, Footer} from './Page'
import {Hero} from './Hero'
import {Showcase} from './Showcase'
import {AutomationLab} from './AutomationLab'
import {Method} from './Method'
import {LensShowcase} from './LensShowcase'
import {Contact} from './Contact'
import {useMotion} from './hooks'

export function App() {
  const motion = useMotion()
  const [step, setStep] = useState(null)
  const [preset, setPreset] = useState(null)
  // Only action names leave the component. No form values or analytics requests.
  useEffect(() => {
    const track = event => {
      const link = event.target.closest('a')
      if (!link) return
      let action
      if (link.id === 'whatsapp') action = 'abrir_resumo'
      else if (link.href.startsWith('https://wa.me/')) action = 'contato_direto'
      else if (link.hash === '#contato') action = link.closest('.lens-detail') ? 'contato_setor' : 'contato'
      if (action) window.dispatchEvent(new CustomEvent('maatup:acao', {detail:action}))
    }
    document.addEventListener('click',track)
    return () => document.removeEventListener('click',track)
  }, [])
  useEffect(() => {
    if (!motion) return
    let stop, cancelled = false
    import('./sequence').then(({sequence}) => {
      if (!cancelled) stop = sequence()
    }).catch(() => {}) // Scroll and controls work independently of choreography.
    return () => { cancelled = true; stop?.() }
  }, [motion])

  return <>
    <Artwork />
    <a href="#principal" className="skip">Pular para o conteúdo</a>
    <Header motion={motion} setStep={setStep} />
    <main id="principal">
      <Hero motion={motion} />
      <Showcase motion={motion} />
      <AutomationLab motion={motion} onContact={setPreset} />
      <Overview motion={motion} />
      <Film />
      <Method motion={motion} step={step} setStep={setStep} />
      <LensShowcase motion={motion} onContact={setPreset} />
      <FAQ />
      <Contact preset={preset} />
    </main>
    <Footer />
  </>
}
