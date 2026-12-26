// ============================================================================
// 《黑马》MV 多进程 Headless Chrome + FFmpeg image2pipe 零磁盘膨胀流式渲染管线
// Usage:
//   node render_mv.mjs --qc       -> 快速渲染重点镜头头/中/尾多帧 QC 质检图
//   node render_mv.mjs --render   -> 6进程 Headless Chrome + image2pipe 导出 1920x1080 30fps MP4
// ============================================================================

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';

const PROJ_DIR = 'C:\\Users\\董帅\\.gemini\\antigravity\\scratch\\heima-mv';
const AUDIO_MP3 = 'C:\\Users\\董帅\\.gemini\\antigravity\\brain\\3af50c63-1cd9-47b2-bbe1-e8f81585b031\\.user_uploaded\\uploaded_media_1798199153171.mp3';
const OUT_MP4 = path.join(PROJ_DIR, 'heima_mv.mp4');
const QC_PNG = path.join(PROJ_DIR, 'qc_keyframes.png');
const TEMP_DIR = 'D:\\AI\\Temp\\heima_mv_pipe';
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const FPS = 30;
const DURATION = 238.695;
const TOTAL_FRAMES = Math.ceil(DURATION * FPS); // 7161 frames
const NUM_WORKERS = 6;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js':   'application/javascript; charset=utf-8',
  '.srt':  'text/plain; charset=utf-8',
  '.png':  'image/png',
  '.jpg':  'image/jpeg',
  '.jpeg': 'image/jpeg'
};

const staticCache = new Map();
function startStaticServer(onFrame, onDone, onQcOut) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const url = new URL(req.url, 'http://127.0.0.1');
      if (url.pathname === '/log') {
        console.log('[PAGE]', url.searchParams.get('m'));
        res.writeHead(200); res.end('ok'); return;
      }
      if (req.method === 'POST' && url.pathname === '/qc_out') {
        const chunks = [];
        req.on('data', c => chunks.push(c));
        req.on('end', () => {
          const buf = Buffer.concat(chunks);
          if (onQcOut) onQcOut(buf);
          res.writeHead(200); res.end('ok');
        });
        return;
      }
      if (req.method === 'POST' && url.pathname === '/frame') {
        const w = parseInt(url.searchParams.get('w'), 10);
        const f = parseInt(url.searchParams.get('f'), 10);
        const chunks = [];
        req.on('data', c => chunks.push(c));
        req.on('end', () => {
          const buf = Buffer.concat(chunks);
          onFrame(w, f, buf, () => {
            res.writeHead(200);
            res.end('ok');
          });
        });
        return;
      }
      if (req.method === 'POST' && url.pathname === '/done') {
        const w = parseInt(url.searchParams.get('w'), 10);
        onDone(w);
        res.writeHead(200);
        res.end('done');
        return;
      }

      const rel = url.pathname === '/' ? 'mv_player.html' : url.pathname.replace(/^\/+/, '');
      const full = path.join(PROJ_DIR, rel);
      if (fs.existsSync(full) && fs.statSync(full).isFile()) {
        const ext = path.extname(full).toLowerCase();
        let buf = staticCache.get(full);
        if (!buf) {
          buf = fs.readFileSync(full);
          staticCache.set(full, buf);
        }
        res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Content-Length': buf.length });
        res.end(buf);
      } else {
        res.writeHead(404);
        res.end('Not found');
      }
    });
    server.listen(0, '127.0.0.1', () => {
      resolve({ server, port: server.address().port });
    });
  });
}

