import { createFileRoute } from '@tanstack/react-router';
import { LiveStudio } from '@/components/live-studio';

export const Route = createFileRoute('/ao-vivo')({
  head: () => ({ meta: [
    { title: 'LiveScope — Estúdio ao vivo' },
    { name: 'description', content: 'Conecte seu @ do TikTok, acompanhe o chat e receba resumos e ideias de engajamento com IA.' },
  ] }),
  component: LiveStudio,
});
