// TikTok gift power shared by every game: meters in the race, damage in the battle.
export type GiftInput = { name: string; count: number; diamonds?: number };
export const GIFT_TABLE = [
  { label: "Rosa", match: ["rosa", "rose"], value: 10 },
  { label: "TikTok", match: ["tiktok"], value: 20 },
  { label: "Coração", match: ["finger heart", "coracao", "heart"], value: 30 },
  { label: "Sorvete", match: ["ice cream", "sorvete"], value: 40 },
  { label: "Rosquinha", match: ["doughnut", "donut", "rosquinha"], value: 100 },
  { label: "Perfume", match: ["perfume"], value: 200 },
  { label: "Galáxia", match: ["galaxy", "galaxia"], value: 500 },
] as const;
export const norm = (t: string) =>
  t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
export function giftPower(g: GiftInput): number {
  const n = norm(g.name);
  const hit = GIFT_TABLE.find((e) => e.match.some((m) => n.includes(m)));
  const unit = hit ? hit.value : Math.max(10, (g.diamonds ?? 1) * 10);
  return unit * Math.max(1, g.count);
}

// Approximate TikTok unit values for labeled simulations; real events use TikFinity's diamondCount.
export function giftDiamonds(name: string): number {
  const n = norm(name);
  if (n.includes("galaxia") || n.includes("galaxy")) return 1000;
  if (n.includes("donut") || n.includes("doughnut") || n.includes("rosquinha")) return 30;
  if (n.includes("heart") || n.includes("coracao") || n.includes("perfume")) return 5;
  return 1;
}
