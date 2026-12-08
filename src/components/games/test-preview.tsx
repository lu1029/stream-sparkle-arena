import { useEffect, useRef, useState } from "react";
import { BattleArena } from "./battle-arena";
import { RaceTrack } from "./race-track";
import { WordGame } from "./word-game";
import { MiraGame } from "./mira-game";
import { ClubBattleGame } from "./club-battle-game";
import { battleChat, newBattle } from "@/lib/games/battle";
import { newPresidents, presidentsChat, presidentsGift, presidentsTick, type PresidentConfig } from "@/lib/games/presidents";
import { newRace, raceChat, raceGift, raceTick } from "@/lib/games/race";
import { newWord, nextWord, wordChat, wordGift, wordTick } from "@/lib/games/word";
import { miraChat, miraGift, miraTick, newMira } from "@/lib/games/mira";
import { clubChat, clubGift, clubTick, newClubBattle, type ClubBattleConfig } from "@/lib/games/club-battle";
import type { CameraZoom, LiveFormat, RaceCommands } from "@/lib/games/presentation";
import type { ArenaTheme } from "./battle-scene";

export type PreviewActions = { command: (nickname: string, text: string) => void; gift: (nickname: string, name: string, count?: number) => void };
export function TestPreview({ active, format, zoom, config, raceCommands, theme, actions, clubNames, clubConfig }: {
  active: string; format: LiveFormat; zoom: CameraZoom; config: PresidentConfig; raceCommands: RaceCommands;
  theme: ArenaTheme; actions: React.RefObject<PreviewActions | null>; clubNames: string[]; clubConfig: ClubBattleConfig;
}) {
  const [battle, setBattle] = useState(() => active === "presidentes" ? newPresidents(config) : newBattle());
  const [race, setRace] = useState(() => newRace());
  const [word, setWord] = useState(() => newWord());
  const [mira, setMira] = useState(() => newMira());
  const [clubs, setClubs] = useState(() => newClubBattle(clubNames, clubConfig));
  const sequence = useRef(0);
  useEffect(() => {
    setBattle(active === "presidentes" ? newPresidents(config) : newBattle());
    setRace(newRace()); setWord(newWord()); setMira(newMira()); setClubs(newClubBattle(clubNames, clubConfig));
  }, [active, config, clubNames, clubConfig]);
  useEffect(() => {
    const command = (nickname: string, text: string) => {
      const ev = { user: `preview:${nickname.toLowerCase()}`, nickname };
      sequence.current += 2000;
      if (active === "corrida") setRace(r => {
        const next = raceChat(r, ev, text, raceCommands);
        return next.runners.length ? { ...next, phase: "running" } : next;
      });
      else if (active === "palavra") setWord(w => w.phase === "ended" ? wordChat(nextWord(w), ev, text, sequence.current) : wordChat(w, ev, text, sequence.current));
      else if (active === "mira") setMira(m => miraChat(m, ev, text));
      else if (active === "clubes") setClubs(c => clubChat(c, ev, text));
      else setBattle(b => active === "presidentes" ? presidentsChat(b, ev, text, sequence.current) : battleChat(b, ev, text));
    };
    const gift = (nickname: string, name: string, count = 1) => {
      const ev = { user: `preview:${nickname.toLowerCase()}`, nickname };
      sequence.current += 2000;
      if (active === "corrida") setRace(r => raceGift(r, ev, { name, count }));
      else if (active === "palavra") setWord(w => wordGift(w, ev, { name, count }));
      else if (active === "mira") setMira(m => miraGift(m, ev, { name, count }));
      else if (active === "clubes") setClubs(c => clubGift(c, ev, { name, count }));
      else if (active === "presidentes") setBattle(b => presidentsGift(b, ev, { name, count }, sequence.current));
    };
    actions.current = { command, gift };
    return () => { actions.current = null; };
  }, [active, actions, raceCommands]);
  useEffect(() => {
    const id = window.setInterval(() => {
      setRace(r => raceTick(r, 0.1));
      setBattle(b => presidentsTick(b, 0.1));
      setWord(w => wordTick(w, 0.1));
      setMira(m => miraTick(m, 0.1));
      setClubs(c => clubTick(c, 0.1));
    }, 100);
    return () => window.clearInterval(id);
  }, []);
  return <div className={`game-viewport format-${format} preview-viewport`}>
    {active === "corrida" ? <RaceTrack s={race} format={format} zoom={zoom} />
      : active === "palavra" ? <WordGame s={word} format={format} />
        : active === "mira" ? <MiraGame s={mira} format={format} />
          : active === "clubes" ? <ClubBattleGame s={clubs} format={format} />
            : <BattleArena s={battle} format={format} zoom={zoom} theme={theme} />}
    <span className="preview-watermark">PRÉVIA DE TESTES · SEM EVENTOS REAIS</span>
  </div>;
}
