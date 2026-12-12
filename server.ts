import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const RSVP_UPSTREAM_ORIGIN = 'https://36candles.netlify.app';

const INJECTED_CLEANUP_HEAD = `
<style id="parent-audio-cleanup-style">
  div.fixed[class*="bottom-16"][class*="right-3.5"],
  div.fixed[class*="bottom-3.5"][class*="right-3.5"],
  iframe[src*="youtube.com"],
  iframe[src*="youtu.be"],
  iframe[title*="Soundtrack"] {
    display: none !important;
    visibility: hidden !important;
    pointer-events: none !important;
    width: 0 !important;
    height: 0 !important;
    opacity: 0 !important;
  }
</style>
<script id="parent-audio-bridge">
  (function () {
    function notifyParent() {
      try {
        if (window.parent && window.parent !== window) {
          window.parent.postMessage({ type: 'rsvp-portal-gesture' }, window.location.origin);
        }
      } catch (e) {}
    }
    window.addEventListener('touchend', notifyParent, { capture: true, passive: true });
    window.addEventListener('click', notifyParent, { capture: true, passive: true });
  })();
</script>
`;

async function handleRsvpHtml(_req: Request, res: Response) {
  try {
    const upstream = await fetch(`${RSVP_UPSTREAM_ORIGIN}/`, {
      headers: { Accept: 'text/html' },
    });
    if (!upstream.ok) {
      res.status(upstream.status).send('Unable to load RSVP Portal.');
      return;
    }
    let html = await upstream.text();
    // Strip external Netlify HUD script
    html = html.replace(/<script[^>]*\/\.netlify\/scripts\/hud[^>]*><\/script>/gi, '');
    // Rewrite asset paths to same-origin /rsvp-portal/assets/
    html = html.replace(/(["'(])\/assets\//g, '$1/rsvp-portal/assets/');
    // Inject audio-drawer & media-player blocker in head before app script loads
    html = html.replace('</head>', `${INJECTED_CLEANUP_HEAD}\n</head>`);

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.send(html);
  } catch (err) {
    console.error('Failed to proxy RSVP portal HTML:', err);
    res
      .status(502)
      .setHeader('Content-Type', 'text/html; charset=utf-8')
      .send(
        '<!doctype html><html><body style="background:#070709;color:#FFF8C4;font-family:sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;text-align:center;padding:24px"><div><h2>RSVP Portal Temporarily Unavailable</h2><p style="color:#D8CFAF;font-size:14px">Please refresh or use Open Portal in New Tab above.</p></div></body></html>'
      );
  }
}

async function handleRsvpAsset(req: Request, res: Response) {
  try {
    const safePath = req.path.replace(/^\/+/, '');
    if (safePath.includes('..')) {
      res.status(400).end();
      return;
    }
    const upstreamUrl = `${RSVP_UPSTREAM_ORIGIN}/assets/${safePath}`;
    const upstream = await fetch(upstreamUrl);
    if (!upstream.ok) {
      res.status(upstream.status).end();
      return;
    }
    const contentType = upstream.headers.get('content-type') || '';
    if (contentType) {
      res.setHeader('Content-Type', contentType);
    }
    if (safePath.endsWith('.js') || contentType.includes('javascript')) {
      let js = await upstream.text();
      // Remove the embedded RSVP portal's Audio Drawer & YouTube player component cleanly at render time
      js = js.replace(/\([0-9]+,[\w$.]+\)\(be,\{isLive:[^}]*\}\)/g, 'null');
      js = js.replace(/function be\([^)]*\)\{/g, 'function be(){return null;');
      res.setHeader('Cache-Control', 'no-store');
      res.send(js);
      return;
    }
    res.setHeader('Cache-Control', 'public, max-age=3600');
    const buffer = Buffer.from(await upstream.arrayBuffer());
    res.send(buffer);
  } catch (err) {
    console.error('Failed to proxy RSVP portal asset:', err);
    res.status(502).end();
  }
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);

  app.get(['/rsvp-portal', '/rsvp-portal/'], handleRsvpHtml);
  app.use('/rsvp-portal/assets', handleRsvpAsset);

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/rsvp-portal') || req.path.startsWith('/api/')) {
        next();
        return;
      }
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).end();
      }
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : true,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
