import crypto from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { COAST_BASE_PATH, COAST_ICONS, COAST_OG_IMAGES, COAST_SHARE_ROUTES } from '../src/lib/coast-routes.js';

export const COAST_RUNTIME_ROOT_FILES = [
  'assets/fonts/LICENSE-OFL.txt',
  'albums.js',
  'books.js',
  'fitness.js',
  'specimens.js',
];

export const COAST_RUNTIME_ENGINE_FILES = [
  'engine/ui/ui.js',
];

export const COAST_EXCLUDED_APP_PATHS = new Set([
  'experiments/coast/index.html',
  'experiments/coast/art/objects/materials.webp',
]);

export const COAST_ALLOWED_EXTENSIONS = new Set([
  '.js',
  '.css',
  '.png',
  '.webp',
  '.jpg',
  '.jpeg',
  '.svg',
  '.woff2',
]);

export const COAST_CORE_MODULE_PRELOADS = [
  'studio.js',
  'stage.js',
  'motion.js',
  'surfaces.js',
  'readers.js',
  'climate.js',
  'sea.js',
];

const FORBIDDEN_SEGMENT_NAMES = new Set([
  'tools',
  'test',
  'tests',
  'output',
  'drafts',
  'private',
  'secrets',
  'tmp',
  'node_modules',
]);

const FORBIDDEN_BASENAMES = new Set([
  'materials.webp',
]);

const FORBIDDEN_EXTENSIONS = new Set([
  '.map',
  '.md',
  '.py',
  '.ts',
  '.tsx',
  '.bak',
  '.orig',
  '.tmp',
  '.log',
  '.psd',
  '.xcf',
  '.zip',
  '.pdf',
  '.env',
]);

const PRIVACY_TEXT_RULES = [
  { name: 'local-path', pattern: /(?:\/Users\/|\/home\/|\/private\/tmp\/|\/var\/folders\/|[A-Z]:\\Users\\|file:\/\/)/g },
  { name: 'email', pattern: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g },
  { name: 'cn-phone', pattern: /(?<!\d)1[3-9]\d{9}(?!\d)/g },
  { name: 'cn-id', pattern: /(?<!\d)[1-9]\d{5}(?:19|20)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])\d{3}[\dXx](?!\d)/g },
  { name: 'local-host', pattern: /\b(?:localhost|127\.0\.0\.1|0\.0\.0\.0|192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3})\b/g },
  { name: 'secret-token', pattern: /\b(?:ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk-[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{35}|AKIA[0-9A-Z]{16})\b/g },
  { name: 'private-key', pattern: /-----BEGIN [A-Z ]*PRIVATE KEY-----/g },
];

export function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function toPosix(filePath) {
  return filePath.replaceAll('\\', '/');
}

function walkFiles(dir, baseDir) {
  const results = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const absPath = join(dir, entry.name);
    const relPath = toPosix(relative(baseDir, absPath));
    if (entry.isDirectory()) {
      results.push(...walkFiles(absPath, baseDir));
    } else if (entry.isFile()) {
      results.push(relPath);
    }
  }
  return results;
}

function isAllowedSubtreeFile(relPath) {
  const segments = relPath.split('/');
  if (segments.some((segment) => segment.startsWith('.') || FORBIDDEN_SEGMENT_NAMES.has(segment))) {
    return false;
  }
  const baseName = segments.at(-1);
  if (/^(?:check-|test-|spec-)/.test(baseName) || /\.(?:test|spec)\./.test(baseName)) {
    return false;
  }
  if (COAST_EXCLUDED_APP_PATHS.has(relPath)) {
    return false;
  }
  return COAST_ALLOWED_EXTENSIONS.has(extname(relPath).toLowerCase());
}

export function collectCoastRuntimeFiles(coastRoot) {
  const allFiles = walkFiles(coastRoot, coastRoot).sort();
  const included = [];
  const excluded = [];

  const exactAllowed = new Set([
    ...COAST_RUNTIME_ROOT_FILES,
    ...COAST_RUNTIME_ENGINE_FILES,
  ]);

  for (const relPath of allFiles) {
    const inExactAllowlist = exactAllowed.has(relPath);
    const inAllowedAssets = relPath.startsWith('assets/') && isAllowedSubtreeFile(relPath);
    const inAllowedApp = relPath.startsWith('experiments/coast/') && isAllowedSubtreeFile(relPath);

    if (inExactAllowlist || inAllowedAssets || inAllowedApp) {
      included.push(relPath);
    } else {
      excluded.push(relPath);
    }
  }

  return { included, excluded };
}

