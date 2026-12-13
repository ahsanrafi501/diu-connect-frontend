import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';

// Local-only SMTP capture for a live registration demonstration. No email is sent externally.
export function createDemoInbox() {
  const messages = [];
  const token = randomBytes(24).toString('hex');
  const server = createServer((req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
    if (req.method !== 'GET' || req.url !== `/${token}`) {
      res.writeHead(404).end();
      return;
    }
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end(
      'DIU Connect — local demonstration inbox\n' +
        'Messages are captured locally, not delivered to university inboxes. Refresh to see new mail.\n\n' +
        (messages.length ? messages.join('\n\n--------------------\n\n') : 'No messages yet.'),
    );
  });
  return {
    capture(stream, session, done) {
      const chunks = [];
      let size = 0;
      stream.on('data', (chunk) => {
        size += chunk.length;
        if (size <= 131072) chunks.push(chunk);
      });
      stream.once('error', done);
      stream.once('end', () => {
        if (stream.sizeExceeded || size > 131072)
          return done(new Error('Local demo mail exceeds the size limit.'));
        messages.unshift(
          `Received: ${new Date().toISOString()}\nTo: ${session.envelope.rcptTo.map((r) => r.address).join(', ')}\n` +
            Buffer.concat(chunks).toString('utf8'),
        );
        messages.splice(30);
        done();
      });
    },
    async start() {
      await new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(0, '127.0.0.1', resolve);
      });
      return `http://127.0.0.1:${server.address().port}/${token}`;
    },
    async stop() {
      if (server.listening) await new Promise((resolve) => server.close(resolve));
      messages.length = 0;
    },
  };
}
