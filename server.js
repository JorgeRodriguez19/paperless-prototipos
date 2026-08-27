/* Servidor estático de los prototipos Paperless.
   Sin dependencias externas: sólo módulos de Node, así el build en Railway es inmediato
   y no hay nada que se pueda romper por una actualización de paquetes.

   Variables de entorno:
     PORT             lo inyecta Railway automáticamente. En local, 3000 por omisión.
     SITIO_USUARIO    (opcional) usuario para proteger el sitio con contraseña.
     SITIO_PASSWORD   (opcional) contraseña. Si NO se define, el sitio queda público.
*/
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PUERTO = process.env.PORT || 3000;
const RAIZ = path.join(__dirname, 'public');
const USUARIO = process.env.SITIO_USUARIO || 'diltex';
const PASSWORD = process.env.SITIO_PASSWORD || '';   // vacío = sitio público

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.png': 'image/png', '.gif': 'image/gif',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
  '.woff': 'font/woff', '.woff2': 'font/woff2',
  '.pdf': 'application/pdf',
  '.txt': 'text/plain; charset=utf-8'
};

/* ---------- contraseña opcional (HTTP Basic) ---------- */
// Comparación en tiempo constante, para no filtrar la contraseña por diferencia de tiempos.
function igual(a, b) {
  const ba = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

function autorizado(req) {
  if (!PASSWORD) return true;                       // sin contraseña configurada -> público
  const cabecera = req.headers.authorization || '';
  if (!cabecera.startsWith('Basic ')) return false;
  let texto;
  try { texto = Buffer.from(cabecera.slice(6), 'base64').toString('utf8'); }
  catch { return false; }
  const corte = texto.indexOf(':');
  if (corte < 0) return false;
  const u = texto.slice(0, corte), p = texto.slice(corte + 1);
  // se evalúan las dos siempre, para no cortocircuitar y revelar cuál falló
  const okU = igual(u, USUARIO);
  const okP = igual(p, PASSWORD);
  return okU && okP;
}

/* ---------- resolución segura de rutas ---------- */
function resolver(url) {
  let ruta;
  try { ruta = decodeURIComponent(url.split('?')[0].split('#')[0]); }
  catch { return null; }                            // %ZZ y similares
  if (ruta.includes('\0')) return null;

  const destino = path.resolve(RAIZ, '.' + path.posix.normalize(ruta));
  // tiene que quedar dentro de public/ (bloquea ../../ y rutas absolutas)
  if (destino !== RAIZ && !destino.startsWith(RAIZ + path.sep)) return null;
  return destino;
}

/* ---------- servidor ---------- */
const servidor = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Allow': 'GET, HEAD', 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('405 — método no permitido');
  }

  if (!autorizado(req)) {
    res.writeHead(401, {
      'WWW-Authenticate': 'Basic realm="Prototipos Paperless", charset="UTF-8"',
      'Content-Type': 'text/plain; charset=utf-8'
    });
    return res.end('Se requiere usuario y contraseña.');
  }

  // sonda de salud para Railway
  if (req.url === '/healthz') {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('ok');
  }

  const destino = resolver(req.url);
  if (!destino) {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('400 — ruta inválida');
  }

  fs.stat(destino, (err, info) => {
    if (err) return noEncontrado(res);

    if (info.isDirectory()) {
      // Redirigir a la barra final: si servimos el index.html de /sello-de-recibido
      // sin la barra, las rutas relativas (img/logo.jpg) se resolverían contra la
      // raíz del sitio y las imágenes no cargarían.
      const soloRuta = req.url.split('?')[0];
      if (!soloRuta.endsWith('/')) {
        const query = req.url.slice(soloRuta.length);
        res.writeHead(301, { 'Location': soloRuta + '/' + query });
        return res.end();
      }
      return enviar(res, path.join(destino, 'index.html'), req.method);
    }

    enviar(res, destino, req.method);
  });
});

function enviar(res, archivo, metodo) {
  fs.stat(archivo, (err, info) => {
    if (err || !info.isFile()) return noEncontrado(res);

    const ext = path.extname(archivo).toLowerCase();
    const cabeceras = {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Content-Length': info.size,
      'X-Content-Type-Options': 'nosniff',
      // El HTML no se cachea (para que una actualización se vea de inmediato);
      // las imágenes sí, porque no cambian.
      'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=86400'
    };
    res.writeHead(200, cabeceras);
    if (metodo === 'HEAD') return res.end();
    fs.createReadStream(archivo).pipe(res);
  });
}

function noEncontrado(res) {
  const pagina = path.join(RAIZ, '404.html');
  fs.readFile(pagina, (err, contenido) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('404 — no encontrado');
    }
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(contenido);
  });
}

servidor.listen(PUERTO, '0.0.0.0', () => {
  console.log(`Prototipos Paperless escuchando en el puerto ${PUERTO}`);
  console.log(PASSWORD ? `Protegido con contraseña (usuario: ${USUARIO})` : 'Sitio PÚBLICO (sin contraseña)');
});
