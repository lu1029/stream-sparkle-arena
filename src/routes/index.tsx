import { createFileRoute } from "@tanstack/react-router";
import { ScopeDashboard } from '@/components/scope-workspace';

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: 'LiveScope — Sua live sob controle' },
    { name: 'description', content: 'Central de controle da live com chat, presentes, jogos e widgets originais.' },
    { property: 'og:title', content: 'LiveScope — Sua live sob controle' },
    { property: 'og:description', content: 'Seu workspace de transmissão, comunidade e entretenimento interativo.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: ScopeDashboard,
});
