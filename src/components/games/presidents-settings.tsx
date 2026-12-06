import { Input } from "@/components/ui/input";
import type { PresidentConfig } from "@/lib/games/presidents";
export function PresidentsSettings({ config, onChange }: { config: PresidentConfig; onChange: (config: PresidentConfig) => void }) {
  const numeric = [
    ["hp", "Vida inicial", 50, 10000, 50], ["chatDamage", "Dano por comentário", 1, 1000, 1],
    ["giftDamage", "Dano por presente", 1, 10000, 1], ["attackSpeed", "Velocidade dos golpes", 0.5, 3, 0.1],
    ["cooldownMs", "Tempo entre ataques (ms)", 0, 10000, 100], ["rounds", "Quantidade de rounds", 1, 9, 1],
  ] as const;
  return <>
    <div className="settings-grid">
      {(["azul", "vermelho"] as const).map(t => <label key={t}>Nome do personagem {t === "azul" ? "1" : "2"}
        <Input value={config.names[t]} maxLength={30} onChange={e => onChange({ ...config, names: { ...config.names, [t]: e.target.value } })} />
      </label>)}
      {numeric.map(([key, label, min, max, step]) => <label key={key}>{label}<Input type="number" min={min} max={max} step={step} value={config[key]} onChange={e => onChange({ ...config, [key]: Math.min(max, Math.max(min, Number(e.target.value))) })} /></label>)}
    </div>
    <div className="settings-grid">
      {(["azul", "vermelho", "attack", "defend", "special"] as const).map((key) => <label key={key}>{key === "azul" || key === "vermelho" ? `Comando ${config.names[key] || (key === "azul" ? "Lula" : "Flávio")}` : { attack: "Comando de ataque", defend: "Comando de defesa", special: "Comando especial" }[key]}
        <Input value={config.commands[key]} maxLength={30} onChange={e => onChange({ ...config, commands: { ...config.commands, [key]: e.target.value } })} />
      </label>)}
    </div>
    <label className="effects-toggle"><input type="checkbox" checked={config.sounds} onChange={e => onChange({ ...config, sounds: e.target.checked })} /> Sons de combate</label>
  </>;
}