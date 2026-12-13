#!/usr/bin/env node
/**
 * Reproducible offline bundle builder for DTM67-342 IoMT Kit.
 *
 * Installs `three@0.165.0` and `esbuild` in an OS temporary folder (so zero
 * `node_modules` bloat stays inside `DTM67-342_IoMT_Kit/`), bundles
 * `three.module.js` + `examples/jsm/controls/OrbitControls.js` into a single
 * classic non-module IIFE bundle exposing `window.THREE` and
 * `window.OrbitControls`, and writes `vendor/three.bundle.js`.
 *
 * Usage:
 *   node scripts/build_three_bundle.mjs
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const kitRoot = path.resolve(__dirname, '..');
const vendorDir = path.join(kitRoot, 'vendor');
const outFile = path.join(vendorDir, 'three.bundle.js');

const THREE_VERSION = '0.165.0';

function runNpm(args, cwd) {
  if (process.platform === 'win32') {
    execFileSync('cmd.exe', ['/d', '/s', '/c', `npm ${args.join(' ')}`], {
      cwd,
      stdio: 'inherit',
    });
  } else {
    execFileSync('npm', args, { cwd, stdio: 'inherit' });
  }
}

async function main() {
  fs.mkdirSync(vendorDir, { recursive: true });
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'iomt-three-bundle-'));
  console.log(`[build_three_bundle] Working in temp dir: ${tempDir}`);

  try {
    fs.writeFileSync(
      path.join(tempDir, 'package.json'),
      JSON.stringify({ name: 'iomt-three-temp', private: true, type: 'module' }, null, 2),
      'utf8'
    );

    console.log(`[build_three_bundle] Installing three@${THREE_VERSION} and esbuild...`);
    runNpm(['install', '--no-audit', '--no-fund', `three@${THREE_VERSION}`, 'esbuild'], tempDir);

    const entryPath = path.join(tempDir, 'entry.mjs');
    fs.writeFileSync(
      entryPath,
      [
        "import * as THREE from 'three';",
        "import { OrbitControls } from 'three/addons/controls/OrbitControls.js';",
        '',
        "const root = typeof window !== 'undefined' ? window : globalThis;",
        'root.THREE = THREE;',
        'root.OrbitControls = OrbitControls;',
        '',
      ].join('\n'),
      'utf8'
    );

    const esbuildPath = path.join(tempDir, 'node_modules', 'esbuild', 'lib', 'main.js');
    const esbuild = await import(pathToFileURL(esbuildPath).href);

    console.log(`[build_three_bundle] Bundling to ${outFile}...`);
    await esbuild.build({
      entryPoints: [entryPath],
      bundle: true,
      minify: true,
      format: 'iife',
      platform: 'browser',
      target: ['es2020'],
      legalComments: 'none',
      banner: {
        js: `/*! DTM67-342 IoMT Offline 3D Bundle | three@${THREE_VERSION} + OrbitControls | Classic IIFE (window.THREE, window.OrbitControls) | MIT License */`,
      },
      outfile: outFile,
    });

    const stat = fs.statSync(outFile);
    console.log(
      `[build_three_bundle] Built ${outFile} (${stat.size.toLocaleString('en-US')} bytes / ${(stat.size / 1024).toFixed(1)} KB)`
    );
    if (typeof esbuild.stop === 'function') {
      await esbuild.stop();
    }
  } finally {
    try {
      fs.rmSync(tempDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
      console.log('[build_three_bundle] Cleaned up temp dir.');
    } catch (cleanupErr) {
      console.warn(`[build_three_bundle] Note: temp dir cleanup deferred (${cleanupErr.code}): ${tempDir}`);
    }
  }
}

main().catch((err) => {
  console.error('[build_three_bundle] Failed:', err);
  process.exit(1);
});
