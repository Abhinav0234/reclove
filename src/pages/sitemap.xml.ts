import type { APIRoute } from 'astro';
import { NAV, withBase } from '../config/site';

/** The site's pages, for search engines. */
export const GET: APIRoute = ({ site }) => {
  const urls = [withBase('/'), ...NAV.map((item) => item.href), withBase('/brand/')].map((path) => `  <url><loc>${new URL(path, site)}</loc></url>`);
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
  return new Response(body, { headers: { 'content-type': 'application/xml' } });
};
