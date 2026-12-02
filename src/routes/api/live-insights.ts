import { createFileRoute } from '@tanstack/react-router';
import { GatewayError, streamResponse } from '@lovable.dev/ai-gateway';

const instructions = `Você é um coach de lives do TikTok, caloroso, direto e prático, falando português do Brasil.
O streamer faz uma "live infinita": um cronômetro que só aumenta com presentes, seguidores, curtidas e compartilhamentos, e aceita doações via PixGG.
A partir dos comentários e eventos colados, responda em Markdown simples com exatamente estas seções:
## Resumo da live
## Momentos principais
(lista com "- ", cite nomes e horários quando houver)
## Quem merece um agradecimento
## Ações para aumentar o engajamento agora
(5 ações numeradas, concretas, com frases prontas para falar entre aspas)
## Ideia de próxima meta
Não invente fatos que não estejam nos dados; se faltar informação, diga isso brevemente.`;

export const Route = createFileRoute('/api/live-insights')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let body: unknown;
        try { body = await request.json(); } catch { return new Response('Pedido inválido.', { status: 400 }); }
        const b = body as { log?: unknown; handle?: unknown };
        const log = typeof b.log === 'string' ? b.log.trim().slice(0, 30000) : '';
        const handle = typeof b.handle === 'string' ? b.handle.replace(/[^\w.]/g, '').slice(0, 40) : '';
        if (log.length < 10) return new Response('Cole alguns comentários ou eventos primeiro.', { status: 400 });
        try {
          const stream = await streamResponse({ model: 'openai/gpt-6.1-sol', instructions, input: `Canal: ${handle ? '@' + handle : 'não informado'}\n\nComentários e eventos:\n${log}` });
          const enc = new TextEncoder();
          return new Response(new ReadableStream({
            async start(c) {
              try { for await (const ev of stream) if (ev.type === 'response.output_text.delta') c.enqueue(enc.encode(ev.delta)); }
              catch (e) { console.error('live-insights stream', e); c.enqueue(enc.encode('\n\n[A análise foi interrompida. Tente de novo.]')); }
              c.close();
            },
          }), { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
        } catch (e) {
          console.error('live-insights', e);
          const credit = e instanceof GatewayError && e.httpStatus === 402;
          const limit = e instanceof GatewayError && e.httpStatus === 429;
          return new Response(credit ? 'Créditos de IA esgotados. Adicione créditos no workspace.' : limit ? 'Muitos pedidos agora. Espere um pouco e tente de novo.' : 'Não foi possível analisar agora. Tente de novo.', { status: credit ? 402 : limit ? 429 : 502 });
        }
      },
    },
  },
});
