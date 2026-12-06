import { norm, type GiftInput } from "./gifts";
import type { Phase } from "./battle";

export type WordEntry = {
  answer: string;
  category: string;
  hint: string;
  related: Record<string, number>;
};
export type Guess = {
  user: string;
  nickname: string;
  avatar?: string;
  word: string;
  distance: number;
  at: number;
  isHint?: boolean;
};
export type WordState = {
  phase: Phase;
  entryIndex: number;
  guesses: Guess[];
  total: number;
  viewers: string[];
  remaining: number;
  duration: number;
  hints: string[];
  winner: Guess | null;
  round: number;
  bank: WordEntry[];
};
type Viewer = { user: string; nickname: string; avatar?: string };

export const WORD_BANK: WordEntry[] = [
  { answer: "futebol", category: "Esporte", hint: "Tem traves, torcida e um campeão.", related: { bola: 2, gol: 3, time: 4, campo: 5, jogador: 6, torcida: 7, chute: 8, copa: 9, esporte: 10, juiz: 14 } },
  { answer: "praia", category: "Lugar", hint: "Areia e mar se encontram aqui.", related: { mar: 2, areia: 3, sol: 4, onda: 5, verao: 6, piscina: 12, viagem: 18 } },
  { answer: "musica", category: "Arte", hint: "Pode ter melodia, ritmo e letra.", related: { canção: 2, cancao: 2, som: 3, cantor: 4, ritmo: 5, melodia: 6, instrumento: 7, danca: 8, show: 9, radio: 12 } },
  { answer: "pizza", category: "Comida", hint: "Redonda, fatiada e sai do forno.", related: { queijo: 2, massa: 3, forno: 4, mussarela: 5, calabresa: 6, comida: 7, fatia: 8, tomate: 9, restaurante: 15 } },
  { answer: "amizade", category: "Sentimento", hint: "Uma conexão de confiança entre pessoas.", related: { amigo: 2, amor: 3, confianca: 4, companheiro: 5, carinho: 6, uniao: 7, afeto: 8, familia: 12 } },
  { answer: "viagem", category: "Aventura", hint: "Sair de casa para conhecer outro destino.", related: { destino: 2, passeio: 3, turismo: 4, aviao: 5, mala: 6, estrada: 7, hotel: 8, ferias: 9, mapa: 10 } },
  { answer: "cachorro", category: "Animal", hint: "Latido, rabo abanando e muita lealdade.", related: { cao: 2, pet: 3, animal: 4, gato: 5, filhote: 6, latido: 7, passeio: 10, veterinario: 12 } },
  { answer: "trabalho", category: "Rotina", hint: "Ocupa o dia e costuma gerar renda.", related: { emprego: 2, profissao: 3, salario: 4, chefe: 5, escritorio: 6, tarefa: 7, carreira: 8, dinheiro: 12 } },
  { answer: "chuva", category: "Natureza", hint: "Gotas caem do céu e molham tudo.", related: { agua: 2, nuvem: 3, guarda: 4, tempestade: 5, trovao: 6, molhado: 7, frio: 10, sol: 20 } },
  { answer: "cinema", category: "Entretenimento", hint: "Histórias em uma tela grande, com pipoca.", related: { filme: 2, tela: 3, pipoca: 4, ator: 5, sessao: 6, serie: 7, diretor: 8, ingresso: 9 } },
  { answer: "energia", category: "Conceito", hint: "Move máquinas e também pessoas animadas.", related: { forca: 2, potencia: 3, luz: 4, eletricidade: 5, bateria: 6, disposicao: 7, movimento: 8 } },
  { answer: "saudade", category: "Sentimento", hint: "Aperta o peito quando alguém está longe.", related: { falta: 2, lembranca: 3, ausencia: 4, memoria: 5, distancia: 6, amor: 8, tristeza: 10, abraco: 12 } },
];

