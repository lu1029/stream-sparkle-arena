import { Flag, Rocket, Trophy } from 'lucide-react';
import { OBSTACLES, ranking, type RaceState, type Runner } from '@/lib/games/race';

const Face = ({ r, big }: { r: Runner; big?: boolean }) => <span className={`runner-avatar ${big ? 'big' : ''}`}>{r.avatar ? <img src={r.avatar} alt="" /> : r.nickname.slice(0, 2).toUpperCase()}</span>;

export function RaceTrack({ s }: { s: RaceState }) {
  const rank = ranking(s); const t = s.elapsed;
  return <div className="race-wrap">
    <div className="race-hud"><span>⏱ {t.toFixed(1)}s</span><span>{s.runners.length}/{s.maxRunners} corredores</span></div>
    <div className="race-scene"><div className="race-track">
      {Array.from({ length: s.lanes }, (_, i) => <div key={i} className="lane" />)}
      <div className="start-line" /><div className="finish-line"><Flag size={18} /></div>
      {OBSTACLES.map((o, i) => <span key={i} className="obstacle" style={{ left: `${4 + o.at * 88}%`, top: `${((o.lane % s.lanes) + 0.5) / s.lanes * 100}%` }} />)}
      {s.runners.map(r => <div key={r.user} className={`runner ${t < r.jumpUntil ? 'jumping' : ''} ${t < r.turboUntil ? 'turbo' : t < r.boostUntil ? 'boost' : ''}`} style={{ left: `${4 + r.progress * 88}%`, top: `${(r.lane + 0.5) / s.lanes * 100}%`, ['--c' as string]: r.color }}>
        <Face r={r} />{t < r.turboUntil && <Rocket size={12} className="turbo-ic" />}<small>{r.nickname}</small>
      </div>)}
    </div></div>
    <ol className="race-rank">{rank.slice(0, 6).map((r, i) => <li key={r.user}><b>{i + 1}</b><span>{r.nickname}</span><em>{r.finishedAt !== null ? `${r.finishedAt.toFixed(1)}s` : `${Math.round(r.progress * 100)}%`}</em></li>)}</ol>
    {s.phase === 'ended' && <div className="podium">{[1, 0, 2].map(i => { const r = rank[i]; return r ? <div key={i} className={`podium-step step-${i + 1}`}><Face r={r} big /><strong>{r.nickname}</strong><small>{r.finishedAt?.toFixed(1)}s</small><div>{i === 0 ? <Trophy size={20} /> : i + 1}</div></div> : null; })}</div>}
  </div>;
}
