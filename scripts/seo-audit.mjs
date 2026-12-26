const BASE = 'https://chefnearby.in';
const PRIVATE_PATHS = ['/admin/', '/customer/', '/staff/dashboard.html', '/pay/'];
const CONCURRENCY = 4;
const failures = [];
const rows = [];
const internalLinks = new Set();

async function get(url) {
  let last = null;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const response = await fetch(url, { redirect: 'follow', headers: { 'user-agent': 'ChefNearby-SEO-Audit/1.0' } });
      const body = await response.text();
      last = { response, body };
      if (response.status < 500 && response.status !== 429) return last;
    } catch (error) {
      if (attempt === 3) throw error;
    }
    if (attempt < 3) await new Promise(resolve => setTimeout(resolve, 700 * (attempt + 1)));
  }
  return last;
}
async function pool(items, limit, worker) {
  const out = new Array(items.length); let next = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (true) { const i = next++; if (i >= items.length) break; out[i] = await worker(items[i], i); }
  }));
  return out;
}
function meta(html, name, attr = 'name') {
  const tags = html.match(/<meta\b[^>]*>/gi) || [];
  for (const tag of tags) {
    const key = tag.match(new RegExp('\\b' + attr + '="([^"]+)"', 'i'))?.[1];
    if (key && key.toLowerCase() === name.toLowerCase()) return tag.match(/\bcontent="([^"]*)"/i)?.[1] || '';
  }
  return '';
}
function canonical(html) {
  return html.match(/<link\b(?=[^>]*\brel="canonical")[^>]*\bhref="([^"]+)"/i)?.[1] || '';
}
function links(html, pageUrl) {
  const found = []; const re = /<a\b[^>]*\bhref="([^"]+)"/gi; let m;
  while ((m = re.exec(html))) {
    try {
      const u = new URL(m[1], pageUrl);
      if ((u.protocol === 'http:' || u.protocol === 'https:') && (u.hostname === 'chefnearby.in' || u.hostname === 'www.chefnearby.in')) {
        u.hash = ''; found.push(u.href); internalLinks.add(u.href);
      }
    } catch {}
  }
  return found;
}
const robotsResult = await get(BASE + '/robots.txt');
const sitemapResult = await get(BASE + '/sitemap.xml');
if (!robotsResult.response.ok) failures.push('robots.txt HTTP ' + robotsResult.response.status);
if (!sitemapResult.response.ok) failures.push('sitemap.xml HTTP ' + sitemapResult.response.status);
const urls = [...sitemapResult.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1].trim());
if (!urls.length) failures.push('Sitemap has no URL entries');
if (urls.some(u => PRIVATE_PATHS.some(p => new URL(u).pathname.startsWith(p)))) failures.push('Private URL found in sitemap');
const privateUrls = PRIVATE_PATHS.map(p => BASE + p);
const allUrls = [...new Set([...urls, ...privateUrls])];

await pool(allUrls, CONCURRENCY, async url => {
  try {
    const { response, body } = await get(url);
    const isPrivate = PRIVATE_PATHS.some(p => new URL(url).pathname.startsWith(p));
    const title = body.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.replace(/<[^>]+>/g, '').trim() || '';
    const description = meta(body, 'description');
    const robots = meta(body, 'robots').toLowerCase();
    const canon = canonical(body);
    const resolvedCanonical = canon ? new URL(canon, url).href : '';
    const imageCount = (body.match(/<img\b/gi) || []).length;
    const missingAlt = [...body.matchAll(/<img\b([^>]*)>/gi)].filter(m => !/\balt="[^"]*"/i.test(m[1])).length;
    const pageLinks = links(body, url);
    const jsonLd = [...body.matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)];
    let invalidJsonLd = 0;
    for (const item of jsonLd) { try { JSON.parse(item[1]); } catch { invalidJsonLd++; } }
    const row = { url, status: response.status, finalUrl: response.url, title: !!title, description: !!description, canonical: resolvedCanonical, robots: robots || '(default indexable)', images: imageCount, missingAlt, internalLinks: pageLinks.length, jsonLd: jsonLd.length, invalidJsonLd, private: isPrivate };
    rows.push(row);
    if (!response.ok) failures.push(url + ' returned HTTP ' + response.status);
    if (response.url !== url) failures.push(url + ' redirected to ' + response.url);
    if (isPrivate) {
      if (!robots.includes('noindex')) failures.push(url + ' is private but missing noindex');
    } else {
      if (!title) failures.push(url + ' is missing title');
      if (!description) failures.push(url + ' is missing meta description');
      if (!canon) failures.push(url + ' is missing canonical');
      else if (resolvedCanonical !== url) failures.push(url + ' canonical mismatch: ' + resolvedCanonical);
      if (robots.includes('noindex')) failures.push(url + ' is public but marked noindex');
      if (!pageLinks.length) failures.push(url + ' has no internal links');
    }
    if (invalidJsonLd) failures.push(url + ' has invalid JSON-LD');
    if (missingAlt) failures.push(url + ' has ' + missingAlt + ' image(s) missing alt text');
  } catch (e) {
    failures.push(url + ' fetch failed: ' + e.message);
  }
});
const uniqueLinks = [...internalLinks].filter(u => !allUrls.includes(u));
const linkChecks = await pool(uniqueLinks, CONCURRENCY, async url => {
  try { const { response } = await get(url); if (!response.ok) failures.push('Internal link ' + url + ' returned HTTP ' + response.status); return { url, status: response.status }; }
  catch (e) { failures.push('Internal link ' + url + ' fetch failed: ' + e.message); return { url, status: 'ERROR' }; }
});
const passed = rows.filter(r => r.status >= 200 && r.status < 400).length;
const summary = [
  '# ChefNearby SEO audit',
  '',
  '- Sitemap URLs: ' + urls.length,
  '- Pages checked (including private noindex pages): ' + rows.length,
  '- Unique internal links checked: ' + linkChecks.length,
  '- Pages returning 2xx/3xx: ' + passed,
  '- Critical issues: ' + failures.length,
  '',
  '## Page report',
  '| URL | HTTP | Canonical | Robots | Images | Internal links |',
  '|---|---:|---|---|---:|---:|',
  ...rows.sort((a,b)=>a.url.localeCompare(b.url)).map(r=>'| '+r.url+' | '+r.status+' | '+(r.canonical||'MISSING')+' | '+r.robots+' | '+r.images+' | '+r.internalLinks+' |'),
  '',
  '## Internal link checks',
  ...linkChecks.map(r=>'- '+r.status+' '+r.url),
  '',
  '## Issues',
  ...(failures.length ? failures.map(x=>'- '+x) : ['- No critical issues detected.'])
].join('\n');
if (process.env.GITHUB_STEP_SUMMARY) {
  const fs = await import('node:fs/promises');
  await fs.appendFile(process.env.GITHUB_STEP_SUMMARY, summary + '\n');
}
console.log(summary);
if (failures.length) process.exitCode = 1;
