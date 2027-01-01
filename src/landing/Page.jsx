import {useEffect, useState} from 'react'
import {destination} from './report'
import {Brand} from './Artwork'
import {BrandGlyph} from './BrandGlyph'
import {Icon} from './PanelIcon'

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
