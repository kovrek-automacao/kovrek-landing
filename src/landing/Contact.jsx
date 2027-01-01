import {Fragment, useEffect, useLayoutEffect, useRef, useState} from 'react'
import {Icon} from './PanelIcon'
import {collect, destination, download, report, sendReport, summary, validate} from './report'

const steps = ['O desafio','Sua rotina','A conversa','Seu resumo']
const options = [
  ['repeat','Repetir tarefas'], ['chat','Cobrar respostas'],
  ['search','Procurar dados'], ['clock','Esperar aprovação']
]

function Check({choice = true}) {
  return <svg aria-hidden="true" className={choice ? 'check' : undefined} viewBox="0 0 24 24">
    <path d="m5 12 5 5L20 6" pathLength="1" />
  </svg>
}

function Review({data, locked, onEdit}) {
  return <div id="resumo">{summary(data).map((group, i) => <section key={steps[i]}>
    <div className="summary-head">
      <strong>{steps[i]}</strong>
      <button type="button" aria-label={'Editar — '+steps[i]} disabled={locked} onClick={() => onEdit(i)}>Editar</button>
    </div>
    {group.length ? <dl>{group.map(([label, value]) => <Fragment key={label}>
      <dt>{label}</dt><dd>{value}</dd>
    </Fragment>)}</dl> : <p>Sem informações adicionais.</p>}
  </section>)}</div>
}

function Direct({target}) {
  if (!target?.href) return null
  return <a className="line" href={target.href} target="_blank" rel="noopener noreferrer"><Icon name="chat" />{target.label}<Icon name="up" /></a>
}

function Notice({target, last, data}) {
  if (target?.endpoint) return <>Ao enviar, você compartilha o relato e seu contato com a MaatUp por e-mail e WhatsApp para conversarmos sobre sua demanda.</>
  if (target?.href?.startsWith('https://wa.me/')) {
    if (!last) return 'Ao final, você pode revisar, baixar ou abrir o resumo no WhatsApp.'
    const link = target.href+'?text='+encodeURIComponent(report(data))
    const fits = link.length <= 1900
    return <>
      {fits ? 'Ao abrir, o texto vai para o WhatsApp e pode ficar no histórico do navegador. Confira e toque em enviar na conversa.' : 'Seu resumo é longo. Use “Copiar resumo” abaixo e cole na conversa do WhatsApp.'}
      <a className="cta" id="whatsapp" href={fits ? link : target.href} target="_blank" rel="noopener noreferrer">
        {fits?'Abrir resumo no WhatsApp':'Abrir WhatsApp'} <Icon name="up" />
      </a>
    </>
  }
  if (target?.href) return last
    ? <>Copie o resumo e cole na conversa para enviá-lo.<br /><Direct target={target} /></>
    : <>A conversa é aberta em outro aplicativo. Ao final, você pode copiar o resumo.</>
  return last ? 'O envio direto está indisponível. Copie ou baixe o resumo para guardar suas respostas.'
    : 'O envio direto está indisponível. Você pode baixar ou copiar o resumo ao final.'
}

