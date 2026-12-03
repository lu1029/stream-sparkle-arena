import { Shield, Swords, Zap } from 'lucide-react';
import { BATTLE_HP, type BattleState, type Team } from '@/lib/games/battle';

const label: Record<Team, string> = { azul: 'TIME AZUL', vermelho: 'TIME VERMELHO' };

function Side({ s, team }: { s: BattleState; team: Team }) {
  const players = s.players.filter(p => p.team === team);
  const hp = s.hp[team]; const hit = s.fx.slice(-1)[0];
  const underAttack = !!hit && hit.team !== team && hit.kind !== 'defender';
  return <div className={`arena-side side-${team} ${underAttack ? 'is-hit' : ''} ${s.winner === team ? 'is-winner' : ''}`}>
    <div className="arena-head"><strong>{label[team]}</strong><span>{players.length} jogadores</span></div>
    <div className="hp-bar"><i style={{ width: `${(hp / BATTLE_HP) * 100}%` }} /><b>{hp}</b></div>
    {s.shield[team] > 0 && <div className="shield-chip"><Shield size={14} /> escudo {s.shield[team]}</div>}
    <div className={`champion champion-${team}`} key={underAttack ? hit.id : 'idle'}><span className="champ-core" /><span className="champ-ring" /></div>
    <div className="squad">{players.slice(0, 18).map(p => <span key={p.user} className="squad-member" title={p.nickname}>{p.avatar ? <img src={p.avatar} alt="" /> : p.nickname.slice(0, 2).toUpperCase()}</span>)}{players.length > 18 && <span className="squad-member">+{players.length - 18}</span>}</div>
  </div>;
}

export function BattleArena({ s }: { s: BattleState }) {
  const top = [...s.players].sort((x, y) => y.score - x.score).slice(0, 3);
  return <div className="battle-arena">
    <Side s={s} team="azul" />
    <div className="arena-center"><Swords size={34} /><span>VS</span>
      <div className="fx-stream">{s.fx.slice(-6).map(f => <div key={f.id} className={`fx-shot shot-${f.team} shot-${f.kind}`}>{f.kind === 'especial' ? <Zap size={14} /> : f.kind === 'defender' ? <Shield size={14} /> : <Swords size={14} />}<span>{f.user}</span></div>)}</div>
    </div>
    <Side s={s} team="vermelho" />
    {s.winner && <div className="arena-winner"><small>VENCEDOR</small><strong className={`win-${s.winner}`}>{label[s.winner]}</strong>{top[0] && <span>MVP: {top[0].nickname} · {top[0].score} de dano</span>}</div>}
  </div>;
}
