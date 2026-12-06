import { Crosshair, Gift, Navigation, Trophy } from "lucide-react";
import { miraRanking, type MiraState } from "@/lib/games/mira";
import type { LiveFormat } from "@/lib/games/presentation";

export function MiraGame({ s, format = "pc", transparent = false }: { s: MiraState; format?: LiveFormat; transparent?: boolean }) {
  const alive = s.players.filter(p => p.alive);
  const targetIndex = Math.max(0, alive.findIndex(p => p.id === s.targetId));
  const target = alive[targetIndex];
  const angle = targetIndex * (360 / Math.max(1, alive.length));
  return <div className={`mira-game format-${format} ${transparent ? "mira-transparent" : ""}`}>
    <header className="mira-header"><span><Crosshair /> PRO · AO VIVO</span><h2>NA MIRA</h2><small>A SETA MIRA O ÚLTIMO</small></header>
    <div className="mira-warning"><Gift /> TODO PRESENTE VAI PARA A MIRA! <b>{s.final ? 30 : 15}s</b> PARA PASSAR O PENÚLTIMO — ZEROU, SAIU!</div>
    <section className="mira-wheel" aria-label="Roda de eliminação">
      <div className="mira-orbit" />
      {alive.map((p, i) => {
        const a = i * (360 / Math.max(1, alive.length)) - 90;
        const x = 50 + Math.cos(a * Math.PI / 180) * 39;
        const y = 50 + Math.sin(a * Math.PI / 180) * 39;
        return <div key={p.id} className={`mira-shield ${p.id === s.targetId ? "is-target" : ""}`} style={{ left: `${x}%`, top: `${y}%` }}>
          {p.avatar ? <img src={p.avatar} alt="" /> : <span>{p.name.slice(0, 2).toUpperCase()}</span>}<b>{p.name}</b><small>{p.score}</small>
        </div>;
      })}
      <div className="mira-arrow" style={{ transform: `translate(-50%, -50%) rotate(${angle}deg)` }}><Navigation /></div>
      <div className="mira-target"><small>NA MIRA AGORA</small><strong>{target?.name ?? "AGUARDANDO"}</strong><b>{Math.ceil(s.remaining)}s</b><span>{target?.score ?? 0} moedas</span></div>
    </section>
    {s.effect && <div key={s.effectId} className="mira-effect">{s.effect}</div>}
    <section className="mira-donors"><h3><Trophy /> MAIORES DOADORES</h3>{s.donors.slice(0, 3).map((d, i) => <div key={d.user}><b>{i + 1}º</b><span>{d.nickname}</span><strong>{d.total}</strong></div>)}{s.donors.length === 0 && <small>Os presentes constroem o pódio.</small>}</section>
    <div className="mira-eliminated">{s.eliminated.slice(-4).map(name => <span key={name}>SAIU · {name}</span>)}</div>
    {s.phase === "ended" && <div className="match-result mira-result"><Trophy /><small>CAMPEÃO DA RODA</small><h2>{s.winner ?? "SEM VENCEDOR"}</h2><p>{s.donors[0] ? `Maior doador: ${s.donors[0].nickname} · ${s.donors[0].total} moedas` : "Rodada encerrada"}</p></div>}
  </div>;
}
