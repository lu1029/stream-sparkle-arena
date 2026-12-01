import { createFileRoute } from '@tanstack/react-router';
import { LivePanel } from '@/components/live-panel';

export const Route = createFileRoute('/painel')({
  head: () => ({ meta: [
    { title: 'LiveScope — Painel vertical da live infinita' },
    { name: 'description', content: 'Composição vertical 9:16 com os widgets originais da live e exportação de cena OBS para TikFinity e Pix na Tela.' },
    { property: 'og:title', content: 'LiveScope — Painel vertical da live infinita' },
    { property: 'og:description', content: 'Seus sete widgets organizados em uma cena vertical, com alternativa oficial para o Pix no OBS.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: LivePanel,
});