async function runQC(modeName = 'qc', outName = 'qc_keyframes.png', winSize = '2940,2040') {
  fs.mkdirSync(TEMP_DIR, { recursive: true });
  const outPng = path.join(PROJ_DIR, outName);
  const prof = path.join(TEMP_DIR, 'prof_' + modeName);
  let resolveBuf;
  const gotBuf = new Promise(r => { resolveBuf = r; });

  const { server, port } = await startStaticServer(() => {}, () => {}, (buf) => resolveBuf(buf));
  const url = `http://127.0.0.1:${port}/mv_player.html?mode=${modeName}&post=1`;

  console.log(`[QC:${modeName}] Rendering canvas via Headless Chrome...`);
  const ch = spawn(CHROME, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--disable-extensions',
    `--user-data-dir=${prof}`,
    url
  ], { stdio: ['ignore', 'ignore', 'pipe'] });

  let errOut = '';
  ch.stderr.on('data', d => { errOut += d.toString(); });
  const pngBuf = await Promise.race([
    gotBuf,
    new Promise(r => setTimeout(() => r(null), 45000))
  ]);

  try { ch.kill(); } catch {}
  server.close();
  if (!pngBuf) {
    console.error('[QC] Timed out waiting for canvas:', errOut.slice(0, 500));
    process.exit(1);
  }
  fs.writeFileSync(outPng, pngBuf);
  try { fs.rmSync(TEMP_DIR, { recursive: true, force: true }); } catch {}
  console.log(`[QC] Saved: ${outPng} (${(pngBuf.length / 1024).toFixed(1)} KB)`);
  process.exit(0);
}

