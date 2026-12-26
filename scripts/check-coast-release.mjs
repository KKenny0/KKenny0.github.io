import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { COAST_BASE_PATH, COAST_ICONS, COAST_OG_IMAGES, COAST_SHARE_ROUTES, coastSitemapPaths } from '../src/lib/coast-routes.js';
import { readJpegDimensions, readPngDimensions, scanPublishDirectory } from './coast-release-lib.mjs';

const SITE_ORIGIN = 'https://kkenny0.github.io/';
const MAX_COAST_RUNTIME_BYTES = 13 * 1024 * 1024;

function walkFiles(dir, baseDir) {
  const results = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const absPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(absPath, baseDir));
    } else if (entry.isFile()) {
      results.push(relative(baseDir, absPath).replaceAll('\\', '/'));
    }
  }
  return results;
}

function assertLocalDistAsset(distDir, urlPath, context) {
  const cleanPath = urlPath.split(/[?#]/)[0].replace(/^\//, '');
  let target = join(distDir, cleanPath);
  if (urlPath.split(/[?#]/)[0].endsWith('/')) {
    target = join(target, 'index.html');
  }
  assert.ok(existsSync(target), `${context}: missing target ${urlPath}`);
}

export async function checkCoastRelease(options = {}) {
  const repoRoot = options.repoRoot ?? fileURLToPath(new URL('..', import.meta.url));
  const distDir = options.distDir ?? join(repoRoot, 'dist');
  const coastRoot = join(repoRoot, 'coast');
  const coastDistDir = join(distDir, 'coast');

  assert.ok(existsSync(join(distDir, 'index.html')), 'dist/index.html missing — run `npm run build` first');
  assert.ok(existsSync(join(coastDistDir, 'index.html')), 'dist/coast/index.html missing — run `npm run build` first');

  const entryHtml = readFileSync(join(coastDistDir, 'index.html'), 'utf8');
  const entryModule = entryHtml.match(/src="\/coast\/(v-[0-9a-f]{10})\/experiments\/coast\/studio\.js"/);
  assert.ok(entryModule, 'missing versioned studio module');
  const versionDir = entryModule[1];
  const versionOutDir = join(coastDistDir, versionDir);
  assert.ok(existsSync(versionOutDir), `version directory missing: ${versionDir}`);

  const versionDirs = readdirSync(coastDistDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name.startsWith('v-'))
    .map((entry) => entry.name);
  assert.deepEqual(versionDirs, [versionDir], `expected single clean version directory, found: ${versionDirs.join(', ')}`);

  assert.ok(entryHtml.includes('<link rel="canonical" href="https://kkenny0.github.io/coast/" />'), 'coast canonical missing');
  assert.ok(entryHtml.includes('hreflang="zh-CN" href="https://kkenny0.github.io/coast/"'), 'coast zh-CN hreflang missing');
  assert.ok(entryHtml.includes('hreflang="en" href="https://kkenny0.github.io/coast/?lang=en"'), 'coast en hreflang missing');
  assert.ok(entryHtml.includes('hreflang="x-default" href="https://kkenny0.github.io/coast/"'), 'coast x-default hreflang missing');
  assert.ok(entryHtml.includes('property="og:image" content="https://kkenny0.github.io/coast/og-coast.jpg"'), 'coast og:image missing');
  assert.ok(entryHtml.includes('property="og:image:width" content="1200"'), 'coast og:image:width missing');
  assert.ok(entryHtml.includes('property="og:image:height" content="630"'), 'coast og:image:height missing');
  assert.ok(entryHtml.includes('<noscript>'), 'coast entry missing static <noscript> summary');
  assert.doesNotMatch(entryHtml, /<meta\s+name="robots"\s+content="[^"]*noindex/i, 'coast entry must remain indexable');

  for (const [, attrUrl] of entryHtml.matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (/^(?:https?:|mailto:|data:)/.test(attrUrl) || attrUrl === '#') continue;
    assertLocalDistAsset(distDir, attrUrl, 'dist/coast/index.html');
  }

  assert.doesNotMatch(entryHtml, /<base\s/i);

  const runtimeFiles = walkFiles(versionOutDir, versionOutDir);
  let runtimeBytes = 0;
  for (const relPath of runtimeFiles) {
    runtimeBytes += statSync(join(versionOutDir, relPath)).size;
  }
  assert.ok(
    runtimeBytes <= MAX_COAST_RUNTIME_BYTES,
    `dist/coast/${versionDir} payload ${(runtimeBytes / (1024 * 1024)).toFixed(2)} MB exceeds ${(MAX_COAST_RUNTIME_BYTES / (1024 * 1024)).toFixed(0)} MB budget`,
  );

  // Verify every ES import and CSS url(...) inside the published versioned runtime resolves cleanly.
  for (const relPath of runtimeFiles) {
    const absPath = join(versionOutDir, relPath);
    const ext = extname(relPath).toLowerCase();
    if (ext === '.js') {
      const source = readFileSync(absPath, 'utf8');
      for (const [, specifier] of source.matchAll(/\bfrom\s+["'](\.[^"']+)["']/g)) {
        const resolved = join(dirname(absPath), specifier);
        assert.ok(existsSync(resolved), `${relPath}: broken ESM import ${specifier}`);
      }
    } else if (ext === '.css') {
      const source = readFileSync(absPath, 'utf8');
      for (const [, rawTarget] of source.matchAll(/url\(\s*['"]?([^)'"\s]+)['"]?\s*\)/g)) {
        if (/^(?:data:|https?:)/.test(rawTarget)) continue;
        const resolved = join(dirname(absPath), rawTarget);
        assert.ok(existsSync(resolved), `${relPath}: broken CSS url(${rawTarget})`);
      }
    }
  }

  // Verify dynamic data-driven assets referenced by coast/ JS exist inside the versioned directory.
  const [{ works }, { articles, projects }, { BOOKS }, { ALBUMS }] = await Promise.all([
    import(pathToFileURL(join(coastRoot, 'experiments/coast/career.js')).href),
    import(pathToFileURL(join(coastRoot, 'experiments/coast/desk.js')).href),
    import(pathToFileURL(join(coastRoot, 'books.js')).href),
    import(pathToFileURL(join(coastRoot, 'albums.js')).href),
  ]);

  const appDir = join(versionOutDir, 'experiments/coast');
  const requiredDynamicPaths = [
    'experiments/coast/art/rooms/studio.webp',
    'experiments/coast/art/rooms/studio-small.webp',
    ...BOOKS.flatMap((book) => [
      `assets/covers/book_${book.id}.png`,
      `assets/covers/raw/book_${book.id}.jpg`,
    ]),
    ...ALBUMS.flatMap((album) => [
      `assets/covers/album_${album.id}.png`,
      `assets/covers/raw/album_${album.id}.jpg`,
    ]),
    ...['studio', 'library', 'listening', 'desk', 'training'].map((room) => `experiments/coast/art/rooms/${room}.webp`),
    ...['bay', 'water', 'aperture', 'sunset', 'interior', 'people', 'keys', 'flask'].map((name) => `experiments/coast/${name}.png`),
    ...['catwalk', 'catrun', 'dogwalk', 'dogrun'].map((name) => `experiments/coast/art/animals/${name}.png`),
    ...['actions', 'pets', 'pet-actions', 'diagonal', 'art/animals/poses', 'art/objects/items', 'art/characters/figures', 'finish'].map(name => `experiments/coast/${name}.webp`),
    'assets/fonts/LICENSE-OFL.txt',
    ...works.map((work) => `experiments/coast/art/archive/${work.id}.webp`),
    ...works.filter((work) => work.plate).map((work) => `assets/media/${work.plate}.webp`),
    ...projects.map((project) => `experiments/coast/art/projects/${project.url.split('/').pop().toLowerCase()}.webp`),
    ...articles.map((_, index) => `experiments/coast/art/writing/${index + 1}.webp`),
    'experiments/coast/art/writing/index.webp',
    'assets/media/videowipe-before.jpg',
    'assets/media/videowipe-after.jpg',
  ];
  for (const relPath of requiredDynamicPaths) {
    assert.ok(existsSync(join(versionOutDir, relPath)), `missing runtime dynamic asset: ${relPath}`);
  }
  assert.ok(existsSync(join(appDir, 'studio.js')), 'missing studio.js in versioned app dir');

  // Verify OG images (1200x630) and pixel icons.
  for (const og of Object.values(COAST_OG_IMAGES)) {
    const ogPath = join(coastDistDir, og.file);
    assert.ok(existsSync(ogPath), `missing OG image: ${og.file}`);
    const dims = readJpegDimensions(readFileSync(ogPath));
    assert.deepEqual(dims, { width: 1200, height: 630 }, `${og.file} must be 1200x630`);
  }
  for (const icon of COAST_ICONS) {
    const iconPath = join(coastDistDir, icon.file);
    assert.ok(existsSync(iconPath), `missing icon: ${icon.file}`);
    const dims = readPngDimensions(readFileSync(iconPath));
    assert.deepEqual(dims, { width: icon.size, height: icon.size }, `${icon.file} must be ${icon.size}x${icon.size}`);
  }

  // Verify all 7 career works and 6 open-source projects are covered by static share pages.
  for (const work of works) {
    assert.ok(
      COAST_SHARE_ROUTES.some((route) => route.path === `/coast/career/${work.id}/` && route.hash === `#3/career/${work.id}`),
      `missing share route for career work ${work.id}`,
    );
  }
  for (const project of projects) {
    const slug = project.url.split('/').pop().toLowerCase();
    assert.ok(
      COAST_SHARE_ROUTES.some((route) => route.path === `/coast/projects/${slug}/` && route.hash === `#3/projects/${slug}`),
      `missing share route for project ${slug}`,
    );
  }

  for (const route of COAST_SHARE_ROUTES) {
    const subPath = route.path.replace(/^\/coast\//, '').replace(/\/$/, '');
    const sharePath = join(coastDistDir, subPath, 'index.html');
    assert.ok(existsSync(sharePath), `missing share page: ${route.path}`);
    const html = readFileSync(sharePath, 'utf8');
    const canonical = new URL(route.path, SITE_ORIGIN).href;
    const ogFile = (COAST_OG_IMAGES[route.ogKey] ?? COAST_OG_IMAGES.studio).file;
    assert.ok(html.includes(`<link rel="canonical" href="${canonical}" />`), `${route.path}: canonical mismatch`);
    assert.ok(html.includes(`hreflang="en" href="${canonical}?lang=en"`), `${route.path}: en hreflang missing`);
    assert.ok(html.includes(`property="og:image" content="${new URL(`${COAST_BASE_PATH}${ogFile}`, SITE_ORIGIN).href}"`), `${route.path}: og:image missing`);
    assert.doesNotMatch(html, /<meta\s+name="robots"\s+content="[^"]*noindex/i, `${route.path}: must be indexable`);
    assert.doesNotMatch(html, /<meta\s+http-equiv="refresh"/i, `${route.path}: must use location.replace rather than meta refresh`);
    assert.doesNotMatch(html, /href="[^"]*#[^"]+"/, `${route.path}: HTML href must not embed non-anchor hashes`);
    assert.ok(html.includes(JSON.stringify(route.hash)), route.path);
  }

  // Verify sitemap includes /coast/ and all share pages, with no versioned asset URLs or query strings.
  const sitemapPath = join(distDir, 'sitemap.xml');
  assert.ok(existsSync(sitemapPath), 'dist/sitemap.xml missing');
  const sitemapXml = readFileSync(sitemapPath, 'utf8');
  for (const routePath of coastSitemapPaths()) {
    const loc = new URL(routePath, SITE_ORIGIN).href;
    assert.ok(sitemapXml.includes(`<loc>${loc}</loc>`), `sitemap.xml missing ${loc}`);
  }
  assert.doesNotMatch(sitemapXml, /\/coast\/v-/, 'sitemap.xml must not expose internal version directories');
  assert.doesNotMatch(sitemapXml, /\/coast\/[^<]*\?lang=/, 'sitemap.xml must list clean canonical coast URLs');

  // Verify EN and ZH homepages include low-interference studio entry and preserve existing prototypes.
  const enHome = readFileSync(join(distDir, 'index.html'), 'utf8');
  const zhHome = readFileSync(join(distDir, 'zh/index.html'), 'utf8');
  assert.ok(enHome.includes('href="/coast/?lang=en"'), 'EN homepage missing /coast/?lang=en entry');
  assert.ok(zhHome.includes('href="/coast/?lang=zh"'), 'ZH homepage missing /coast/?lang=zh entry');

  for (const preserved of ['studio/index.html', 'zh/studio/index.html', 'workbench/index.html', 'zh/workbench/index.html', 'prototype/index.html', 'zh/prototype/index.html']) {
    assert.ok(existsSync(join(distDir, preserved)), `preserved route missing: ${preserved}`);
  }

  // Verify privacy & publish directory hygiene.
  const scan = scanPublishDirectory(coastDistDir);
  assert.deepEqual(scan.issues, [], `privacy/hygiene violations in dist/coast/: ${scan.issues.join(', ')}`);

  return {
    versionDir,
    runtimeFileCount: runtimeFiles.length,
    runtimeBytes,
    shareRouteCount: COAST_SHARE_ROUTES.length,
    totalPublishFiles: scan.fileCount,
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const result = await checkCoastRelease();
  console.log(
    `PASS: coast release (${result.versionDir}) verified — ${result.runtimeFileCount} runtime files (${(result.runtimeBytes / (1024 * 1024)).toFixed(2)} MB), ${result.shareRouteCount} share routes, OG/icons, sitemap, bilingual home entries, hash navigation, and privacy filter.`,
  );
}
