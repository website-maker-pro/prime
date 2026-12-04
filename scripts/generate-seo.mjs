import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const projectRoot = process.cwd();
const outputDirectory = resolve(projectRoot, 'dist');
const settings = JSON.parse(await readFile(resolve(projectRoot, 'src/config/site-meta.json'), 'utf8'));
const configuredSiteUrl = settings.publicSiteUrl.trim();
let origin = '';

if (configuredSiteUrl) {
  const parsed = new URL(configuredSiteUrl);
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.pathname !== '/' || parsed.search || parsed.hash) {
    throw new Error('src/config/site-meta.json: publicSiteUrl must be a credential-free HTTPS root origin.');
  }
  origin = parsed.origin;
}

const configuredOgImageUrl = settings.ogImageUrl.trim();
if (configuredOgImageUrl) {
  const parsedImage = new URL(configuredOgImageUrl);
  if (parsedImage.protocol !== 'https:' || parsedImage.username || parsedImage.password) {
    throw new Error('src/config/site-meta.json: ogImageUrl must be a credential-free absolute HTTPS URL.');
  }
}

const xml = origin
  ? `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${origin}/</loc></url></urlset>\n`
  : '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>\n';
const robots = origin
  ? `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`
  : 'User-agent: *\nDisallow: /\n';

await Promise.all([
  writeFile(resolve(outputDirectory, 'sitemap.xml'), xml, 'utf8'),
  writeFile(resolve(outputDirectory, 'robots.txt'), robots, 'utf8'),
]);
console.log(origin ? `SEO documents generated for ${origin}` : 'SEO documents generated without a placeholder domain; configure the real public origin before publication.');