async function runFullRender(resume = false) {
  if (!resume) {
    try { fs.rmSync(TEMP_DIR, { recursive: true, force: true }); } catch {}
  }
  fs.mkdirSync(TEMP_DIR, { recursive: true });

  const t0 = Date.now();
  const segPaths = [];
  const ffmpegs = new Array(NUM_WORKERS).fill(null);
  const chromes = new Array(NUM_WORKERS).fill(null);
  const workerDone = new Array(NUM_WORKERS).fill(false);
  const workerCount = new Array(NUM_WORKERS).fill(0);
  const chunkSize = Math.ceil(TOTAL_FRAMES / NUM_WORKERS);

  let finishedWorkers = 0;

  const { server, port } = await startStaticServer(
    (w, f, buf, ack) => {
      workerCount[w]++;
      const totalDone = workerCount.reduce((a, b) => a + b, 0);
      if (totalDone % 300 === 0 || totalDone === TOTAL_FRAMES) {
        const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
        const pct = ((totalDone / TOTAL_FRAMES) * 100).toFixed(1);
        console.log(`[PIPE] ${totalDone}/${TOTAL_FRAMES} frames (${pct}%) | ${elapsed}s elapsed`);
      }
      const ff = ffmpegs[w];
      if (!ff.stdin.write(buf)) {
        ff.stdin.once('drain', ack);
      } else {
        ack();
      }
    },
    (w) => {
      if (workerDone[w]) return;
      workerDone[w] = true;
      ffmpegs[w].stdin.end();
      setTimeout(() => { try { chromes[w].kill(); } catch {} }, 300);
    }
  );

  const ffPromises = [];
  let activeCount = 0;
  for (let w = 0; w < NUM_WORKERS; w++) {
    const startF = w * chunkSize;
    const endF = Math.min(TOTAL_FRAMES, (w + 1) * chunkSize);
    const segFile = path.join(TEMP_DIR, `seg_${w}.mp4`);
    segPaths.push(segFile);

    if (resume && fs.existsSync(segFile) && fs.statSync(segFile).size > 500000) {
      workerCount[w] = endF - startF;
      workerDone[w] = true;
      finishedWorkers++;
      console.log(`[RESUME] Reusing existing ${path.basename(segFile)} (${(fs.statSync(segFile).size / 1024 / 1024).toFixed(2)} MB)`);
      continue;
    }

    activeCount++;
    const ff = spawn('ffmpeg', [
      '-y', '-loglevel', 'error',
      '-f', 'image2pipe',
      '-vcodec', 'png',
      '-r', String(FPS),
      '-i', 'pipe:0',
      '-c:v', 'libx264',
      '-profile:v', 'high',
      '-level', '4.1',
      '-pix_fmt', 'yuv420p',
      '-crf', '17',
      '-preset', 'medium',
      '-r', String(FPS),
      segFile
    ], { stdio: ['pipe', 'ignore', 'pipe'] });

    let ffErr = '';
    ff.stderr.on('data', d => { ffErr += d.toString(); });
    ffPromises.push(new Promise((resolve, reject) => {
      ff.on('close', code => {
        if (code === 0) {
          finishedWorkers++;
          console.log(`[SEG ${w}] Encoded frames ${startF}..${endF - 1} -> ${path.basename(segFile)}`);
          resolve();
        } else {
          reject(new Error(`FFmpeg seg ${w} failed (${code}): ${ffErr}`));
        }
      });
    }));
    ffmpegs[w] = ff;

    const prof = path.join(TEMP_DIR, `prof_${w}_run${Date.now() % 10000}`);
    const url = `http://127.0.0.1:${port}/mv_player.html?mode=worker&w=${w}&start=${startF}&end=${endF}&fps=${FPS}`;
    const delayMs = (activeCount - 1) * 700;
    setTimeout(() => {
      console.log(`[SPAWN] Launching Chrome worker ${w} (frames ${startF}..${endF - 1})...`);
      chromes[w] = spawn(CHROME, [
        '--headless=new',
        '--disable-gpu',
        '--no-sandbox',
        '--disable-extensions',
        `--user-data-dir=${prof}`,
        '--window-size=1920,1080',
        '--force-device-scale-factor=1',
        '--autoplay-policy=no-user-gesture-required',
        url
      ], { stdio: 'ignore' });
    }, delayMs);
  }

  console.log(`[RENDER] Running ${activeCount} worker(s) (${TOTAL_FRAMES} total frames @ ${FPS}fps)...`);
  await Promise.all(ffPromises);
  server.close();
  chromes.forEach(c => { if (c) { try { c.kill(); } catch {} } });

  // Lossless concat video segments + mux original audio at AAC 320k!
  const listFile = path.join(TEMP_DIR, 'concat.txt');
  fs.writeFileSync(listFile, segPaths.map(p => `file '${p.replace(/\\/g, '/')}'`).join('\n'), 'utf8');
  const tmpOut = path.join(TEMP_DIR, 'heima_mv.mp4');

  console.log('[MUX] Losslessly concatenating segments + muxing AAC 320k audio...');
  const mux = spawnSync('ffmpeg', [
    '-y', '-loglevel', 'error',
    '-f', 'concat', '-safe', '0', '-i', listFile,
    '-i', AUDIO_MP3,
    '-map', '0:v:0', '-map', '1:a:0',
    '-c:v', 'copy',
    '-c:a', 'aac', '-b:a', '320k', '-ar', '44100',
    '-movflags', '+faststart',
    '-shortest',
    tmpOut
  ], { stdio: 'pipe' });

  if (mux.status !== 0) {
    console.error('[MUX] Failed:', mux.stderr?.toString());
    process.exit(1);
  }

  fs.copyFileSync(tmpOut, OUT_MP4);
  try { fs.rmSync(TEMP_DIR, { recursive: true, force: true }); } catch {}
  const totalSec = ((Date.now() - t0) / 1000).toFixed(1);
  const mb = (fs.statSync(OUT_MP4).size / (1024 * 1024)).toFixed(2);
  console.log(`[DONE] Rendered ${OUT_MP4} (${mb} MB) in ${totalSec}s!`);
  process.exit(0);
}

const arg = process.argv[2];
if (arg === '--qc') {
  runQC('qc', 'qc_keyframes.png', '2940,2040').catch(e => { console.error(e); process.exit(1); });
} else if (arg === '--qc-v4') {
  runQC('qc_v4', 'qc_v4_walk_hands.png', '2400,1800').catch(e => { console.error(e); process.exit(1); });
} else if (arg === '--qc-v5') {
  runQC('qc_v5', 'qc_v5_easter_eggs.png', '2400,1800').catch(e => { console.error(e); process.exit(1); });
} else if (arg === '--render') {
  runFullRender(false).catch(e => { console.error(e); process.exit(1); });
} else if (arg === '--resume') {
  runFullRender(true).catch(e => { console.error(e); process.exit(1); });
} else {
  console.log('Usage: node render_mv.mjs --qc | --qc-v4 | --qc-v5 | --render | --resume');
}
