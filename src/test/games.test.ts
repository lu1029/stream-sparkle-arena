import { describe, expect, it } from 'vitest';
import { Cooldowns, normalizeTikfinity, parseCommand } from '@/lib/chat-hub';
import { BATTLE_HP, battleCommand, battleTimeout, newBattle } from '@/lib/games/battle';
import { newRace, raceCommand, raceTick, ranking } from '@/lib/games/race';

const a = { user: 'ana', nickname: 'Ana' }, b = { user: 'bia', nickname: 'Bia' };

describe('chat hub', () => {
  it('parses commands case and accent insensitive', () => {
    expect(parseCommand('!AZUL agora')).toEqual({ name: 'azul', args: ['agora'] });
    expect(parseCommand('oi')).toBeNull();
  });
  it('normalizes TikFinity chat events', () => {
    const e = normalizeTikfinity({ event: 'chat', data: { uniqueId: 'ana', nickname: 'Ana', comment: '!correr', profilePictureUrl: 'https://x/p.jpg' } });
    expect(e?.user).toBe('ana'); expect(e?.avatar).toBe('https://x/p.jpg');
    expect(normalizeTikfinity({ event: 'like', data: {} })).toBeNull();
  });
  it('applies per-user cooldown', () => {
    const c = new Cooldowns(1000);
    expect(c.allow('ana', 0)).toBe(true); expect(c.allow('ana', 500)).toBe(false); expect(c.allow('ana', 1000)).toBe(true);
  });
});

describe('Arena de Batalha', () => {
  it('lets each viewer join only once per round', () => {
    let s = battleCommand(newBattle(), a, 'azul');
    s = battleCommand(s, a, 'vermelho');
    expect(s.players).toHaveLength(1); expect(s.players[0]?.team).toBe('azul');
  });
  it('attacks reduce enemy life, defense absorbs, and zero life wins', () => {
    let s = battleCommand(battleCommand(newBattle(), a, 'azul'), b, 'vermelho');
    s = { ...s, phase: 'running' };
    s = battleCommand(s, a, 'atacar');
    expect(s.hp.vermelho).toBe(BATTLE_HP - 12);
    s = battleCommand(s, b, 'defender');
    s = battleCommand(s, a, 'atacar');
    expect(s.hp.vermelho).toBe(BATTLE_HP - 12);
    s = { ...s, hp: { ...s.hp, vermelho: 10 }, shield: { azul: 0, vermelho: 0 } };
    s = battleCommand(s, a, 'atacar');
    expect(s.phase).toBe('ended'); expect(s.winner).toBe('azul');
  });
  it('ignores commands before the battle starts and limits special', () => {
    let s = battleCommand(battleCommand(newBattle(), a, 'azul'), b, 'vermelho');
    expect(battleCommand(s, a, 'atacar').hp.vermelho).toBe(BATTLE_HP);
    s = { ...s, phase: 'running' };
    s = battleCommand(s, a, 'especial', 0);
    expect(battleCommand(s, a, 'especial', 5000).hp.vermelho).toBe(s.hp.vermelho);
  });
});

describe('Corrida dos Espectadores', () => {
  it('respects max runners and single entry', () => {
    let s = newRace(1);
    s = raceCommand(raceCommand(raceCommand(s, a, 'correr'), a, 'correr'), b, 'correr');
    expect(s.runners).toHaveLength(1);
  });
  it('turbo makes a runner faster and the race ends with a podium', () => {
    let s = raceCommand(raceCommand(newRace(), a, 'correr'), b, 'correr');
    s = { ...s, phase: 'running' };
    s = raceCommand(s, a, 'turbo');
    s = raceTick(s, 1, () => 0.5);
    expect(s.runners[0]!.progress).toBeGreaterThan(s.runners[1]!.progress);
    for (let i = 0; i < 400 && s.phase === 'running'; i++) s = raceTick(s, 0.5, () => 0.5);
    expect(s.phase).toBe('ended'); expect(ranking(s)[0]?.user).toBe('ana');
  });
});

describe('battle config', () => {
  const a = { user: 'a', nickname: 'A' }; const b = { user: 'b', nickname: 'B' };
  it('stops joining at the player cap', () => {
    const s = battleCommand(battleCommand(newBattle(500, 1), a, 'azul'), b, 'vermelho');
    expect(s.players).toHaveLength(1);
  });
  it('gives the round to the team with more life when time runs out', () => {
    let s = battleCommand(battleCommand(newBattle(500), a, 'azul'), b, 'vermelho');
    s = battleCommand({ ...s, phase: 'running' }, a, 'atacar', 0);
    const end = battleTimeout(s);
    expect(end.phase).toBe('ended'); expect(end.winner).toBe('azul'); expect(s.hp.vermelho).toBe(488);
  });
});
