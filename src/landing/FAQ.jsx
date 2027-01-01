import {useLayoutEffect, useRef, useState} from 'react'
import {categories} from '../data/faq'
import {Icon} from './PanelIcon'
import {navigateGroup} from './hooks'

const pageSize = 4
const all = categories.flatMap(category => category.items)
const normalize = text => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').trim()

function useFAQMotion(root) {
  useLayoutEffect(()=>{
    const section = root.current
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const forced = new URLSearchParams(location.search).get('motion') === 'on'
    let observer
    function show() {
      observer?.disconnect()
      section.classList.remove('zf-pending')
    }
    function sync() {
      const enabled = forced || !reduced.matches
      section.classList.toggle('zf-motion',enabled)
      if (!enabled) show()
    }
    sync()
    if (section.classList.contains('zf-motion') && window.IntersectionObserver) {
      section.classList.add('zf-pending')
      const threshold = Math.min(.3, innerHeight * .65 / section.offsetHeight)
      observer = new IntersectionObserver(([entry])=>{
        if (entry.isIntersecting && entry.intersectionRatio >= threshold) show()
      },{threshold})
      observer.observe(section)
    }
    section.addEventListener('focusin',show,{once:true})
    reduced.addEventListener('change',sync)
    return ()=>{
      show()
      section.removeEventListener('focusin',show)
      reduced.removeEventListener('change',sync)
    }
  },[root])
}

export function FAQ() {
  const root = useRef(null)
  const input = useRef(null)
  const results = useRef(null)
  const previousHeight = useRef(null)
  const [category,setCategory] = useState(0)
  const [query,setQuery] = useState('')
  const [page,setPage] = useState(0)
  const [open,setOpen] = useState(0)
  useFAQMotion(root)

  const term = normalize(query)
  const matches = term ? all.filter(pair => pair.some(text=>normalize(text).includes(term))) : categories[category].items
  const visible = matches.slice(page * pageSize, (page + 1) * pageSize)
  const pages = Math.ceil(matches.length / pageSize)

  function change(nextQuery, nextCategory = category, nextPage = 0) {
    previousHeight.current = results.current.getBoundingClientRect().height
    setCategory(nextCategory)
    setQuery(nextQuery)
    setPage(nextPage)
    setOpen(0)
  }

  // Measure only when replacing a list. Accordion height is handled by CSS.
  useLayoutEffect(()=>{
    const element = results.current
    const from = previousHeight.current
    previousHeight.current = null
    if (from == null || !root.current.classList.contains('zf-motion') || !element.animate) return
    const to = element.offsetHeight
    if (Math.abs(from-to) < 1) return
    const resize = element.animate({height:[from+'px',to+'px']},{duration:300,easing:'ease-out'})
    return ()=>resize.cancel()
  },[category,query,page])

  return <section id="faq" className="zf-section" aria-labelledby="zf-title" ref={root}>
    <div className="wrap zf-wrap">
      <div className="zf-heading zf-enter">
        <p className="zf-label"><span>02</span> · Dúvidas</p>
        <h2 id="zf-title">Principais <em>dúvidas</em></h2>
      </div>
      <div className="zf-search zf-enter" role="search" aria-label="Dúvidas">
        <Icon name="search"/>
        <input type="search" ref={input} value={query} aria-label="Buscar dúvida"
          aria-controls="zf-results" placeholder="Busque sua dúvida" onChange={e=>change(e.target.value)}/>
        {query && <button type="button" aria-label="Limpar busca" onClick={()=>{
          change('')
          input.current.focus()
        }}><Icon name="close"/></button>}
      </div>
      <div className="zf-groups zf-enter" role="group" aria-label="Categorias de dúvidas"
        onKeyDown={e=>navigateGroup(e,'button',false)}>
        {categories.map(({title,icon,items},index)=>
          <button type="button" className="zf-group" key={icon} aria-pressed={!term && category===index}
            aria-controls="zf-results" onClick={()=>change('',index)}>
            <span className="zf-icon"><Icon name={icon}/></span>
            <span>{title}<span className="zf-count">{items.length} perguntas</span></span>
          </button>)}
      </div>
      <div className="zf-enter zf-content">
        <div id="zf-results" ref={results}>
          <p className="zf-total" role="status" aria-live="polite" aria-atomic="true">
            {term ? matches.length + (matches.length===1 ? ' resultado' : ' resultados') : null}
          </p>
          {matches.length>0 && <div className="zf-list" key={category+'-'+page+'-'+visible[0][0]}
            onKeyDown={e=>navigateGroup(e,'button',false)}>
            {visible.map(([question,answer],index)=>{
              const id = 'zf-answer-'+all.indexOf(visible[index])
              const expanded = index===open
              return <div className="zf-item" key={question}>
                <h3><button type="button" className="zf-question" aria-expanded={expanded}
                  aria-controls={id} onClick={()=>setOpen(expanded ? -1 : index)}>
                  {question}<Icon name="chevron"/>
                </button></h3>
                <div className="zf-answer" id={id} aria-hidden={!expanded}>
                  <div><p>{answer}</p></div>
                </div>
              </div>
            })}
          </div>}
          {pages>1 && <div className="zf-pages" role="group" aria-label="Páginas de perguntas">
            {Array.from({length:pages},(_,i)=>
              <button type="button" key={i} aria-current={i===page ? 'page' : undefined}
                aria-label={'Página '+(i+1)} onClick={()=>{
                  if (page===i) return
                  change(query,category,i)
                  requestAnimationFrame(()=>results.current?.querySelector('.zf-question')?.focus())
                }}>{i+1}</button>)}
          </div>}
          <div className="zf-help">
            <p>{matches.length ? 'Não achou sua dúvida?' :
              'Nenhuma dúvida encontrada para "'+query.trim()+'". Fale com a MaatUp e conte o seu caso.'}</p>
            <a href="#contato">Falar com a MaatUp <Icon name="up"/></a>
          </div>
        </div>
      </div>
    </div>
  </section>
}
