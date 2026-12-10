import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outPath = path.join(rootDir, 'firebase-config.js');

function readConfigFromEnv() {
  const rawJson = (process.env.FIREBASE_CONFIG_JSON || '').trim();
  if (rawJson) {
    try {
      const parsed = JSON.parse(rawJson);
      if (parsed && typeof parsed === 'object') return parsed;
    } catch (err) {
      throw new Error(`FIREBASE_CONFIG_JSON bukan JSON valid: ${err.message}`);
    }
  }

  const fromVars = {
    apiKey: process.env.FIREBASE_API_KEY,
    authDomain: process.env.FIREBASE_AUTH_DOMAIN,
    projectId: process.env.FIREBASE_PROJECT_ID,
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.FIREBASE_APP_ID,
    measurementId: process.env.FIREBASE_MEASUREMENT_ID,
  };
  if (Object.values(fromVars).some((v) => typeof v === 'string' && v.trim().length > 0)) {
    const clean = {};
    for (const [k, v] of Object.entries(fromVars)) {
      if (typeof v === 'string' && v.trim()) clean[k] = v.trim();
    }
    return clean;
  }

  return null;
}

const cfg = readConfigFromEnv();
if (!cfg) {
  if (fs.existsSync(outPath)) {
    console.log('[gen-firebase-config] Env kosong, menggunakan firebase-config.js lokal yang sudah ada.');
    process.exit(0);
  }
  console.error(
    '[gen-firebase-config] ERROR: Konfigurasi Firebase tidak ditemukan.\n' +
    'Set environment variable / secret `FIREBASE_CONFIG_JSON` (atau `FIREBASE_API_KEY`, `FIREBASE_AUTH_DOMAIN`, `FIREBASE_PROJECT_ID`, `FIREBASE_STORAGE_BUCKET`, `FIREBASE_MESSAGING_SENDER_ID`, `FIREBASE_APP_ID`).'
  );
  process.exit(1);
}

const required = ['apiKey', 'authDomain', 'projectId', 'appId'];
const missing = required.filter((k) => !cfg[k] || String(cfg[k]).startsWith('YOUR_'));
if (missing.length) {
  console.error(`[gen-firebase-config] ERROR: Field wajib belum diisi dengan benar: ${missing.join(', ')}`);
  process.exit(1);
}

const allowedKeys = [
  'apiKey',
  'authDomain',
  'projectId',
  'storageBucket',
  'messagingSenderId',
  'appId',
  'measurementId',
];
const finalCfg = {};
for (const k of allowedKeys) {
  if (cfg[k]) finalCfg[k] = String(cfg[k]).trim();
}

const output =
  `// Auto-generated at build time by scripts/gen-firebase-config.mjs (do not commit).\n` +
  `export const FIREBASE_CONFIG = ${JSON.stringify(finalCfg, null, 2)};\n`;

fs.writeFileSync(outPath, output, 'utf8');
console.log(`[gen-firebase-config] Berhasil membuat firebase-config.js untuk project "${finalCfg.projectId}".`);
