import { useCallback, useEffect, useRef, useState } from "react";
import { Cooldowns, type ChatEvent } from "@/lib/chat-hub";
import { actionFor, DEFAULT_CONTROL, DEFAULT_VOICE, speechFor, vote, type ControlSettings, type Poll, type VoiceSettings } from "@/lib/chat-voice";

function load<T>(key: string, fallback: T): T {
  try { return { ...fallback, ...(JSON.parse(localStorage.getItem(key) ?? "{}") as Partial<T>) }; } catch { return fallback; }
}
const MAX_QUEUE = 8;
type Spot = { by: string; text: string };

/** Free narration through the browser's built-in voice plus chat-triggered live effects, mirrored to same-origin tabs. */
export function useLiveControl() {
  const [voice, setVoiceState] = useState<VoiceSettings>(DEFAULT_VOICE);
  const [control, setControlState] = useState<ControlSettings>(DEFAULT_CONTROL);
  const [voiceOn, setVoiceOn] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [supported, setSupported] = useState(true);
  const [queue, setQueue] = useState(0);
  const [poll, setPoll] = useState<Poll | null>(null);
  const [party, setParty] = useState(0);
  const [spotlight, setSpotlight] = useState<Spot | null>(null);
  const pending = useRef(0);
  const cool = useRef(new Cooldowns(20000));
  const ref = useRef({ voice, control, voiceOn, poll });
  ref.current = { voice, control, voiceOn, poll };
  const channel = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    setVoiceState(load("livescope-voice", DEFAULT_VOICE));
    setControlState(load("livescope-control", DEFAULT_CONTROL));
    if (!("speechSynthesis" in window)) { setSupported(false); return; }
    const pick = () => setVoices(window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith("pt")));
    pick(); window.speechSynthesis.addEventListener("voiceschanged", pick);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", pick);
  }, []);
  useEffect(() => {
    const ch = new BroadcastChannel("livescope-control"); channel.current = ch;
    ch.onmessage = (m) => {
      const d = m.data as { type?: string; poll?: Poll | null; spotlight?: Spot };
      if (d.type === "festa") setParty(Date.now());
      if (d.type === "destaque" && d.spotlight) setSpotlight(d.spotlight);
      if (d.type === "poll") setPoll(d.poll ?? null);
    };
    return () => ch.close();
  }, []);
  useEffect(() => { if (!spotlight) return; const id = window.setTimeout(() => setSpotlight(null), 8000); return () => window.clearTimeout(id); }, [spotlight]);

  const say = useCallback((text: string) => {
    if (!("speechSynthesis" in window) || pending.current >= MAX_QUEUE) return;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "pt-BR"; u.rate = ref.current.voice.rate;
    const chosen = window.speechSynthesis.getVoices().find((v) => v.name === ref.current.voice.voice);
    if (chosen) u.voice = chosen;
    pending.current++; setQueue(pending.current);
    u.onend = u.onerror = () => { pending.current = Math.max(0, pending.current - 1); setQueue(pending.current); };
    window.speechSynthesis.speak(u);
  }, []);
  const skip = useCallback(() => { window.speechSynthesis?.cancel(); pending.current = 0; setQueue(0); }, []);

  const handle = useCallback((e: ChatEvent) => {
    const s = ref.current;
    if (s.voiceOn) { const line = speechFor(e, s.voice); if (line) say(line); }
    const a = actionFor(e, s.control, Boolean(s.poll?.open));
    if (!a) return;
    if (a.type === "voto") {
      setPoll((p) => { const next = p ? vote(p, a.by, a.option) : p; channel.current?.postMessage({ type: "poll", poll: next }); return next; });
      return;
    }
    if (!cool.current.allow(`${a.type}:${e.user}`, e.at)) return;
    if (a.type === "festa") { setParty(Date.now()); channel.current?.postMessage({ type: "festa" }); }
    else { const sp = { by: a.by, text: a.text }; setSpotlight(sp); channel.current?.postMessage({ type: "destaque", spotlight: sp }); }
  }, [say]);

  const setVoice = (v: VoiceSettings) => { setVoiceState(v); localStorage.setItem("livescope-voice", JSON.stringify(v)); };
  const setControl = (c: ControlSettings) => { setControlState(c); localStorage.setItem("livescope-control", JSON.stringify(c)); };
  const publishPoll = (p: Poll | null) => { setPoll(p); channel.current?.postMessage({ type: "poll", poll: p }); };
  return { supported, voice, setVoice, control, setControl, voiceOn, setVoiceOn, voices, queue, say, skip, handle, poll, publishPoll, party, spotlight };
}
