import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import sharp from 'sharp';
import { COAST_ICONS, COAST_OG_IMAGES, COAST_SHARE_ROUTES } from '../src/lib/coast-routes.js';
import {
  collectCoastRuntimeFiles,
  computeContentVersion,
  detectJpegMetadataMarkers,
  detectPngMetadataChunks,
  renderCoastEntryHtml,
  renderCoastSharePageHtml,
  scanPublishDirectory,
} from './coast-release-lib.mjs';

const SITE_ORIGIN = 'https://kkenny0.github.io/';
const OG_WIDTH = 1200;
const OG_HEIGHT = 630;

async function optimizeRuntimeAsset(relPath, rawBuffer) {
  const ext = extname(relPath).toLowerCase();

  if (ext === '.jpg' || ext === '.jpeg') {
    const hasMeta = detectJpegMetadataMarkers(rawBuffer).length > 0;
    const optimized = await sharp(rawBuffer)
      .jpeg({ quality: 84, mozjpeg: true, progressive: true })
      .toBuffer();
    return hasMeta || optimized.length < rawBuffer.length ? optimized : rawBuffer;
  }

  if (ext === '.png') {
    const hasMeta = detectPngMetadataChunks(rawBuffer).length > 0;
    // Keep lossless RGBA without palette quantization so canvas getImageData masks stay bit-exact.
    const optimized = await sharp(rawBuffer)
      .png({ compressionLevel: 9, effort: 8, palette: false })
      .toBuffer();
    return hasMeta || optimized.length < rawBuffer.length ? optimized : rawBuffer;
  }

  return rawBuffer;
}

async function loadCoastContentData(coastRoot) {
  const [{ positions, works }, { articles, projects }, { BOOKS }, { ALBUMS }, { FITNESS_MODES }, { SPECIMEN_PAIRS }] =
    await Promise.all([
      import(pathToFileURL(join(coastRoot, 'experiments/coast/career.js')).href),
      import(pathToFileURL(join(coastRoot, 'experiments/coast/desk.js')).href),
      import(pathToFileURL(join(coastRoot, 'books.js')).href),
      import(pathToFileURL(join(coastRoot, 'albums.js')).href),
      import(pathToFileURL(join(coastRoot, 'fitness.js')).href),
      import(pathToFileURL(join(coastRoot, 'specimens.js')).href),
    ]);

  return {
    positions,
    works,
    articles,
    projects,
    books: BOOKS,
    albums: ALBUMS,
    fitnessModes: FITNESS_MODES,
    specimens: SPECIMEN_PAIRS,
  };
}

async function generateOgAndIcons(coastRoot, coastOutDir) {
  const iconSourcePath = join(coastRoot, 'experiments/coast/art/objects/icon.png');
  const iconSourceBuffer = await readFile(iconSourcePath);

  for (const og of Object.values(COAST_OG_IMAGES)) {
    const sourcePath = join(coastRoot, og.source);
    const outPath = join(coastOutDir, og.file);
    await sharp(sourcePath)
      .resize(OG_WIDTH, OG_HEIGHT, { fit: 'cover', position: 'centre' })
      .jpeg({ quality: 88, mozjpeg: true, progressive: true })
      .toFile(outPath);
  }

  for (const icon of COAST_ICONS) {
    const outPath = join(coastOutDir, icon.file);
    await sharp(iconSourceBuffer)
      .resize(icon.size, icon.size, { kernel: sharp.kernel.nearest })
      .png({ compressionLevel: 9, effort: 8 })
      .toFile(outPath);
  }
}

export async function buildCoastRelease(options = {}) {
  const repoRoot = options.repoRoot ?? fileURLToPath(new URL('..', import.meta.url));
  const coastRoot = join(repoRoot, 'coast');
  const distDir = options.distDir ?? join(repoRoot, 'dist');
  const coastOutDir = join(distDir, 'coast');
  const siteOrigin = options.siteOrigin ?? SITE_ORIGIN;

  const { included, excluded } = collectCoastRuntimeFiles(coastRoot);
  const runtimeEntries = [];
  let rawBytes = 0;
  let optimizedBytes = 0;

  for (const relPath of included) {
    const rawBuffer = await readFile(join(coastRoot, relPath));
    rawBytes += rawBuffer.length;
    const finalBuffer = await optimizeRuntimeAsset(relPath, rawBuffer);
    optimizedBytes += finalBuffer.length;
    runtimeEntries.push({ relPath, buffer: finalBuffer });
  }

  const versionHash = computeContentVersion(runtimeEntries);
  const versionDir = `v-${versionHash}`;
  const versionOutDir = join(coastOutDir, versionDir);

  await rm(coastOutDir, { recursive: true, force: true });
  await mkdir(versionOutDir, { recursive: true });

  for (const entry of runtimeEntries) {
    const targetPath = join(versionOutDir, entry.relPath);
    await mkdir(dirname(targetPath), { recursive: true });
    await writeFile(targetPath, entry.buffer);
  }

  await generateOgAndIcons(coastRoot, coastOutDir);

  const contentData = await loadCoastContentData(coastRoot);
  const sourceHtml = await readFile(join(coastRoot, 'experiments/coast/index.html'), 'utf8');
  const availableAppModules = new Set(included);
  const entryHtml = renderCoastEntryHtml({
    sourceHtml,
    versionDir,
    siteOrigin,
    contentData,
    availableAppModules,
  });
  await writeFile(join(coastOutDir, 'index.html'), entryHtml, 'utf8');

  for (const route of COAST_SHARE_ROUTES) {
    const subPath = route.path.replace(/^\/coast\//, '').replace(/\/$/, '');
    const shareDir = join(coastOutDir, subPath);
    await mkdir(shareDir, { recursive: true });
    const shareHtml = renderCoastSharePageHtml({ route, siteOrigin, contentData });
    await writeFile(join(shareDir, 'index.html'), shareHtml, 'utf8');
  }

  const privacyScan = scanPublishDirectory(coastOutDir);
  if (privacyScan.issues.length > 0) {
    throw new Error(`Coast publish privacy/hygiene check failed:\n${privacyScan.issues.join('\n')}`);
  }

  const savedBytes = rawBytes - optimizedBytes;
  return {
    versionDir,
    runtimeFileCount: runtimeEntries.length,
    excludedFileCount: excluded.length,
    shareRouteCount: COAST_SHARE_ROUTES.length,
    totalPublishFiles: privacyScan.fileCount,
    rawBytes,
    optimizedBytes,
    savedBytes,
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const result = await buildCoastRelease();
  const savedKb = (result.savedBytes / 1024).toFixed(1);
  const totalMb = (result.optimizedBytes / (1024 * 1024)).toFixed(2);
  console.log(
    `Built dist/coast/ (${result.versionDir}): ${result.runtimeFileCount} runtime files (${totalMb} MB, saved ${savedKb} KB), excluded ${result.excludedFileCount} non-runtime files, generated ${result.shareRouteCount} share pages, ${Object.keys(COAST_OG_IMAGES).length} OG images, and ${COAST_ICONS.length} icons.`,
  );
}
