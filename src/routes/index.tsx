import { createFileRoute } from "@tanstack/react-router";
import { WidgetDiagnostics } from '@/components/widget-diagnostics';

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: 'LiveScope — Diagnóstico de widgets da live' },
    { name: 'description', content: 'Diagnóstico dos quatro widgets TikFinity originais e conferência do QR Code PixGG da live infinita.' },
    { property: 'og:title', content: 'LiveScope — Diagnóstico de widgets da live' },
    { property: 'og:description', content: 'Conexões, testes individuais e restrições dos widgets da sua live em um único lugar.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: WidgetDiagnostics,
});