export function computeContentVersion(fileEntries) {
  const hash = crypto.createHash('sha256');
  const sorted = [...fileEntries].sort((a, b) => a.relPath.localeCompare(b.relPath));
  for (const entry of sorted) {
    hash.update(entry.relPath);
    hash.update('\0');
    hash.update(entry.buffer);
    hash.update('\0');
  }
  return hash.digest('hex').slice(0, 10);
}

export function rewriteCoastEntryUrl(rawUrl, versionDir) {
  if (
    !rawUrl ||
    rawUrl.startsWith('#') ||
    rawUrl.startsWith('/') ||
    /^(?:https?:|mailto:|tel:|data:|javascript:)/i.test(rawUrl)
  ) {
    return rawUrl;
  }
  if (rawUrl.startsWith('?')) {
    return `${COAST_BASE_PATH}${rawUrl}`;
  }
  const appBase = `${COAST_BASE_PATH}${versionDir}/experiments/coast/`;
  const resolved = new URL(rawUrl, `https://local.test${appBase}`);
  return resolved.pathname + resolved.search + resolved.hash;
}

function buildNoscriptStudioSummary(contentData) {
  const workItems = contentData.works
    .map((work) => `<li><a href="/coast/career/${escapeHtml(work.id)}/">${escapeHtml(work.title)}</a> — ${escapeHtml(work.impact)}（${escapeHtml(work.scope)}）</li>`)
    .join('\n          ');
  const projectItems = contentData.projects
    .map((project) => {
      const slug = project.url.split('/').pop().toLowerCase();
      return `<li><a href="/coast/projects/${escapeHtml(slug)}/">${escapeHtml(project.name)}</a> — ${escapeHtml(project.descriptionZh)}</li>`;
    })
    .join('\n          ');
  const bookNames = contentData.books.map((book) => `《${escapeHtml(book.title)}》`).join('、');
  const albumNames = contentData.albums.map((album) => `${escapeHtml(album.artist)}《${escapeHtml(album.title)}》`).join('、');

  return `<noscript>
      <section class="coast-static-summary" aria-label="滨海工作室静态摘要" style="max-width:780px;margin:24px auto;padding:24px;background:#fcf1d6;color:#202f3e;border:2px solid #543626;line-height:1.75">
        <h1>Kenny.OS · 错层滨海工作室</h1>
        <p>启用 JavaScript 可进入完整的错层滨海像素工作室。你也可以通过下方静态分享页直接查看各空间摘要：</p>
        <ul>
          <li><a href="/coast/career/">工作间 · 个人履历</a>与<a href="/coast/timeline/">职业足迹</a></li>
          <li><a href="/coast/projects/">工作间 · 开源项目</a>（${contentData.projects.length} 项）</li>
          <li><a href="/coast/writing/">工作间 · 写作与手稿</a>（${contentData.articles.length} 篇文章）</li>
          <li><a href="/coast/library/">书房</a>（${bookNames}）与<a href="/coast/specimens/">标本匣</a></li>
          <li><a href="/coast/music/">影音室</a>（${albumNames}）</li>
          <li><a href="/coast/training/">训练室 · 运动节律板</a></li>
        </ul>
        <h2>代表工程交付（7 项）</h2>
        <ul>
          ${workItems}
        </ul>
        <h2>开源项目（${contentData.projects.length} 项）</h2>
        <ul>
          ${projectItems}
        </ul>
        <p><a href="/zh/">返回中文主页</a> · <a href="/">English Home</a></p>
      </section>
    </noscript>`;
}

