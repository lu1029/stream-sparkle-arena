import { createFileRoute } from '@tanstack/react-router';
import { LivePanel } from '@/components/live-panel';

export const Route = createFileRoute('/painel')({
  head: () => ({ meta: [
    { title: 'LiveScope — Painel vertical da live infinita' },
    { name: 'description', content: 'Live infinita em 9:16 com cronômetro TikFinity central, seguidores, likes e QR Code PixGG.' },
    { property: 'og:title', content: 'LiveScope — Painel vertical da live infinita' },
    { property: 'og:description', content: 'Cronômetro em destaque e sua comunidade ao redor, com o QR Code PixGG original.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: LivePanel,
});