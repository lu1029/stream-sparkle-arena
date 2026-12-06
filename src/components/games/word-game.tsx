import { Clock3, Eye, Gift, MessageCircle, Sparkles, Trophy } from "lucide-react";
import { type WordState } from "@/lib/games/word";
import type { LiveFormat } from "@/lib/games/presentation";

const clock = (seconds: number) => `${Math.floor(seconds / 60).toString().padStart(2, "0")}:${Math.floor(seconds % 60).toString().padStart(2, "0")}`;
export function WordGame({ s, format = "pc" }: { s: WordState; format?: LiveFormat }) {
  const entry = s.bank[s.entryIndex] ?? s.bank[0];
  const best = s.guesses[0];
  return <div className={`word-game format-${format}`}>
    <header className="word-topbar"><span><Sparkles /> CONTEXTO</span><b>QUAL É A PALAVRA?</b><small>RODADA {s.round}</small></header>
    <section className="secret-card">
      <div className="secret-symbol">{s.winner ? entry?.answer.toUpperCase() : "?"}</div>
      <div className="secret-stats"><span><Clock3 />{clock(s.remaining)}</span><span><MessageCircle />{s.total} palpites</span><span><Eye />{s.viewers.length} jogadores</span></div>
      {s.hints.length > 0 && <div className="word-hints">{s.hints.map((hint, i) => <span key={hint}><Gift /> Dica {i + 1}: {hint}</span>)}</div>}
    </section>
    <section className="best-guess">
      <small>MELHOR PALPITE</small>
      {best ? <><div>{best.avatar ? <img src={best.avatar} alt="" /> : <span>{best.nickname.slice(0, 2).toUpperCase()}</span>}<strong>{best.word}</strong><b>#{best.distance}</b></div><p>@{best.nickname}</p></> : <p>Comente uma palavra para começar</p>}
    </section>
    <section className="guess-ranking">
      <h3>PALPITES MAIS PRÓXIMOS <span>1 = RESPOSTA</span></h3>
      {s.guesses.slice(0, format === "celular" ? 7 : 10).map((g, i) => <div className="guess-row" key={`${g.user}-${g.word}`}>
        <b>{i + 1}</b><span className="guess-word">{g.word}<small>@{g.nickname}</small></span>
        <div className="heat-track"><i style={{ width: `${Math.max(4, 100 - Math.min(96, g.distance / 5))}%` }} className={g.distance <= 10 ? "heat-hot" : g.distance <= 60 ? "heat-warm" : "heat-cold"} /></div>
        <strong>{g.distance}</strong>
      </div>)}
      {s.guesses.length === 0 && <div className="word-empty">O ranking aparece aqui em tempo real.</div>}
    </section>
    {s.phase === "ended" && <div className="word-result"><Trophy /><small>{s.winner ? "PALAVRA DESCOBERTA" : "TEMPO ESGOTADO"}</small><h2>{entry?.answer.toUpperCase()}</h2>{s.winner ? <p>{s.winner.nickname} acertou com {s.winner.word}!</p> : <p>Use “Nova palavra” para jogar outra rodada.</p>}<div className="confetti" aria-hidden="true">{Array.from({ length: 24 }, (_, i) => <i key={i} />)}</div></div>}
  </div>;
}
