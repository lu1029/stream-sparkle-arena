import { createServerFn } from '@tanstack/react-start';

export const getPixggOverlay = createServerFn({ method: 'GET' }).handler(async () => {
  const url = process.env['PIXGG_ALERT_URL'] ?? '';
  return { url: /^https:\/\/api\.pixgg\.com\/\?/.test(url) ? url : '' };
});
