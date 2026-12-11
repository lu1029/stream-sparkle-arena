import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { AudioLines, ChevronLeft, ChevronRight, Gamepad2, Gift, History, House, ListChecks, MessageSquare, Monitor, Music2, Radio, Settings2, Sparkles, Trophy } from 'lucide-react';
import { Button } from '@/components/ui/button';
export type LiveSection = 'dashboard' | 'diagnostics' | 'panel' | 'studio' | 'games' | 'history' | 'chat' | 'gifts' | 'music' | 'settings' | 'ranking';
const items = [
  { key: 'dashboard', to: '/', label: 'Início', icon: House },
  { key: 'studio', to: '/ao-vivo', label: 'Central ao vivo', icon: Radio },
  { key: 'chat', to: '/chat', label: 'Chat unificado', icon: MessageSquare },
  { key: 'gifts', to: '/presentes', label: 'Presentes e alertas', icon: Gift },
  { key: 'music', to: '/musica', label: 'LB MUSIC', icon: Music2 },
  { key: 'games', to: '/jogos', label: 'Arena de jogos', icon: Gamepad2 },
  { key: 'panel', to: '/painel', label: 'Overlays e widgets', icon: Monitor },
  { key: 'ranking', to: '/live-ranking', label: 'Live Ranking', icon: Trophy },
  { key: 'history', to: '/historico', label: 'Histórico', icon: History },
  { key: 'diagnostics', to: '/diagnostico', label: 'Diagnóstico', icon: ListChecks },
  { key: 'settings', to: '/integracoes', label: 'Integrações', icon: Settings2 },
] as const;
export function LiveSidebar({ active }: { active: LiveSection }) {
  const [compact, setCompact] = useState(false);
  return <>
    <aside className={`sidebar scope-sidebar ${compact ? 'scope-compact' : ''}`}>
      <Link className="brand" to="/" aria-label="LiveScope, início"><span className="brand-mark"><Radio size={25} /></span><span className="brand-copy">live<span className="text-primary">scope</span><small>LIVE CONTROL / 2.0</small></span></Link>
      <Button variant="ghost" size="icon" className="scope-collapse" title={compact ? 'Expandir menu' : 'Recolher menu'} aria-label={compact ? 'Expandir menu' : 'Recolher menu'} onClick={() => setCompact(value => !value)}>{compact ? <ChevronRight /> : <ChevronLeft />}</Button>
      <div className="scope-workspace"><span className="workspace-avatar">LB</span><div>Minha transmissão<small>TikTok · Kick · Twitch</small></div></div>
      <div className="nav-label">SEU WORKSPACE</div>
      <nav aria-label="Navegação principal" className="scope-nav">{items.map(item => <Button key={item.key} asChild variant="ghost" className={`nav-item ${active === item.key ? 'active' : ''}`} title={item.label}><Link to={item.to} aria-current={active === item.key ? 'page' : undefined}><item.icon /><span>{item.label}</span>{item.key === 'music' && <small className="scope-soon">EM BREVE</small>}</Link></Button>)}</nav>
      <div className="scope-voice-link"><Button asChild variant="ghost" className="nav-item"><Link to="/ao-vivo"><AudioLines /><span>Voz gratuita & IA</span><Sparkles size={13} /></Link></Button></div>
      <div className="sidebar-bottom"><span className="small-status"><span className="status-dot" /> Widgets originais preservados</span><div className="version">LIVESCOPE <span>2.0</span></div></div>
    </aside>
    <nav className="scope-bottom-nav" aria-label="Navegação do celular">{items.filter(item => ['dashboard', 'chat', 'gifts', 'music', 'games'].includes(item.key)).map(item => <Button key={item.key} asChild variant="ghost"><Link to={item.to} className={active === item.key ? 'active' : ''} aria-current={active === item.key ? 'page' : undefined}><item.icon /><span>{item.key === 'gifts' ? 'Presentes' : item.key === 'music' ? 'Música' : item.key === 'games' ? 'Jogos' : item.label}</span></Link></Button>)}</nav>
  </>;
}
