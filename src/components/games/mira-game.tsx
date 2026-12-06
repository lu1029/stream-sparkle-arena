import { Crosshair, Gem, Gift, Trophy } from "lucide-react";
import { type MiraState } from "@/lib/games/mira";
import { norm } from "@/lib/games/gifts";
import type { LiveFormat } from "@/lib/games/presentation";

const CLUB_STYLE: Record<string, { bg: string; stripe: string; fg: string; abbr: string }> = {
  flamengo: { bg: "#c8102e", stripe: "#111827", fg: "#ffffff", abbr: "CRF" },
  corinthians: { bg: "#111827", stripe: "#ffffff", fg: "#ffffff", abbr: "SCCP" },
  palmeiras: { bg: "#006437", stripe: "#ffffff", fg: "#ffffff", abbr: "SEP" },
  saopaulo: { bg: "#ffffff", stripe: "#dc2626", fg: "#111827", abbr: "SPFC" },
  vasco: { bg: "#111827", stripe: "#ffffff", fg: "#dc2626", abbr: "CRVG" },
  gremio: { bg: "#0d80bf", stripe: "#111827", fg: "#ffffff", abbr: "GFPA" },
  inter: { bg: "#c8102e", stripe: "#ffffff", fg: "#ffffff", abbr: "SCI" },
  cruzeiro: { bg: "#003da5", stripe: "#ffffff", fg: "#ffffff", abbr: "CEC" },
  botafogo: { bg: "#111827", stripe: "#ffffff", fg: "#ffffff", abbr: "BFR" },
  fluminense: { bg: "#7f1d1d", stripe: "#15803d", fg: "#ffffff", abbr: "FFC" },
  bahia: { bg: "#1d4ed8", stripe: "#dc2626", fg: "#ffffff", abbr: "ECB" },
  fortaleza: { bg: "#1e3a8a", stripe: "#dc2626", fg: "#ffffff", abbr: "FEC" },
};

function ClubCrest({ name, avatar, large = false }: { name: string; avatar?: string; large?: boolean }) {
  if (avatar) return <img src={avatar} alt={name} className={large ? "mira-crest-img lg" : "mira-crest-img"} />;
  const key = norm(name).replace(/\s+/g, "");
  const c = CLUB_STYLE[key] ?? { bg: "#1e293b", stripe: "#f59e0b", fg: "#ffffff", abbr: name.slice(0, 3).toUpperCase() };
  return (
    <svg viewBox="0 0 48 54" className={large ? "mira-crest-svg lg" : "mira-crest-svg"} aria-hidden="true">
      <path d="M24 3 L43 10 V27 C43 39 34 47 24 51 C14 47 5 39 5 27 V10 Z" fill={c.bg} stroke="#f8fafc" strokeWidth="2.5" />
      <path d="M7 22 H41 V30 H7 Z" fill={c.stripe} opacity="0.9" />
      <text x="24" y="29" textAnchor="middle" fill={c.fg} fontSize="10" fontWeight="900" fontFamily="sans-serif">{c.abbr}</text>
    </svg>
  );
}

export function MiraGame({ s, format = "pc", transparent = false }: { s: MiraState; format?: LiveFormat; transparent?: boolean }) {
  const alive = s.players.filter(p => p.alive);
  const targetIndex = Math.max(0, alive.findIndex(p => p.id === s.targetId));
  const target = alive[targetIndex];
  const angle = targetIndex * (360 / Math.max(1, alive.length));
  const escaped = s.effect === "ESCAPOU!";
  return <div className={`mira-game format-${format} ${transparent ? "mira-transparent" : ""}`}>
    <header className="mira-header"><span><Crosshair size={13} /> PRO · NOVO</span><h2>NA MIRA</h2><small>A SETA MIRA O ÚLTIMO</small></header>
    <div className="mira-warning"><Gift size={15} /> TODO PRESENTE VAI PARA A MIRA! <b>{s.final ? 30 : 15} s</b> para passar o penúltimo — zerou, saiu!</div>
    <section className="mira-wheel" aria-label="Roda de eliminação">
      <div className="mira-orbit" />
      {alive.map((p, i) => {
        const a = i * (360 / Math.max(1, alive.length)) - 90;
        const x = 50 + Math.cos(a * Math.PI / 180) * 41;
        const y = 50 + Math.sin(a * Math.PI / 180) * 41;
        return <div key={p.id} className={`mira-shield ${p.id === s.targetId ? "is-target" : ""}`} style={{ left: `${x}%`, top: `${y}%` }}>
          <ClubCrest name={p.name} {...(p.avatar ? { avatar: p.avatar } : {})} />
          <b>{p.name}</b>
          <small><Gem size={10} /> {p.score}</small>
        </div>;
      })}
      <div className="mira-arrow-wrap" style={{ transform: `translate(-50%, -50%) rotate(${angle}deg)` }}>
        <div className="mira-golden-arrow" />
      </div>
      <div className="mira-target">
        {target && <ClubCrest name={target.name} {...(target.avatar ? { avatar: target.avatar } : {})} large />}
        <strong>{target?.name ?? "AGUARDANDO"}</strong>
        <b>{Math.ceil(s.remaining)}s</b>
        <span><Gem size={11} /> {target?.score ?? 0}</span>
      </div>
    </section>
    {s.lastGift && <div key={s.lastGift.id} className="mira-gift-toast">
      <Gift size={14} /> <b>@{s.lastGift.nickname}</b> <strong>+{s.lastGift.amount}</strong> <span>para {s.lastGift.target.toUpperCase()}</span>
    </div>}
    {s.effect && <div key={s.effectId} className={`mira-effect ${escaped ? "is-escaped" : ""}`}>
      {s.effect}
      {escaped && <div className="confetti" aria-hidden="true">{Array.from({ length: 18 }, (_, i) => <i key={i} />)}</div>}
    </div>}
    <section className="mira-donors"><h3><Trophy size={13} /> MAIORES DOADORES</h3>{s.donors.slice(0, 3).map((d, i) => <div key={d.user}><b>{i + 1}º</b><span>@{d.nickname}</span><strong>💎 {d.total}</strong></div>)}{s.donors.length === 0 && <small>Os presentes constroem o pódio.</small>}</section>
    {s.eliminated.length > 0 && <div className="mira-eliminated">{s.eliminated.slice(-4).map(name => <span key={name}>💥 {name}</span>)}</div>}
    {s.phase === "ended" && <div className="match-result mira-result"><Trophy /><small>CAMPEÃO DA RODA</small><h2>{s.winner ?? "SEM VENCEDOR"}</h2><p>{s.donors[0] ? `Maior doador: ${s.donors[0].nickname} · ${s.donors[0].total} moedas` : "Rodada encerrada"}</p></div>}
  </div>;
}
