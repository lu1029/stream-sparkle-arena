import { createFileRoute } from "@tanstack/react-router";
import { GamesHub } from "@/components/games-hub";

export const Route = createFileRoute("/jogos")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "LiveScope — Jogos interativos" },
      {
        name: "description",
        content: "Arena de Batalha e Corrida dos Espectadores controladas pelo chat da live.",
      },
      { property: "og:title", content: "LiveScope — Jogos interativos" },
      { property: "og:description", content: "Jogos da live controlados por comandos do chat." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: GamesHub,
});