export function renderCoastEntryHtml({ sourceHtml, versionDir, siteOrigin, contentData, availableAppModules }) {
  const canonicalUrl = new URL(COAST_BASE_PATH, siteOrigin).href;
  const enUrl = `${canonicalUrl}?lang=en`;
  const ogMeta = COAST_OG_IMAGES.studio;
  const ogImageUrl = new URL(`${COAST_BASE_PATH}${ogMeta.file}`, siteOrigin).href;
  const appBasePath = `${COAST_BASE_PATH}${versionDir}/experiments/coast/`;

  const titleMatch = sourceHtml.match(/<title>([\s\S]*?)<\/title>/i);
  const descriptionMatch = sourceHtml.match(/<meta\s+name="description"\s+content="([^"]*)"\s*\/?>/i);
  const pageTitle = titleMatch ? titleMatch[1].trim() : 'Kenny.OS · 错层滨海工作室';
  const pageDescription = descriptionMatch
    ? descriptionMatch[1].trim()
    : '在 Kenny 的滨海工作室里翻书、换唱片、查看项目与手稿，或陪三花猫和吉娃娃玩一会儿。';

  let html = sourceHtml.replace(/(href|src|srcset)="([^"]+)"/g, (full, attr, url) => {
    return `${attr}="${rewriteCoastEntryUrl(url, versionDir)}"`;
  });

  const iconLinks = [
    `<link rel="icon" type="image/png" sizes="64x64" href="${COAST_BASE_PATH}icon-64.png" />`,
    `<link rel="icon" type="image/png" sizes="32x32" href="${COAST_BASE_PATH}icon-32.png" />`,
    `<link rel="apple-touch-icon" sizes="180x180" href="${COAST_BASE_PATH}apple-touch-icon.png" />`,
  ].join('\n    ');

  if (/<link\s+rel="icon"[^>]*\/?>/i.test(html)) {
    html = html.replace(/<link\s+rel="icon"[^>]*\/?>/i, iconLinks);
  } else {
    html = html.replace(/<\/head>/i, `    ${iconLinks}\n  </head>`);
  }

  html = html.replace(
    /(<link\s+rel="preload"\s+as="image"\s+href="[^"]*\/art\/rooms\/studio\.webp")(\s*\/?>)/i,
    (match, start, end) => (start.includes('fetchpriority=') ? match : `${start} fetchpriority="high"${end}`),
  );
  html = html.replace(
    /(<img\s+id="interior"[^>]*?)(\s*\/?>)/i,
    (match, start, end) => (start.includes('fetchpriority=') ? match : `${start} fetchpriority="high" decoding="async"${end}`),
  );

  const modulePreloads = COAST_CORE_MODULE_PRELOADS
    .filter((file) => availableAppModules.has(`experiments/coast/${file}`))
    .map((file) => `<link rel="modulepreload" href="${appBasePath}${file}" />`)
    .join('\n    ');

  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: pageTitle,
    description: pageDescription,
    url: canonicalUrl,
    inLanguage: ['zh-CN', 'en'],
    image: ogImageUrl,
    author: {
      '@type': 'Person',
      name: 'Kenny Wu',
      url: new URL('/', siteOrigin).href,
    },
  });

  const headInjections = [
    `<link rel="canonical" href="${canonicalUrl}" />`,
    `<link rel="alternate" hreflang="zh-CN" href="${canonicalUrl}" />`,
    `<link rel="alternate" hreflang="en" href="${enUrl}" />`,
    `<link rel="alternate" hreflang="x-default" href="${canonicalUrl}" />`,
    `<meta property="og:title" content="${escapeHtml(pageTitle)}" />`,
    `<meta property="og:description" content="${escapeHtml(pageDescription)}" />`,
    `<meta property="og:url" content="${canonicalUrl}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:locale" content="zh_CN" />`,
    `<meta property="og:locale:alternate" content="en_US" />`,
    `<meta property="og:site_name" content="Kenny.OS" />`,
    `<meta property="og:image" content="${ogImageUrl}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${escapeHtml(ogMeta.alt)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtml(pageTitle)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(pageDescription)}" />`,
    `<meta name="twitter:image" content="${ogImageUrl}" />`,
    modulePreloads,
    `<script type="application/ld+json">${jsonLd}</script>`,
  ]
    .filter(Boolean)
    .join('\n    ');

  html = html.replace(/<\/head>/i, `    ${headInjections}\n  </head>`);
  html = html.replace(/<\/body>/i, `    ${buildNoscriptStudioSummary(contentData)}\n  </body>`);

  return html;
}

