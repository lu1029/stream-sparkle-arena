import { createFileRoute } from '@tanstack/react-router';
import { IntegrationsWorkspace } from '@/components/scope-workspace';
export const Route = createFileRoute('/integracoes')({ head: () => ({ meta: [
  { title: 'LiveScope — Integrações' }, { name: 'description', content: 'Disponibilidade e limites das conexões do LiveScope.' },
  { property: 'og:title', content: 'LiveScope — Integrações' }, { property: 'og:description', content: 'Disponibilidade e limites das conexões do LiveScope.' },
  { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' },
] }), component: IntegrationsWorkspace });
