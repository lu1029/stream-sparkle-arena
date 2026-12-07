import { Clock3, Gem, Gift, ShieldCheck, Swords, Trophy, Users } from "lucide-react";
import { activeClubs, clubRanking, type ClubContestant, type ClubBattleState } from "@/lib/games/club-battle";
import type { LiveFormat } from "@/lib/games/presentation";

export function ClubCrest({ club, large = false }: { club: Pick<ClubContestant, "name" | "abbr" | "primary" | "secondary">; large?: boolean }) {
  return <svg viewBox="0 0 64 72" className={`club-crest ${large ? "is-large" : ""}`} role="img" aria-label={`Escudo ${club.name}`}>
    <path d="M32 3 57 12v23c0 17-11 28-25 34C18 63 7 52 7 35V12Z" fill={club.primary} stroke={club.secondary} strokeWidth="3" />
    <path d="M9 28h46v12H9z" fill={club.secondary} opacity=".88" />
    <path d="M32 4v64" stroke={club.secondary} strokeWidth="2" opacity=".35" />
    <text x="32" y="39" textAnchor="middle" fill={club.primary === "#f8fafc" ? "#171717" : club.secondary} fontSize={club.abbr.length > 3 ? 11 : 14} fontWeight="950" fontFamily="sans-serif">{club.abbr}</text>
  </svg>;
}

const clock = (seconds: number) => `${Math.floor(seconds / 60).toString().padStart(2, "0")}:${Math.floor(seconds % 60).toString().padStart(2, "0")}`;

export function ClubBattleGame({ s, format = "pc" }: { s: ClubBattleState; format?: LiveFormat }) {
  const alive = activeClubs(s);
  const ranked = clubRanking(s);
  const scoreOf = (club: ClubContestant) => s.stage === "tiebreak" && s.tiePoolIds.includes(club.id) ? club.tieScore : club.roundScore;
  const highest = Math.max(1, ...alive.map(scoreOf));
  const lowest = Math.min(...alive.map(scoreOf));
  const champion = s.clubs.find(club => club.name === s.winner);
  const tieNames = s.clubs.filter(club => s.tiePoolIds.includes(club.id) && !club.eliminated).map(club => club.name);
  return <div className={`club-battle format-${format}`}>
    <div className="club-stadium-lines" aria-hidden="true" />
    <header className="club-header">
      <div><span><Swords size={13} /> ELIMINATÓRIA AO VIVO</span><h2>BATALHA DE CLUBES</h2><small><Gem size={12} /> 1 DIAMANTE = {s.config.pointsPerDiamond} PONTO{s.config.pointsPerDiamond > 1 ? "S" : ""}</small></div>
      <div className={`club-clock stage-${s.stage}`}><small>{s.stage === "tiebreak" ? `DESEMPATE ${s.tieRound}` : s.stage === "elimination" ? "ELIMINAÇÃO" : `RODADA ${s.round}`}</small><b>{s.stage === "elimination" ? "SAIU!" : clock(s.remaining)}</b><span>{alive.length} clubes na disputa</span></div>
      <div className="club-rule"><ShieldCheck /><b>O ÚLTIMO SAI</b><span>Empatou? O chat decide no mata-mata.</span></div>
    </header>

    {s.stage === "tiebreak" && <div className="club-tie-banner"><Swords /><div><b>MATA-MATA RELÂMPAGO</b><span>{tieNames.join(" · ")}</span></div><strong>{s.tieTarget} {s.tieTarget === 1 ? "VAGA" : "VAGAS"}</strong></div>}

    <section className={`club-arena-grid ${alive.length > 12 ? "is-crowded" : ""}`} aria-label="Clubes participantes">
      {alive.map((club, index) => {
        const score = scoreOf(club);
        const inTie = s.stage !== "tiebreak" || s.tiePoolIds.includes(club.id);
        const danger = inTie && score === lowest && s.stage !== "elimination";
        const leaving = s.pendingElimination.includes(club.id);
        return <article key={club.id} className={`club-card ${danger ? "is-danger" : ""} ${!inTie ? "is-resting" : ""} ${leaving ? "is-leaving" : ""}`} style={{ "--club-color": club.primary } as React.CSSProperties}>
          <span className="club-position">{index + 1}º</span>
          <ClubCrest club={club} />
          <h3>{club.name}</h3>
          <strong><Gem /> {score.toLocaleString("pt-BR")}</strong>
          <div className="club-score-track"><i style={{ width: `${Math.max(2, score / highest * 100)}%` }} /></div>
          <small>TOTAL {club.total.toLocaleString("pt-BR")} · {club.roundsWon} {club.roundsWon === 1 ? "RODADA" : "RODADAS"}</small>
          {danger && <b className="club-danger-tag">NA ZONA DE ELIMINAÇÃO</b>}
          {!inTie && <b className="club-safe-tag">CLASSIFICADO NESTA ETAPA</b>}
          {leaving && <div className="club-eliminated-stamp">ELIMINADO</div>}
        </article>;
      })}
    </section>

    {s.lastGift && <div className="club-gift-pop" key={s.lastGift.id}><Gift /><b>@{s.lastGift.nickname}</b><span>{s.lastGift.diamonds} diamantes</span><strong>+{s.lastGift.points} · {s.lastGift.club}</strong></div>}

    <footer className="club-footer">
      <div className="club-live-ranking"><h3><Trophy /> CLASSIFICAÇÃO</h3>{ranked.filter(c => !c.eliminated).slice(0, 3).map((club, i) => <div key={club.id}><b>{i + 1}º</b><span>{club.name}</span><strong>{scoreOf(club)}</strong></div>)}</div>
      <div className="club-elimination-history"><h3><Users /> HISTÓRICO DE ELIMINADOS</h3><div>{s.eliminated.length ? s.eliminated.slice(-8).reverse().map(club => <span key={club.id}><b>{club.name}</b> · R{club.round} · {club.total} pts</span>) : <small>Nenhum clube eliminado. Apoie com o nome do time e envie presentes.</small>}</div></div>
      <div className="club-how"><Clock3 /><b>{s.config.roundSeconds}s</b><span>rodada principal</span><b>{s.config.tieBreakSeconds}s</b><span>desempate</span></div>
    </footer>

    {s.notice && s.phase !== "ended" && <div className="club-notice" key={s.effectId}>{s.notice}</div>}
    {s.phase === "ended" && champion && <div className="club-champion"><div className="club-champion-rays" /><Trophy /><small>CAMPEÃO DA BATALHA</small><ClubCrest club={champion} large /><h2>{champion.name}</h2><p><b>{champion.total.toLocaleString("pt-BR")}</b> pontos acumulados · <b>{champion.roundsWon}</b> rodadas vencidas</p><span>{s.eliminated.length} clubes eliminados · {s.round} rodadas</span></div>}
  </div>;
}
