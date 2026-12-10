import { createFileRoute } from '@tanstack/react-router';
import { GiftsWorkspace } from '@/components/scope-workspace';
export const Route = createFileRoute('/presentes')({ head: () => ({ meta: [
  { title: 'LiveScope — Presentes e eventos' }, { name: 'description', content: 'Eventos reais e agradecimentos da comunidade da live.' },
  { property: 'og:title', content: 'LiveScope — Presentes e eventos' }, { property: 'og:description', content: 'Eventos reais e agradecimentos da comunidade da live.' },
  { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' },
] }), component: GiftsWorkspace });