function editDistance(a: string, b: string) {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let previous = row[0] ?? 0;
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const old = row[j] ?? 0;
      row[j] = Math.min((row[j] ?? 0) + 1, (row[j - 1] ?? 0) + 1, previous + (a[i - 1] === b[j - 1] ? 0 : 1));
      previous = old;
    }
  }
  return row[b.length] ?? 999;
}

export function wordDistance(entry: WordEntry, guess: string) {
  const word = norm(guess);
  const answer = norm(entry.answer);
  if (word === answer) return 1;
  const related = Object.entries(entry.related).find(([key]) => norm(key) === word)?.[1];
  if (related !== undefined) return related;
  return 100 + editDistance(word, answer) * 10 + Math.abs(word.length - answer.length);
}

export function newWord(entryIndex = 0, duration = 900, round = 1, bank = WORD_BANK): WordState {
  const safeBank = bank.length ? bank : WORD_BANK;
  return { phase: "lobby", entryIndex: ((entryIndex % safeBank.length) + safeBank.length) % safeBank.length, guesses: [], total: 0, viewers: [], remaining: duration, duration, hints: [], winner: null, round, bank: safeBank };
}

export function wordChat(s: WordState, ev: Viewer, text: string, now = Date.now()): WordState {
  if (s.phase === "ended" || s.phase === "paused") return s;
  const word = norm(text).replace(/[^a-z]/g, "");
  if (!word || text.trim().includes(" ")) return s;
  const entry = s.bank[s.entryIndex] ?? s.bank[0];
  if (!entry) return s;
  const distance = wordDistance(entry, word);
  const guess: Guess = { user: ev.user, nickname: ev.nickname, ...(ev.avatar ? { avatar: ev.avatar } : {}), word, distance, at: now };
  const guesses = [...s.guesses.filter(g => !(g.user === ev.user && g.word === word)), guess].sort((a, b) => a.distance - b.distance || a.at - b.at).slice(0, 100);
  return { ...s, phase: distance === 1 ? "ended" : "running", guesses, total: s.total + 1, viewers: s.viewers.includes(ev.user) ? s.viewers : [...s.viewers, ev.user], winner: distance === 1 ? guess : s.winner };
}

export function wordGift(s: WordState, ev: Viewer, _gift: GiftInput): WordState {
  if (s.phase === "ended") return s;
  const entry = s.bank[s.entryIndex] ?? s.bank[0];
  if (!entry) return s;
  const related = Object.keys(entry.related).sort((a, b) => (entry.related[a] ?? 999) - (entry.related[b] ?? 999))[0];
  const options = [`Categoria: ${entry.category}`, `${entry.answer.length} letras`, `Começa com “${entry.answer[0]?.toUpperCase()}”`, entry.hint, ...(related ? [`Palavra próxima: ${related}`] : [])];
  const hint = options[s.hints.length];
  if (!hint) return s;
  let guesses = s.guesses;
  const unguessedRelated = Object.entries(entry.related)
    .sort((a, b) => a[1] - b[1])
    .find(([w]) => !s.guesses.some(g => g.word === norm(w)));
  if (unguessedRelated) {
    const [rw, dist] = unguessedRelated;
    const hintGuess: Guess = { user: ev.user, nickname: ev.nickname, ...(ev.avatar ? { avatar: ev.avatar } : {}), word: norm(rw), distance: dist, at: Date.now(), isHint: true };
    guesses = [...s.guesses, hintGuess].sort((a, b) => a.distance - b.distance || a.at - b.at).slice(0, 100);
  }
  return { ...s, phase: s.phase === "lobby" ? "running" : s.phase, hints: [...s.hints, hint], guesses };
}

export function wordTick(s: WordState, dt: number): WordState {
  if (s.phase !== "running") return s;
  const remaining = Math.max(0, s.remaining - Math.max(0, dt));
  return { ...s, remaining, phase: remaining === 0 ? "ended" : s.phase };
}

export function nextWord(s: WordState): WordState {
  return newWord(s.entryIndex + 1, s.duration, s.round + 1, s.bank);
}
