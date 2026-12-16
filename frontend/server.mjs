import http from 'node:http';
import next from 'next';

const dev =
  process.argv.includes('--dev') || process.env.NODE_ENV === 'development';
const hostname = process.env.HOSTNAME || '0.0.0.0';
const port = Number.parseInt(process.env.PORT || '3000', 10);
const backendTarget = new URL(
  process.env.BACKEND_INTERNAL_URL || 'http://127.0.0.1:4000',
);

const app = next({
  dev,
  hostname,
  port,
  ...(dev ? { turbopack: true } : {}),
});
const handle = app.getRequestHandler();

function shouldProxyToBackend(url = '') {
  return url.startsWith('/api/') || url === '/api' || url.startsWith('/socket.io');
}

function buildProxyHeaders(req) {
  const headers = { ...req.headers };
  const incomingHost = req.headers.host || `${hostname}:${port}`;
  if (!headers['x-forwarded-host']) {
    headers['x-forwarded-host'] = incomingHost;
  }
  if (!headers['x-forwarded-proto']) {
    headers['x-forwarded-proto'] = 'http';
  }
  headers.host = backendTarget.host;
  return headers;
}

function proxyHttpRequest(req, res) {
  const options = {
    hostname: backendTarget.hostname,
    port: backendTarget.port || (backendTarget.protocol === 'https:' ? 443 : 80),
    path: req.url,
    method: req.method,
    headers: buildProxyHeaders(req),
  };

  const proxyReq = http.request(options, (proxyRes) => {
    res.writeHead(proxyRes.statusCode || 502, proxyRes.headers);
    proxyRes.pipe(res, { end: true });
  });

  proxyReq.on('error', (err) => {
    console.error(`[proxy:http] ${req.method} ${req.url} failed:`, err.message);
    if (!res.headersSent) {
      res.writeHead(502, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          success: false,
          statusCode: 502,
          code: 'BAD_GATEWAY',
          message: 'Backend service is temporarily unavailable.',
        }),
      );
    } else {
      res.destroy();
    }
  });

  req.on('aborted', () => {
    proxyReq.destroy();
  });

  req.pipe(proxyReq, { end: true });
}

function proxyWebSocketUpgrade(req, clientSocket, head) {
  const options = {
    hostname: backendTarget.hostname,
    port: backendTarget.port || (backendTarget.protocol === 'https:' ? 443 : 80),
    path: req.url,
    method: req.method,
    headers: buildProxyHeaders(req),
  };

  const proxyReq = http.request(options);

  proxyReq.on('upgrade', (proxyRes, proxySocket, proxyHead) => {
    const statusLine = `HTTP/${proxyRes.httpVersion || '1.1'} ${proxyRes.statusCode || 101} ${proxyRes.statusMessage || 'Switching Protocols'}\r\n`;
    const headerLines = Object.entries(proxyRes.headers)
      .flatMap(([key, val]) => {
        if (val === undefined) return [];
        if (Array.isArray(val)) return val.map((v) => `${key}: ${v}`);
        return [`${key}: ${val}`];
      })
      .join('\r\n');

    clientSocket.write(`${statusLine}${headerLines}\r\n\r\n`);
    if (proxyHead && proxyHead.length > 0) {
      clientSocket.write(proxyHead);
    }
    if (head && head.length > 0) {
      proxySocket.write(head);
    }

    proxySocket.pipe(clientSocket);
    clientSocket.pipe(proxySocket);

    const cleanup = () => {
      proxySocket.destroy();
      clientSocket.destroy();
    };
    proxySocket.on('error', cleanup);
    clientSocket.on('error', cleanup);
    proxySocket.on('close', () => clientSocket.end());
    clientSocket.on('close', () => proxySocket.end());
  });

  proxyReq.on('response', (proxyRes) => {
    // Backend rejected upgrade with normal HTTP response (e.g., 400/401/403)
    const statusLine = `HTTP/${proxyRes.httpVersion || '1.1'} ${proxyRes.statusCode || 502} ${proxyRes.statusMessage || ''}\r\n`;
    const headerLines = Object.entries(proxyRes.headers)
      .flatMap(([key, val]) => {
        if (val === undefined) return [];
        if (Array.isArray(val)) return val.map((v) => `${key}: ${v}`);
        return [`${key}: ${val}`];
      })
      .join('\r\n');
    clientSocket.write(`${statusLine}${headerLines}\r\n\r\n`);
    proxyRes.pipe(clientSocket);
  });

  proxyReq.on('error', (err) => {
    console.error(`[proxy:ws] ${req.url} failed:`, err.message);
    clientSocket.destroy();
  });

  proxyReq.end();
}

await app.prepare();
const upgradeHandler = app.getUpgradeHandler();

const server = http.createServer((req, res) => {
  if (shouldProxyToBackend(req.url)) {
    proxyHttpRequest(req, res);
    return;
  }
  void handle(req, res);
});

server.on('upgrade', (req, socket, head) => {
  if (req.url && req.url.startsWith('/socket.io')) {
    proxyWebSocketUpgrade(req, socket, head);
    return;
  }
  void upgradeHandler(req, socket, head);
});

server.listen(port, hostname, () => {
  console.log(
    `> EducareUs frontend ready on http://${hostname === '0.0.0.0' ? 'localhost' : hostname}:${port} (dev=${dev}, proxy->${backendTarget.origin})`,
  );
});
