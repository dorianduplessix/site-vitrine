import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve('dist');
const pages = [];
const walk = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(file);
    else if (entry.name.endsWith('.html')) pages.push(file);
  }
};
walk(root);
const broken = [];
const existsForPublicUrl = (url) => {
  const clean = decodeURIComponent(url.split(/[?#]/, 1)[0]).replace(/^\/+/, '').replace(/\/$/, '');
  if (!clean) return fs.existsSync(path.join(root, 'index.html'));
  const candidates = [clean, `${clean}.html`, path.join(clean, 'index.html')];
  return candidates.some((candidate) => fs.existsSync(path.join(root, candidate)));
};

for (const page of pages) {
  const html = fs.readFileSync(page, 'utf8');
  const targets = [
    ...[...html.matchAll(/(?:href|src)="(\/[^"#]+)"/g)].map((match) => match[1]),
    ...[...html.matchAll(/srcset="([^"]+)"/g)].flatMap((match) => match[1].split(',').map((item) => item.trim().split(/\s+/, 1)[0])).filter((url) => url.startsWith('/'))
  ];
  for (const target of targets) {
    if (!existsForPublicUrl(target)) broken.push({ page: path.relative(root, page), target });
  }
  if (!/<h1[ >]/.test(html)) broken.push({ page: path.relative(root, page), target: 'missing h1' });
  if (!/<meta name="viewport"/.test(html)) broken.push({ page: path.relative(root, page), target: 'missing viewport' });
}
const read = file => fs.readFileSync(path.join(root,file),'utf8');
const redirects = new Map();
for(const line of read('_redirects').split(/\r?\n/)){
  if(!line.startsWith('/'))continue;
  const [from,to,status]=line.split(/\s+/);
  if(redirects.has(from)||from===to||!existsForPublicUrl(to)||status!=='301!'){
    broken.push({page:from,target:to});
  }
  redirects.set(from,to);
}
const urls=[...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>new URL(m[1]).pathname);
for(const route of urls){
  const variant=(route==='/'?'/index':route)+'.html';
  if(redirects.get(variant)!==route||redirects.has(route)||!existsForPublicUrl(route)){
    broken.push({page:variant,target:route});
  }
}
console.log(JSON.stringify({ pages: pages.length, sitemap:urls.length, redirects:redirects.size, broken }, null, 2));
if (broken.length) process.exit(1);
