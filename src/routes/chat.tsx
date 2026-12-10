import { createFileRoute } from '@tanstack/react-router';
import { NativeChat } from '@/components/scope-workspace';
export const Route = createFileRoute('/chat')({ head: () => ({ meta: [
  { title: 'LiveScope — Chat unificado' }, { name: 'description', content: 'Mensagens reais da sessão da live com conexão local e mensagens fixadas.' },
  { property: 'og:title', content: 'LiveScope — Chat unificado' }, { property: 'og:description', content: 'Mensagens reais da sessão da live com conexão local e mensagens fixadas.' },
  { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' },
] }), component: NativeChat });
