import { Clock3, Gift, Lightbulb, MessageCircle, Trophy, Users } from "lucide-react";
import { type WordState } from "@/lib/games/word";
import type { LiveFormat } from "@/lib/games/presentation";

const clock = (seconds: number) => `${Math.floor(seconds / 60).toString().padStart(2, "0")}:${Math.floor(seconds % 60).toString().padStart(2, "0")}`;
export function WordGame({ s, format = "pc" }: { s: WordState; format?: LiveFormat }) {
  const entry = s.bank[s.entryIndex] ?? s.bank[0];
  const best = s.guesses[0];
  const heatClass = (d: number) => (d <= 10 ? "heat-hot" : d <= 60 ? "heat-warm" : "heat-cold");
  return <div className={`word-game format-${format}`}>
    <div className="word-bg-letters" aria-hidden="true">A B C D E F G H I J K L M N O P Q R S T U V W X Y Z</div>
    <header className="word-topbar">
      <span className="word-round-pill">#{s.round}</span>
      <div className="word-secret-box">{s.winner ? entry?.answer.toUpperCase() : "?"}</div>
      <div className="word-status-pills">
        <span className="word-clock-pill"><Clock3 size={14} /> {clock(s.remaining)}</span>
        <span><MessageCircle size={14} /> {s.total}</span>
        <span><Users size={14} /> {s.viewers.length}</span>
      </div>
    </header>
    {s.hints.length > 0 && <div className="word-hints">{s.hints.map((hint, i) => <span key={hint}><Gift size={12} /> Dica {i + 1}: {hint}</span>)}</div>}
    <section className="best-guess">
      {best ? (
        <div className="best-guess-row">
          <div className="best-guess-avatar">{best.avatar ? <img src={best.avatar} alt="" /> : <span>{best.nickname.slice(0, 2).toUpperCase()}</span>}</div>
          <div className="best-guess-meta">
            <small>MELHOR PALPITE</small>
            <strong>{best.isHint && <Lightbulb size={15} className="hint-bulb" />} {best.word}</strong>
            <span>@{best.nickname}</span>
          </div>
          <b className="best-guess-dist">{best.distance}</b>
        </div>
      ) : (
        <p className="best-guess-empty">Comente uma palavra no chat para descobrir a resposta secreta</p>
      )}
    </section>
    <section className="guess-ranking">
      {s.guesses.slice(0, format === "celular" ? 8 : 11).map((g) => <div className="guess-row" key={`${g.user}-${g.word}`}>
        <div className="heat-bar-bg">
          <i style={{ width: `${Math.max(10, 100 - Math.min(90, g.distance / 5))}%` }} className={heatClass(g.distance)} />
        </div>
        <span className="guess-word">
          {g.isHint && <Lightbulb size={13} className="hint-bulb" />}
          <b>{g.word}</b>
          <small>@{g.nickname}</small>
        </span>
        <strong className={`guess-num ${heatClass(g.distance)}`}>{g.distance}</strong>
      </div>)}
      {s.guesses.length === 0 && <div className="word-empty">O ranking aparece aqui em tempo real.</div>}
    </section>
    <footer className="word-footer">
      <span>💬 ➡ 🔤 Comentário vira palpite</span>
      <span>🎁 ➡ 💡 Presente libera dica</span>
    </footer>
    {s.phase === "ended" && <div className="word-result"><Trophy /><small>{s.winner ? "PALAVRA DESCOBERTA" : "TEMPO ESGOTADO"}</small><h2>{entry?.answer.toUpperCase()}</h2>{s.winner ? <p>{s.winner.nickname} acertou com {s.winner.word}!</p> : <p>Use “Nova palavra” para jogar outra rodada.</p>}<div className="confetti" aria-hidden="true">{Array.from({ length: 24 }, (_, i) => <i key={i} />)}</div></div>}
  </div>;
}
