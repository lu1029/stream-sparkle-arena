import { createFileRoute } from '@tanstack/react-router';
import { RankingScene } from '@/components/ranking-live';
export const Route = createFileRoute('/transmissao-ranking')({
  validateSearch: (search: Record<string, unknown>) => ({ moldura: search['moldura'] === true || search['moldura'] === 'true' }),
  head: () => ({ meta: [
    { title: 'LiveScope — Transmissão Live Ranking' }, { name: 'description', content: 'Tela limpa vertical da Live Ranking, com Top Likes e Top Presentes.' },
    { property: 'og:title', content: 'LiveScope — Transmissão Live Ranking' }, { property: 'og:description', content: 'Composição vertical de rankings para sua transmissão.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' },
  ] }), component: RankingBroadcast,
});
function RankingBroadcast() { const { moldura } = Route.useSearch(); return <RankingScene clean frameOnly={moldura} />; }