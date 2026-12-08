import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { GamesHub } from "@/components/games-hub";
export const Route = createFileRoute("/transmissao-jogos")({
  ssr: false,
  validateSearch: z.object({
    jogo: z.enum(["batalha", "corrida", "presidentes", "palavra", "mira", "clubes"]).optional(),
    formato: z.enum(["pc", "celular"]).optional(),
    zoom: z.enum(["distante", "normal", "proximo", "muito-proximo"]).optional(),
    ajustes: z.preprocess(value => value && typeof value === "object" ? JSON.stringify(value) : value, z.string().max(20000).optional()),
    origem: z.enum(["tikfinity", "streamerbot"]).optional(),
    conexao: z
      .string()
      .refine((value) => {
        try {
          const url = new URL(value);
          return ["ws:", "wss:"].includes(url.protocol) && !url.username && !url.password;
        } catch {
          return false;
        }
      })
      .optional(),
  }).parse,
  head: () => ({
    meta: [
      { title: "LiveScope — Transmissão dos jogos" },
      { name: "description", content: "Arena e corrida ao vivo em tela limpa para transmissão." },
      { property: "og:title", content: "LiveScope — Transmissão dos jogos" },
      { property: "og:description", content: "Jogos visuais controlados pelos espectadores." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: BroadcastGame,
});
function BroadcastGame() {
  const { jogo, origem, conexao, formato, zoom, ajustes } = Route.useSearch();
  return (
    <GamesHub
      clean
      initialGame={jogo ?? "batalha"}
      initialSource={origem ?? "tikfinity"}
      initialFormat={formato ?? "pc"}
      initialZoom={zoom ?? "proximo"}
      {...(ajustes ? { initialSettings: ajustes } : {})}
      initialEndpoint={
        conexao ?? (origem === "streamerbot" ? "ws://localhost:8080/" : "ws://localhost:21213/")
      }
    />
  );
}