function buildShareBodyDetails(route, contentData) {
  if (route.kind === 'career-work') {
    const work = contentData.works.find((item) => item.id === route.workId);
    if (!work) return '';
    return `
        <p class="lead">${escapeHtml(work.lead)}</p>
        <p class="meta"><strong>${escapeHtml(work.impact)}</strong> · ${escapeHtml(work.scope)}</p>
        <p>${escapeHtml(work.duty)}</p>
        <p>${escapeHtml(work.result)}</p>
        <p>${escapeHtml(work.method)}</p>${work.evidence ? `\n        <p>${escapeHtml(work.evidence)}</p>` : ''}`;
  }
  if (route.kind === 'career-index') {
    const items = contentData.works
      .map((work) => `<li><a href="/coast/career/${escapeHtml(work.id)}/">${escapeHtml(work.title)}</a> · ${escapeHtml(work.impact)}</li>`)
      .join('\n          ');
    return `
        <p>覆盖互动剧本创作、短剧智能剪辑、AI 漫剧分镜自动化、Drama Atlas、商品文案风格化、企业问答与智能搜索七项工程实践。</p>
        <ul>
          ${items}
        </ul>`;
  }
  if (route.kind === 'timeline') {
    const items = contentData.positions
      .map((pos) => `<li><strong>${escapeHtml(pos.period)} · ${escapeHtml(pos.role)}</strong>：${escapeHtml(pos.heading)} — ${escapeHtml(pos.account)}</li>`)
      .join('\n          ');
    return `
        <ul>
          ${items}
        </ul>`;
  }
  if (route.kind === 'projects-index') {
    const items = contentData.projects
      .map((project) => {
        const slug = project.url.split('/').pop().toLowerCase();
        return `<li><a href="/coast/projects/${escapeHtml(slug)}/">${escapeHtml(project.name)}</a>（${escapeHtml(project.language)}）— ${escapeHtml(project.descriptionZh)}</li>`;
      })
      .join('\n          ');
    return `
        <ul>
          ${items}
        </ul>`;
  }
  if (route.kind === 'project') {
    const project = contentData.projects.find((item) => item.url.split('/').pop().toLowerCase() === route.projectSlug);
    if (!project) return '';
    return `
        <p class="meta">${escapeHtml(project.language)} · ${escapeHtml(project.steps.join(' → '))}</p>
        <p>${escapeHtml(project.descriptionZh)}</p>
        <p><a href="${escapeHtml(project.url)}" target="_blank" rel="noopener noreferrer">在 GitHub 查看 ${escapeHtml(project.name)} ↗</a></p>`;
  }
  if (route.kind === 'library') {
    const items = contentData.books
      .map((book) => `<li><strong>《${escapeHtml(book.title)}》</strong>（${escapeHtml(book.author)} · ${escapeHtml(book.statsLabel)}）— ${escapeHtml(book.highlights[0])}</li>`)
      .join('\n          ');
    return `
        <ul>
          ${items}
        </ul>`;
  }
  if (route.kind === 'specimens') {
    const items = contentData.specimens
      .map((pair) => `<li><strong>${escapeHtml(pair.theme)}</strong>：${escapeHtml(pair.e.title)} / ${escapeHtml(pair.s.title)}</li>`)
      .join('\n          ');
    return `
        <ul>
          ${items}
        </ul>`;
  }
  if (route.kind === 'music') {
    const items = contentData.albums
      .map((album) => `<li><strong>${escapeHtml(album.artist)}《${escapeHtml(album.title)}》</strong>（${escapeHtml(album.year)} · ${escapeHtml(album.genre)}）— ${escapeHtml(album.note)}</li>`)
      .join('\n          ');
    return `
        <ul>
          ${items}
        </ul>`;
  }
  if (route.kind === 'writing') {
    const items = contentData.articles
      .slice(0, 8)
      .map((article) => `<li><a href="${escapeHtml(article.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(article.title)}</a>（${escapeHtml(article.date)}）</li>`)
      .join('\n          ');
    return `
        <p>共收录 ${contentData.articles.length} 篇智能体、上下文工程与记忆机制深度文章及 6 条随笔摘录。</p>
        <ul>
          ${items}
        </ul>`;
  }
  if (route.kind === 'training') {
    const items = contentData.fitnessModes
      .map((mode) => `<li><strong>${escapeHtml(mode.label)}</strong> — ${escapeHtml(mode.note)}</li>`)
      .join('\n          ');
    return `
        <ul>
          ${items}
        </ul>`;
  }
  return '';
}

