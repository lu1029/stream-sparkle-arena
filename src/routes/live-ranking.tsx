import { createFileRoute } from '@tanstack/react-router';
import { RankingLive } from '@/components/ranking-live';
export const Route = createFileRoute('/live-ranking')({
  head: () => ({ meta: [
    { title: 'LiveScope — Live Ranking' }, { name: 'description', content: 'Cena vertical com câmera, Top Likes e Top Presentes originais TikFinity.' },
    { property: 'og:title', content: 'LiveScope — Live Ranking' }, { property: 'og:description', content: 'Sua comunidade em destaque com rankings originais e cena para OBS.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' },
  ] }), component: RankingLive,
});