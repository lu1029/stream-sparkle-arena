import { useEffect, useRef, useState } from "react";
import { BattleArena } from "./battle-arena";
import { RaceTrack } from "./race-track";
import { battleChat, newBattle } from "@/lib/games/battle";
import { newPresidents, presidentsChat, presidentsTick, type PresidentConfig } from "@/lib/games/presidents";
import { newRace, raceChat, raceTick } from "@/lib/games/race";
import type { CameraZoom, LiveFormat, RaceCommands } from "@/lib/games/presentation";
import type { ArenaTheme } from "./battle-scene";
export type PreviewActions = { command: (nickname: string, text: string) => void };
export function TestPreview({ active, format, zoom, config, raceCommands, theme, actions }: {
  active: string; format: LiveFormat; zoom: CameraZoom; config: PresidentConfig; raceCommands: RaceCommands;
  theme: ArenaTheme; actions: React.RefObject<PreviewActions | null>;
}) {
  const [battle, setBattle] = useState(() => active === "presidentes" ? newPresidents(config) : newBattle());
  const [race, setRace] = useState(() => newRace());
  const sequence = useRef(0);
  useEffect(() => {
    setBattle(active === "presidentes" ? newPresidents(config) : newBattle());
    setRace(newRace());
  }, [active, config]);
  useEffect(() => {
    actions.current = { command: (nickname, text) => {
      const ev = { user: `preview:${nickname}`, nickname };
      sequence.current += 2000;
      if (active === "corrida") setRace(r => {
        const next = raceChat(r, ev, text, raceCommands);
        return next.runners.length ? { ...next, phase: "running" } : next;
      });
      else setBattle(b => active === "presidentes" ? presidentsChat(b, ev, text, sequence.current) : battleChat(b, ev, text));
    } };
    return () => { actions.current = null; };
  }, [active, actions, raceCommands]);
  useEffect(() => {
    const id = window.setInterval(() => {
      setRace(r => raceTick(r, 0.1));
      setBattle(b => presidentsTick(b, 0.1));
    }, 100);
    return () => window.clearInterval(id);
  }, []);
  return <div className={`game-viewport format-${format} preview-viewport`}>
    {active === "corrida" ? <RaceTrack s={race} format={format} zoom={zoom} /> : <BattleArena s={battle} format={format} zoom={zoom} theme={theme} />}
    <span className="preview-watermark">PRÉVIA DE TESTES · SEM EVENTOS REAIS</span>
  </div>;
}