export function renderCoastSharePageHtml({ route, siteOrigin, contentData }) {
  const canonicalUrl = new URL(route.path, siteOrigin).href;
  const enUrl = `${canonicalUrl}?lang=en`;
  const ogMeta = COAST_OG_IMAGES[route.ogKey] ?? COAST_OG_IMAGES.studio;
  const ogImageUrl = new URL(`${COAST_BASE_PATH}${ogMeta.file}`, siteOrigin).href;
  const detailsHtml = buildShareBodyDetails(route, contentData);

  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: route.title,
    description: route.description,
    url: canonicalUrl,
    inLanguage: ['zh-CN', 'en'],
    image: ogImageUrl,
    isPartOf: {
      '@type': 'WebSite',
      name: 'Kenny.OS · 错层滨海工作室',
      url: new URL(COAST_BASE_PATH, siteOrigin).href,
    },
  });

  // Use location.replace so browser Back/Forward never traps visitors on the share route.
  const redirectScript = `(function(){var target=${JSON.stringify(route.hash)};var hash=window.location.hash||target;window.location.replace(${JSON.stringify(COAST_BASE_PATH)}+window.location.search+hash)})();`;

  return `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>${escapeHtml(route.title)}</title>
    <meta name="description" content="${escapeHtml(route.description)}" />
    <link rel="canonical" href="${canonicalUrl}" />
    <link rel="alternate" hreflang="zh-CN" href="${canonicalUrl}" />
    <link rel="alternate" hreflang="en" href="${enUrl}" />
    <link rel="alternate" hreflang="x-default" href="${canonicalUrl}" />
    <link rel="icon" type="image/png" sizes="64x64" href="${COAST_BASE_PATH}icon-64.png" />
    <link rel="icon" type="image/png" sizes="32x32" href="${COAST_BASE_PATH}icon-32.png" />
    <link rel="apple-touch-icon" sizes="180x180" href="${COAST_BASE_PATH}apple-touch-icon.png" />
    <meta property="og:title" content="${escapeHtml(route.title)}" />
    <meta property="og:description" content="${escapeHtml(route.description)}" />
    <meta property="og:url" content="${canonicalUrl}" />
    <meta property="og:type" content="article" />
    <meta property="og:locale" content="zh_CN" />
    <meta property="og:locale:alternate" content="en_US" />
    <meta property="og:site_name" content="Kenny.OS" />
    <meta property="og:image" content="${ogImageUrl}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${escapeHtml(ogMeta.alt)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(route.title)}" />
    <meta name="twitter:description" content="${escapeHtml(route.description)}" />
    <meta name="twitter:image" content="${ogImageUrl}" />
    <script type="application/ld+json">${jsonLd}</script>
    <script>${redirectScript}</script>
    <style>
      body{margin:0;padding:28px 18px;background:#203b43;color:#202f3e;font:15px/1.75 ui-sans-serif,system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif}
      main{max-width:740px;margin:0 auto;padding:28px;background:#fcf1d6;border:3px solid #36261c;box-shadow:0 0 0 3px #e5b777,0 12px 40px #08191e99}
      h1{margin:0 0 10px;font:700 24px/1.35 Georgia,"Songti SC",serif}
      p,li{margin:8px 0}
      .meta{color:#135551;font-size:14px}
      .lead{padding-left:12px;border-left:3px solid #c8a26a}
      nav{margin-top:20px;padding-top:14px;border-top:1px dashed #bb946a;display:flex;flex-wrap:wrap;gap:12px}
      a{color:#11605a;font-weight:600;text-decoration:none}
      a:hover{text-decoration:underline}
    </style>
  </head>
  <body>
    <main>
      <h1>${escapeHtml(route.heading)}</h1>
      <p>${escapeHtml(route.description)}</p>${detailsHtml}
      <nav aria-label="滨海工作室入口">
        <a href="/coast/">进入滨海工作室</a>
        <a href="/coast/career/">个人履历</a>
        <a href="/coast/projects/">开源项目</a>
        <a href="/coast/library/">书房</a>
        <a href="/coast/music/">影音室</a>
        <a href="/coast/writing/">写作</a>
        <a href="/coast/training/">训练室</a>
        <a href="/zh/">中文主页</a>
        <a href="/">English Home</a>
      </nav>
    </main>
  </body>
</html>
`;
}

export function detectPngMetadataChunks(buffer) {
  if (buffer.length < 8 || buffer.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') {
    return [];
  }
  const found = [];
  let offset = 8;
  while (offset + 12 <= buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.subarray(offset + 4, offset + 8).toString('ascii');
    if (type === 'tEXt' || type === 'iTXt' || type === 'zTXt' || type === 'eXIf') {
      found.push(type);
    }
    offset += 12 + length;
  }
  return found;
}

