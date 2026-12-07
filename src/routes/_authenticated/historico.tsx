import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { History, MessageSquare, Radio, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LiveSidebar } from "@/components/live-sidebar";
import { listLiveHistory } from "@/lib/live-history.functions";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "@tanstack/react-router";

const historyQuery = (matchId?: string) => queryOptions({
  queryKey: ["live-history", matchId ?? "all"],
  queryFn: () => listLiveHistory({ data: { ...(matchId ? { matchId } : {}), eventLimit: 200 } }),
});

export const Route = createFileRoute("/_authenticated/historico")({
  head: () => ({
    meta: [
      { title: "LiveScope — Histórico da live" },
      { name: "description", content: "Consulte partidas, resultados, mensagens e presentes recebidos durante sua live." },
      { property: "og:title", content: "LiveScope — Histórico da live" },
      { property: "og:description", content: "Partidas e eventos da live guardados em um histórico privado." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(historyQuery()),
  component: HistoryPage,
});

function HistoryPage() {
  const [matchId, setMatchId] = useState<string | undefined>();
  const { data, refetch, isFetching } = useSuspenseQuery(historyQuery(matchId));
  const navigate = useNavigate();

  return <div className="app-shell">
    <LiveSidebar active="history" />
    <main className="main-shell history-main">
      <header className="interaction-header">
        <div><div className="eyebrow"><History size={14} /> ARQUIVO DA LIVE</div><h1>Histórico da live<span className="title-dot">.</span></h1><p>Partidas, resultados e eventos recebidos pelo chat.</p></div>
        <div><Button variant="outline" onClick={() => void refetch()} disabled={isFetching}>{isFetching ? "Atualizando…" : "Atualizar"}</Button><Button variant="ghost" onClick={() => void supabase.auth.signOut().then(() => navigate({ to: "/entrar" }))}>Sair</Button></div>
      </header>
      <section className="history-summary">
        <article><Trophy /><strong>{data.matches.length}</strong><span>partidas salvas</span></article>
        <article><MessageSquare /><strong>{data.events.length}</strong><span>eventos nesta consulta</span></article>
        <article><Radio /><strong>{data.events.filter((event) => !event.isTest).length}</strong><span>eventos da live</span></article>
      </section>
      <div className="history-layout">
        <section className="history-card">
          <div className="section-heading"><h2><Trophy />Partidas</h2><Button variant="ghost" size="sm" onClick={() => setMatchId(undefined)}>Todas</Button></div>
          {data.matches.length === 0 && <p className="history-empty">Jogue uma partida na aba Jogos para começar o histórico.</p>}
          {data.matches.map((match) => <button className={`history-match ${matchId === match.id ? "selected" : ""}`} key={match.id} onClick={() => setMatchId(match.id)}>
            <span><b>{{ batalha: "Arena de Batalha", corrida: "Corrida dos Espectadores", presidentes: "Duelo de Políticos", palavra: "Qual é a Palavra?", mira: "Na Mira", clubes: "Batalha de Clubes" }[match.game]}</b><small>{new Date(match.startedAt).toLocaleString("pt-BR")} · {match.participants} participantes</small></span>
            <strong>{match.status === "running" ? "Em andamento" : match.winner ?? "Encerrada"}</strong>
          </button>)}
        </section>
        <section className="history-card">
          <div className="section-heading"><h2><MessageSquare />{matchId ? "Eventos da partida" : "Últimos eventos"}</h2><span>{data.events.length}</span></div>
          <div className="history-events" aria-live="polite">
            {data.events.length === 0 && <p className="history-empty">Nenhum evento nesta seleção.</p>}
            {data.events.map((event) => <article key={event.id}>
              <div><b>{event.nickname}</b><span>{event.kind === "gift" ? `enviou ${event.giftName} × ${event.giftCount}` : event.text}</span></div>
              <small>{new Date(event.occurredAt).toLocaleString("pt-BR")} · {event.isTest ? "TESTE" : event.platform.toUpperCase()}</small>
            </article>)}
          </div>
        </section>
      </div>
    </main>
  </div>;
}
