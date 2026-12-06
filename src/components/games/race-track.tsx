import { Trophy } from "lucide-react";
import { ranking, speedOf, type RaceState } from "@/lib/games/race";
import { RaceScene } from "./race-scene";
import { DEFAULT_ZOOM, type LiveFormat, type CameraZoom } from "@/lib/games/presentation";
export function RaceTrack({ s, format = "pc", zoom = DEFAULT_ZOOM }: { s: RaceState; format?: LiveFormat; zoom?: CameraZoom }) {
  const rank = ranking(s);
  const leader = rank[0];
  return (
    <div className="race-3d">
      <RaceScene s={s} format={format} zoom={zoom} />
      <div className="race-dashboard">
        <div>
          <small>RACE</small>
          <b>
            {Math.floor(s.elapsed / 60)
              .toString()
              .padStart(2, "0")}
            :
            {Math.floor(s.elapsed % 60)
              .toString()
              .padStart(2, "0")}
          </b>
        </div>
        <div>
          <small>CORREDORES</small>
          <b>
            {s.runners.length}/{s.maxRunners}
          </b>
        </div>
        <div>
          <small>ATÉ A CHEGADA</small>
          <b>{Math.round((1 - (leader?.progress ?? 0)) * 1000)} m</b>
        </div>
      </div>
      <div className="live-rank">
        <h3>LIVE RANKING</h3>
        {rank.slice(0, format === "celular" ? 3 : 5).map((r, i) => (
          <div key={r.user}>
            <b>{i + 1}</b>
            <span>{r.nickname}</span>
            <small>
              {Math.round(r.progress * 1000)} m · {Math.round(speedOf(r, s.elapsed) * 1000)} m/s
            </small>
          </div>
        ))}
      </div>
      {s.phase === "ended" && (
        <div className="match-result race-result">
          <Trophy />
          <small>PÓDIO DA CORRIDA</small>
          <div className="race-podium">
            {[1, 0, 2].map((i) => {
              const r = rank[i];
              if (!r || r.finishedAt === null) return null;
              return (
                <div key={r.user} className={`podium-place place-${i}`}>
                  <span>{r.avatar ? <img src={r.avatar} alt="" /> : r.nickname.slice(0, 2)}</span>
                  <b>{r.nickname}</b>
                  <small>{r.finishedAt.toFixed(1)} s</small>
                  <strong>{i + 1}</strong>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
