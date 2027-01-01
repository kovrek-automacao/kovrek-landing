import {useEffect, useState} from 'react'
import {destination} from './report'
import {Brand} from './Artwork'
import {BrandGlyph} from './BrandGlyph'
import {Icon} from './PanelIcon'

import {navigateGroup} from './hooks'

export function FAQ() {
  const [index,setIndex] = useState(0)
  return (
    <section id="faq"><div className="wrap block answers">
     <div><p className="eyeline"><span>02</span> Dúvidas</p><h2>E no <em>meu caso?</em></h2><a className="line" href="#contato">Contar meu caso <Icon name="up" /></a><div className="fan" aria-hidden="true">{Array.from({length:12},(_,i)=><i key={i} style={{"--n":i,"--bend":index}} />)}</div></div>
     <div className="questions" onToggle={e=>{if(e.target.open)setIndex(Array.from(e.currentTarget.children).indexOf(e.target))}} onKeyDown={event => navigateGroup(event, 'summary', false)}><details open>
        <summary><b>01</b><span>Trabalho em outro setor. Posso contratar?</span><Icon name="chevron" /></summary>
        <div><p>Sim. A MaatUp atende <strong>pessoas físicas e jurídicas de qualquer setor.</strong> Você pode trabalhar por conta própria ou em equipe. O que importa é entender onde a sua rotina trava.</p></div>
       </details>
       <details>
        <summary><b>02</b><span>Como saber o que vale a pena automatizar?</span><Icon name="chevron" /></summary>
        <div><p>Procure uma tarefa que se repete e toma tempo. Por exemplo, se você confere os mesmos dados a cada pedido, uma automação pode apontar o que falta antes de você começar a análise.</p></div>
       </details>
       <details>
        <summary><b>03</b><span>Preciso ter o processo mapeado?</span><Icon name="chevron" /></summary>
        <div><p>Basta contar um caso recente. O que chegou até você? O que fez em seguida? Onde precisou esperar ou refazer algo? A partir desse relato, mapeamos as etapas com você.</p></div>
       </details>
       <details>
        <summary><b>04</b><span>Quais decisões ficam comigo?</span><Icon name="chevron" /></summary>
        <div><p>Você define o que exige sua aprovação. A ferramenta pode, por exemplo, reunir os dados de uma proposta e deixar a decisão de enviá-la com você.</p></div>
       </details>
       <details>
        <summary><b>05</b><span>Quanto custa uma automação?</span><Icon name="chevron" /></summary>
        <div><p>O valor é sob consulta. Primeiro entendemos a sua demanda. Depois, preparamos o orçamento conforme as etapas, as regras e as exceções do seu processo.</p></div>
       </details>
       </div>
    </div></section>
  )
}

function footerChannels({whatsapp, email, phone} = {}) {
  const number = (phone || '').replace(/[ ().-]/g, '')
  return [
    {field:'whatsapp', label:'WhatsApp', icon:'chat', href:destination({whatsapp}).href},
    {field:'email', label:'E-mail', icon:'mail', href:destination({email}).href},
    {field:'phone', label:'Telefone', icon:'phone', href:/^\+?\d{10,15}$/.test(number) && 'tel:'+number}
  ].filter(channel => channel.href)
}

export function Footer() {
  const [channels,setChannels] = useState([])
  useEffect(()=>setChannels(footerChannels(window.contatoMaatUp)),[])

  return <footer className="site-footer">
    <div className="footer-surface"><div className="wrap">
      <div className="footer-call">
        <div>
          <p className="footer-index"><span>04</span> Vamos conversar</p>
          <h2>Automação sob medida para tirar os gargalos da sua operação.</h2>
        </div>
        <a className="footer-cta" href="#contato">Conversar <BrandGlyph name="arrow" /></a>
      </div>
      <div className="footer-groups">
        <div>
          <h3>Navegação</h3>
          <ul className="footer-pages">
            <li><a href="#inicio">Início</a></li>
            <li><a href="#automacoes">Automações</a></li>
            <li><a href="#solucoes">Soluções</a></li>
            <li><a href="#setores">Setores</a></li>
            <li><a href="#faq">Dúvidas</a></li>
            <li><a href="#contato">Contato</a></li>
          </ul>
        </div>
        <div>
          <h3>Setores</h3>
          <ul>
            <li><a href="#setores"><Icon name="clinic" />Clínicas</a></li>
            <li><a href="#setores"><Icon name="solar" />Energia solar</a></li>
            <li><a href="#setores"><Icon name="house" />Imobiliárias</a></li>
          </ul>
        </div>
        {channels.length > 0 && <div>
          <h3>Fale com a gente</h3>
          <ul className="footer-channels">
            {channels.map(({field, label, icon, href}) =>
              <li key={field}>
                <a className="footer-pill" data-fill={field} href={href}
                   target={field === 'whatsapp' ? '_blank' : undefined} rel="noopener noreferrer">
                  {label} <Icon name={icon} />
                </a>
              </li>
            )}
          </ul>
        </div>}
      </div>
      <div className="footer-signature"><Brand inverse /></div>
      <div className="footer-base">
        <small>© 2027 MaatUp. Todos os direitos reservados.</small>
        <a className="footer-pill" href="#inicio">Voltar ao início <Icon name="up" /></a>
      </div>
    </div></div>
  </footer>
}