export function detectJpegMetadataMarkers(buffer) {
  if (buffer.length < 4 || buffer[0] !== 0xff || buffer[1] !== 0xd8) {
    return [];
  }
  const latin = buffer.toString('latin1');
  const found = [];
  if (latin.includes('Exif\0\0')) found.push('EXIF');
  if (latin.includes('http://ns.adobe.com/xap/')) found.push('XMP');
  if (latin.includes('Photoshop 3.0')) found.push('IPTC');
  return found;
}

export function detectWebpMetadataChunks(buffer) {
  if (buffer.length < 12 || buffer.subarray(0, 4).toString('ascii') !== 'RIFF' || buffer.subarray(8, 12).toString('ascii') !== 'WEBP') {
    return [];
  }
  const found = [];
  let offset = 12;
  while (offset + 8 <= buffer.length) {
    const type = buffer.subarray(offset, offset + 4).toString('ascii');
    const size = buffer.readUInt32LE(offset + 4);
    if (type === 'EXIF' || type === 'XMP ') {
      found.push(type.trim());
    }
    offset += 8 + size + (size % 2);
  }
  return found;
}

export function readPngDimensions(buffer) {
  if (buffer.length < 24 || buffer.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') {
    throw new Error('Invalid PNG header');
  }
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
  };
}

export function readJpegDimensions(buffer) {
  if (buffer.length < 4 || buffer[0] !== 0xff || buffer[1] !== 0xd8) {
    throw new Error('Invalid JPEG header');
  }
  let offset = 2;
  while (offset + 4 < buffer.length) {
    if (buffer[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    const marker = buffer[offset + 1];
    if (marker === 0xd9 || marker === 0xda) break;
    const length = buffer.readUInt16BE(offset + 2);
    const isSof = (marker >= 0xc0 && marker <= 0xc3) || (marker >= 0xc5 && marker <= 0xc7) || (marker >= 0xc9 && marker <= 0xcb) || (marker >= 0xcd && marker <= 0xcf);
    if (isSof && offset + 9 <= buffer.length) {
      return {
        height: buffer.readUInt16BE(offset + 5),
        width: buffer.readUInt16BE(offset + 7),
      };
    }
    offset += 2 + length;
  }
  throw new Error('JPEG SOF marker not found');
}

export function scanPublishDirectory(coastDistDir) {
  const issues = [];
  const files = walkFiles(coastDistDir, coastDistDir).sort();

  for (const relPath of files) {
    const segments = relPath.split('/');
    const baseName = segments.at(-1);
    const ext = extname(relPath).toLowerCase();

    if (segments.some((segment) => segment.startsWith('.') || FORBIDDEN_SEGMENT_NAMES.has(segment))) {
      issues.push(`forbidden-path:${relPath}`);
      continue;
    }
    if (FORBIDDEN_BASENAMES.has(baseName)) {
      issues.push(`forbidden-historical-file:${relPath}`);
      continue;
    }
    if (FORBIDDEN_EXTENSIONS.has(ext)) {
      issues.push(`forbidden-extension:${relPath}`);
      continue;
    }

    const absPath = join(coastDistDir, relPath);
    const buffer = readFileSync(absPath);

    if (ext === '.html' || ext === '.js' || ext === '.css' || ext === '.svg' || ext === '.json') {
      const text = buffer.toString('utf8');
      for (const rule of PRIVACY_TEXT_RULES) {
        const matches = text.match(rule.pattern);
        if (matches && matches.length > 0) {
          issues.push(`privacy-${rule.name}:${relPath}`);
        }
      }
    } else if (ext === '.png') {
      const chunks = detectPngMetadataChunks(buffer);
      if (chunks.length > 0) {
        issues.push(`png-metadata:${relPath}:${chunks.join(',')}`);
      }
    } else if (ext === '.jpg' || ext === '.jpeg') {
      const markers = detectJpegMetadataMarkers(buffer);
      if (markers.length > 0) {
        issues.push(`jpeg-metadata:${relPath}:${markers.join(',')}`);
      }
    } else if (ext === '.webp') {
      const chunks = detectWebpMetadataChunks(buffer);
      if (chunks.length > 0) {
        issues.push(`webp-metadata:${relPath}:${chunks.join(',')}`);
      }
    }
  }

  return { fileCount: files.length, files, issues };
}

export function expectedCoastShareRoutes() {
  return COAST_SHARE_ROUTES;
}

export function expectedCoastIcons() {
  return COAST_ICONS;
}

export function expectedCoastOgImages() {
  return Object.values(COAST_OG_IMAGES);
}
