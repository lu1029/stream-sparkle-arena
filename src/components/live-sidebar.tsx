import { Link } from '@tanstack/react-router';
import { ChevronRight, Gamepad2, History, ListChecks, Monitor, Radio, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function LiveSidebar({ active }: { active: 'diagnostics' | 'panel' | 'studio' | 'games' | 'history' }) {
  return <aside className="sidebar">
    <Link className="brand" to="/" aria-label="LiveScope, início"><span className="brand-mark"><Radio size={23} /></span><span>live<span className="text-primary">scope</span><small>CONTROLE DE TRANSMISSÃO</small></span></Link>
    <div className="workspace-label">WORKSPACE <span>01</span></div>
    <div className="workspace"><span className="workspace-avatar">LB</span><div>Minha live infinita<small>TikTok LIVE</small></div><ChevronRight size={15} /></div>
    <div className="nav-label">TRANSMISSÃO</div>
    <Button asChild variant="ghost" className={`nav-item ${active === 'diagnostics' ? 'active' : ''}`} title="Diagnóstico"><Link to="/" aria-current={active === 'diagnostics' ? 'page' : undefined}><ListChecks /><span>Diagnóstico</span><span className="nav-count">4</span></Link></Button>
    <Button asChild variant="ghost" className={`nav-item ${active === 'panel' ? 'active' : ''}`} title="Painel 9:16"><Link to="/painel" aria-current={active === 'panel' ? 'page' : undefined}><Monitor /><span>Painel 9:16</span></Link></Button>
    <Button asChild variant="ghost" className={`nav-item ${active === 'studio' ? 'active' : ''}`} title="Estúdio ao vivo"><Link to="/ao-vivo" aria-current={active === 'studio' ? 'page' : undefined}><Sparkles /><span>Estúdio ao vivo</span></Link></Button>
    <Button asChild variant="ghost" className={`nav-item ${active === 'games' ? 'active' : ''}`} title="Jogos interativos"><Link to="/jogos" aria-current={active === 'games' ? 'page' : undefined}><Gamepad2 /><span>Jogos interativos</span></Link></Button>
    <Button asChild variant="ghost" className={`nav-item ${active === 'history' ? 'active' : ''}`} title="Histórico da live"><Link to="/historico" aria-current={active === 'history' ? 'page' : undefined}><History /><span>Histórico</span></Link></Button>
    <div className="sidebar-bottom"><span className="small-status"><span className="status-dot" /> Widgets originais</span><p>Links de overlay são privados.<br />Evite compartilhar esta tela.</p><div className="version">LIVESCOPE <span>v1.1</span></div></div>
  </aside>;
}