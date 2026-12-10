import { createFileRoute } from '@tanstack/react-router';
import { MusicWorkspace } from '@/components/scope-workspace';
export const Route = createFileRoute('/musica')({ head: () => ({ meta: [
  { title: 'LiveScope — LB MUSIC' }, { name: 'description', content: 'Disponibilidade da integração musical e requisitos do Spotify.' },
  { property: 'og:title', content: 'LiveScope — LB MUSIC' }, { property: 'og:description', content: 'Disponibilidade da integração musical e requisitos do Spotify.' },
  { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' },
] }), component: MusicWorkspace });
