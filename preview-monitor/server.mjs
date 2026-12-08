import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');
const PORT = 4170;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
};

function exists(relPath) {
  return fs.existsSync(path.join(projectRoot, relPath));
}

function readJsonSafe(relPath) {
  try {
    const raw = fs.readFileSync(path.join(projectRoot, relPath), 'utf8');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function listFilesRecursive(dir, base = '') {
  const full = path.join(projectRoot, dir);
  if (!fs.existsSync(full)) return [];
  const entries = fs.readdirSync(full, { withFileTypes: true });
  let out = [];
  for (const e of entries) {
    if (e.name === 'node_modules' || e.name === '.git') continue;
    const rel = base ? `${base}/${e.name}` : e.name;
    if (e.isDirectory()) {
      out = out.concat(listFilesRecursive(path.join(dir, e.name), rel));
    } else {
      out.push(rel);
    }
  }
  return out;
}

function computeBuildStatus() {
  const verification = readJsonSafe('.build-verification.json') || {};

  const stages = [
    {
      id: 'research',
      titleAr: 'المرحلة 0: البحث الهندسي وتوثيق المعمارية',
      titleEn: 'Architecture & AE Compatibility Spec',
      weight: 10,
      done: exists('docs/ARCHITECTURE.md'),
      artifact: 'docs/ARCHITECTURE.md',
    },
    {
      id: 'scaffold',
      titleAr: 'تهيئة المشروع وملف CEP Manifest',
      titleEn: 'Project Scaffold & CSXS/manifest.xml',
      weight: 15,
      done: exists('package.json') && exists('CSXS/manifest.xml') && exists('tsconfig.json'),
      artifact: 'CSXS/manifest.xml',
    },
    {
      id: 'extendscript',
      titleAr: 'محرك ExtendScript ES3 وجسر الاتصال بـ After Effects',
      titleEn: 'ExtendScript ES3 Host Engine & CSInterface Bridge',
      weight: 15,
      done:
        exists('jsx/host.jsx') &&
        exists('jsx/lib/json2.jsx') &&
        exists('src/core/bridge/HostBridge.ts'),
      artifact: 'jsx/host.jsx + HostBridge.ts',
    },
    {
      id: 'core-systems',
      titleAr: 'كشف الإصدار، معالجة الأخطاء، إدارة الأصول، وتسجيل الوحدات',
      titleEn: 'Host Detection, ErrorBus, AssetManager & ModuleRegistry',
      weight: 20,
      done:
        exists('src/core/host/HostDetector.ts') &&
        exists('src/core/errors/ErrorBus.ts') &&
        exists('src/core/assets/AssetManager.ts') &&
        exists('src/core/modules/ModuleRegistry.ts'),
      artifact: 'src/core/*',
    },
    {
      id: 'scene-prep',
      titleAr: 'المرحلة 2 تحضير: معمارية مشاهد الجوهر (Jawhar Scenes)',
      titleEn: 'Jawhar Scenes Schema, Validator, Catalog & Collections',
      weight: 15,
      done:
        exists('src/core/scenes/scene.schema.ts') &&
        exists('src/core/scenes/scene.validator.ts') &&
        exists('src/core/scenes/SceneCatalog.ts') &&
        exists('jsx/modules/scene_inspector.jsx'),
      artifact: 'src/core/scenes/*',
    },
    {
      id: 'ui-studio',
      titleAr: 'واجهة AL-JAWHAR الداكنة الاحترافية والتنقل بين الأنظمة',
      titleEn: 'Minimalist Dark Studio UI & All System Views',
      weight: 15,
      done:
        exists('src/App.tsx') &&
        exists('src/styles/tokens.css') &&
        exists('src/components/Sidebar.tsx') &&
        exists('src/views/ScenesView.tsx'),
      artifact: 'src/App.tsx + src/views/*',
    },
    {
      id: 'verify',
      titleAr: 'البناء النهائي والتحقق والاختبارات (TypeScript + Vite + Tests)',
      titleEn: 'Typecheck, Unit Tests & Production CEP Bundle',
      weight: 10,
      done:
        Boolean(verification.typecheckPassed) &&
        Boolean(verification.testsPassed) &&
        Boolean(verification.buildPassed) &&
        exists('dist/index.html'),
      artifact: 'dist/index.html',
    },
  ];

  const percent = stages.reduce((acc, s) => acc + (s.done ? s.weight : 0), 0);
  const srcFiles = listFilesRecursive('src');
  const jsxFiles = listFilesRecursive('jsx');
  const docsFiles = listFilesRecursive('docs');

  return {
    product: 'AL-JAWHAR',
    version: '0.1.0-foundation',
    timestamp: new Date().toISOString(),
    percent,
    readyForStudioPreview: exists('dist/index.html'),
    stages,
    counts: {
      src: srcFiles.length,
      jsx: jsxFiles.length,
      docs: docsFiles.length,
    },
    recentFiles: [...docsFiles, ...jsxFiles, ...srcFiles].slice(-18),
    verification,
  };
}

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (urlPath === '/api/status') {
    const payload = JSON.stringify(computeBuildStatus());
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    });
    res.end(payload);
    return;
  }

  // Serve built extension UI under /studio/
  if (urlPath === '/studio' || urlPath.startsWith('/studio/')) {
    const distRoot = path.join(projectRoot, 'dist');
    const rel = urlPath === '/studio' || urlPath === '/studio/' ? 'index.html' : urlPath.replace(/^\/studio\//, '');
    const target = path.resolve(distRoot, rel);
    if (target.startsWith(distRoot) && fs.existsSync(target) && fs.statSync(target).isFile()) {
      const ext = path.extname(target).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      fs.createReadStream(target).pipe(res);
      return;
    }
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Studio build output not ready yet.');
    return;
  }

  // Also serve root /assets/* from dist/assets/* when studio is loaded
  if (urlPath.startsWith('/assets/')) {
    const distAssets = path.join(projectRoot, 'dist', 'assets');
    const rel = urlPath.replace(/^\/assets\//, '');
    const target = path.resolve(distAssets, rel);
    if (target.startsWith(distAssets) && fs.existsSync(target) && fs.statSync(target).isFile()) {
      const ext = path.extname(target).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      fs.createReadStream(target).pipe(res);
      return;
    }
  }

  if (urlPath === '/' || urlPath === '/index.html') {
    const htmlPath = path.join(__dirname, 'index.html');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    fs.createReadStream(htmlPath).pipe(res);
    return;
  }

  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Not Found');
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`AL-JAWHAR Live Build & Preview Monitor running at http://127.0.0.1:${PORT}`);
});
