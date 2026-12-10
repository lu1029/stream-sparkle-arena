import { createFileRoute } from '@tanstack/react-router';
import { WidgetDiagnostics } from '@/components/widget-diagnostics';
export const Route = createFileRoute('/diagnostico')({ head: () => ({ meta: [
  { title: 'LiveScope — Diagnóstico dos widgets' }, { name: 'description', content: 'Confira os widgets originais TikFinity e PixGG da transmissão.' },
  { property: 'og:title', content: 'LiveScope — Diagnóstico dos widgets' }, { property: 'og:description', content: 'Teste e confirme a exibição dos widgets originais.' },
  { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' },
] }), component: WidgetDiagnostics });