export function Contact({preset}) {
  const [target, setTarget] = useState(null)
  const [fields, setFields] = useState({canal:'E-mail'})
  const [choices, setChoices] = useState([])
  const [step, setStep] = useState(0)
  const [slide, setSlide] = useState(null)
  const [editing, setEditing] = useState(false)
  const [error, setError] = useState(null)
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const form = useRef(null)
  const changed = useRef(false)
  const editedProblem = useRef(false)
  const [suggestion,setSuggestion] = useState(null)
  const submission = useRef(null)
  const request = useRef(null)
  const locked = sent || busy
  const last = step === steps.length-1
  const online = !!target?.endpoint
  const mail = fields.canal === 'E-mail'
  const data = collect(fields, choices, online)
  const showNotice = !sent && (last || (!online && step === 0))

  useLayoutEffect(() => {
    setTarget(destination(window.contatoMaatUp))
    return () => request.current?.abort()
  }, [])

  useLayoutEffect(() => {
    if (!preset || request.current || sent) return
    // Preserva o relato digitado mesmo quando o visitante troca de demonstração.
    const {dor = '', ...sector} = preset
    const next = editedProblem.current ? sector : {...sector, dor}
    if (changed.current) setSuggestion(next)
    else setFields(old => ({...old, ...next}))
    setStep(0)
    setSlide(null)
    setEditing(false)
    setError(null)
    setStatus('')
  }, [preset, sent])

  useLayoutEffect(() => {
    if (!slide) return
    const el = form.current
    el.querySelector('.scene:not([hidden]) h3').focus({preventScroll:true})
    const rect = el.getBoundingClientRect()
    const inset = document.querySelector('header').offsetHeight+16
    if (rect.top < inset || rect.top > innerHeight*.25 || rect.bottom > innerHeight && rect.top > inset)
      window.scrollBy(0, rect.top-inset)
  }, [step, slide])

  function clear() {
    setError(null)
    setStatus('')
  }
  function go(index, edit = false) {
    clear()
    setSuggestion(null)
    setEditing(edit)
    setSlide(index < step ? '-16px' : '16px')
    setStep(index)
  }
  function choose(label) {
    clear()
    setChoices(choices.includes(label) ? choices.filter(s => s !== label) : [...choices, label])
  }
  function message(id) {
    return error?.[0] === id ? <p id="aviso" role="alert">{error[1]}</p> : null
  }
  function bind(id) {
    function update(event) {
      clear()
      if (id === 'ramo' || id === 'area') changed.current = true
      if (id === 'dor') editedProblem.current = true
      const value = event.currentTarget.value
      setFields(old => ({...old, [id]:value, ...(id === 'canal' ? {resposta:''} : {})}))
    }
    return {
      id, value:fields[id] ?? '', onChange:update, onInput:id === 'dor' ? update : undefined,
      'aria-invalid':error?.[0] === id || undefined,
      'aria-errormessage':error?.[0] === id ? 'aviso' : undefined
    }
  }

  async function submit(event) {
    event.preventDefault()
    if (locked || request.current) return
    const problem = validate(step, data, form.current)
    if (problem) {
      setError(problem)
      form.current.elements[problem[0]].focus()
      return
    }
    if (!last) return go(editing ? 3 : step+1)
    if (!online) return
    setBusy(true)
    setStatus('Enviando para a MaatUp…')
    const controller = new AbortController()
    request.current = controller
    const timer = setTimeout(() => controller.abort(), 20000)
    try {
      const snapshot = JSON.stringify(data)
      if (submission.current?.snapshot !== snapshot)
        submission.current = {id:crypto.randomUUID(), snapshot}
      const reply = await sendReport(target.endpoint, data, submission.current.id, controller.signal)
      setSent(!!reply.sent)
      setStatus(reply.message)
    } catch {
      setStatus('Não conseguimos confirmar o envio. Suas respostas continuam aqui. Tente novamente ou baixe o resumo.')
    } finally {
      clearTimeout(timer)
      request.current = null
      setBusy(false)
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(report(data))
      setStatus('Resumo copiado.')
    } catch {
      setStatus('O navegador bloqueou a cópia. Selecione o texto ou baixe o resumo.')
    }
  }
  function save() {
    download(report(data))
    if (!online) setStatus('Download solicitado. Confira os arquivos do navegador.')
  }

  return <section id="contato">
    <div className="wrap block contact">
      <div>
        <p className="eyeline"><span>03</span> Seu desafio</p>
        <h2>Por onde <em>começamos?</em></h2>
        <p>{target?.href ? 'Fale diretamente com a MaatUp ou monte um resumo da sua rotina em quatro etapas.' : 'Conte um caso da sua rotina. No final, revise as respostas e guarde o resumo.'}</p>
        <Direct target={target} />
        <p className="price"><Icon name="paper"/>Valor sob consulta</p>
        <p>O orçamento depende das etapas, regras e exceções do seu processo.</p>
      </div>
      <form ref={form} className="form" aria-label="Mapeamento da sua rotina" method="post"
        noValidate hidden={!target} onSubmit={submit} aria-busy={busy} style={{'--slide':slide}}>
        <div className="map-head">
          <small id="passo" aria-live="polite">0{step+1} / 04 · {steps[step]}</small>
          <div className="route" aria-hidden="true">
            {steps.map((name,i) => <i key={name} className={i < step ? 'done' : i === step ? 'now' : ''}><Check choice={false} /></i>)}
          </div>
        </div>
        <div className={slide ? 'scene arrive' : 'scene'} hidden={step !== 0}>
          <h3 tabIndex="-1" aria-describedby="passo">O que mais toma <em>seu tempo?</em></h3>
          <p id="orientacao">Marque o que atrasa seu dia ou escreva do seu jeito.</p>
          {suggestion && <div className="suggestion">
            <p>Você já editou seu ramo ou área. Quer usar os dados do exemplo de {suggestion.ramo}?</p>
            <button type="button" onClick={()=>{changed.current=false;setFields(old=>({...old,...suggestion}));setSuggestion(null)}}>Usar exemplo</button>
            <button type="button" onClick={()=>setSuggestion(null)}>Manter meus dados</button>
          </div>}
          {data.ramo && <p id="preselection">Ramo selecionado — {data.ramo}. Você pode alterar na próxima etapa.</p>}
          <div className="choices" role="group" aria-label="O que atrasa sua rotina">
            {options.map(([icon, label]) => <button key={label} type="button" aria-pressed={choices.includes(label)}
              onClick={() => choose(label)}>
              <Icon name={icon} /><Check />{label}
            </button>)}
          </div>
          <label htmlFor="dor">Onde a tarefa costuma travar?</label>
          <div className="report-field"><Icon name="chat"/><textarea {...bind('dor')} rows="3" aria-describedby="orientacao cuidado" placeholder="Na minha rotina, preciso…"></textarea></div>
          {message('dor')}
          <p className="hint" id="cuidado">Evite nomes de clientes e dados sensíveis.</p>
        </div>
        <div className={slide ? 'scene arrive' : 'scene'} hidden={step !== 1}>
          <h3 tabIndex="-1" aria-describedby="passo">Onde isso <em>acontece?</em></h3>
          <p>Se você trabalha por conta própria, vale contar o que faz e pular o nome da empresa.</p>
          <label htmlFor="empresa">Empresa <span>(opcional)</span></label>
          <textarea {...bind('empresa')} autoComplete="organization" rows="1" placeholder="Empresa"></textarea>
          <label htmlFor="ramo">Qual é o seu ramo de atividade?</label>
          <input {...bind('ramo')} placeholder="Ex. comércio ou saúde" required />
          {message('ramo')}
          <label htmlFor="area">Qual área ou parte do trabalho tem esse atraso?</label>
          <textarea {...bind('area')} rows="1" placeholder="Ex. compras ou atendimento" required></textarea>
          {message('area')}
          <label htmlFor="frequencia">Com que frequência? <span>(opcional)</span></label>
          <select {...bind('frequencia')}>
           <option value="">Escolha uma opção</option>
           <option>Várias vezes por dia</option><option>Todos os dias</option>
           <option>Toda semana</option><option>Todo mês</option><option>De vez em quando</option>
          </select>
        </div>
        <div className={slide ? 'scene arrive' : 'scene'} hidden={step !== 2}>
          <h3 tabIndex="-1" aria-describedby="passo">O que você quer <em>mudar?</em></h3>
          <p>Pense no que faria diferença amanhã. Pode ser ter menos retrabalho ou saber quem precisa responder.</p>
          <label htmlFor="objetivo">O que facilitaria seu dia? <span>(opcional)</span></label>
          <textarea {...bind('objetivo')} rows="2" placeholder="Seria ótimo se…"></textarea>
          <label htmlFor="duvidas">O que gostaria de perguntar? <span>(opcional)</span></label>
          <textarea {...bind('duvidas')} rows="2" placeholder="Tenho dúvidas sobre…"></textarea>
          <div id="retorno-cliente" hidden={!online}>
           <label htmlFor="nome">Como podemos chamar você?</label>
           <input {...bind('nome')} autoComplete="given-name" placeholder="Seu nome" required={online} />
          {message('nome')}
           <label htmlFor="canal">Como podemos falar com você?</label>
           <select {...bind('canal')}><option>E-mail</option><option>WhatsApp</option></select>
           <label htmlFor="resposta">{mail ? 'Seu e-mail' : 'Seu WhatsApp com DDD'}</label>
           <input {...bind('resposta')} type={mail ? 'email' : 'tel'} autoComplete={mail ? 'email' : 'tel'} required={online} />
          {message('resposta')}
          </div>
        </div>
        <div className={slide ? 'scene arrive' : 'scene'} hidden={step !== 3}>
          <h3 tabIndex="-1" aria-describedby="passo">É isso <em>mesmo?</em></h3>
          <p>Confira seu relato. Você pode voltar a qualquer parte para ajustar o que quiser.</p>
          {last && <Review data={data} locked={locked} onEdit={i => go(i, true)} />}
        </div>
        <p id="destino" className="hint" hidden={!showNotice}><Notice data={data} last={last} target={target} /></p>
        <div className="contact-actions">
          <button type="button" id="voltar" hidden={!step || editing} disabled={locked} onClick={() => go(step-1)}>Voltar</button>
          <button type="button" id="copiar" hidden={!last || online} onClick={copy}>Copiar resumo</button>
          <button type="button" id="baixar" hidden={!last} onClick={save}>Baixar resumo</button>
          <button type="submit" className="pill primary" id="avancar" disabled={locked}
            hidden={last && !online} aria-describedby={showNotice ? 'destino' : undefined}>
            <span>{last ? 'Enviar' : step === 2 || editing ? 'Revisar' : 'Continuar'}</span><Icon name="arrow" />
          </button>
        </div>
        <p role="status">{status}</p>
      </form>
      <noscript>Ative o JavaScript para preparar o resumo.</noscript>
    </div>
  </section>
}
