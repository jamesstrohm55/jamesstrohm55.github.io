// Serve only the portfolio and its image assets on an isolated local test origin.
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
async function startSite() {
  const root = path.join(__dirname, '..');
  const files = new Map([
    ['/', ['index.html', 'text/html']],
    ['/index.html', ['index.html', 'text/html']],
    ...['alfred', 'chess', 'portfolio'].map(name =>
      ['/assets/' + name + '.svg', ['assets/' + name + '.svg', 'image/svg+xml']])
  ]);
  const server = http.createServer(async (request, response) => {
    const file = files.get(new URL(request.url, 'http://localhost').pathname);
    if (!file) { response.writeHead(404); response.end(); return; }
    try {
      const content = await fs.readFile(path.join(root, file[0]));
      response.writeHead(200, {'Content-Type': file[1]});
      response.end(content);
    } catch (error) { response.writeHead(500); response.end(); }
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  return {
    url: 'http://127.0.0.1:' + server.address().port + '/',
    close: () => new Promise(resolve => server.close(resolve))
  };
}
module.exports = {startSite};
