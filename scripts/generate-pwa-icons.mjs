import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const sharp = require('sharp'); // Installed with Next.js image optimization.
const root = fileURLToPath(new URL('..', import.meta.url));
const source = root + '/public/branding/daffodil-university.svg';
const output = root + '/public/icons';
await mkdir(output, { recursive: true });
const wordmark = await sharp(source).resize(1000, 265).png().toBuffer();
// The existing university wordmark includes the crest at its left edge.
const crest = await sharp(wordmark)
  .extract({ left: 0, top: 0, width: 245, height: 265 })
  .png()
  .toBuffer();
for (const [name, size, inset] of [
  ['icon-192.png', 192, 28],
  ['icon-512.png', 512, 74],
  ['icon-maskable-512.png', 512, 100],
  ['apple-touch-icon.png', 180, 28],
]) {
  const mark = await sharp(crest)
    .resize(size - inset * 2, size - inset * 2, { fit: 'inside' })
    .toBuffer();
  await sharp({ create: { width: size, height: size, channels: 4, background: '#ffffff' } })
    .composite([{ input: mark, gravity: 'centre' }])
    .png()
    .toFile(output + '/' + name);
}
console.log('Generated Android, maskable and Apple icons from the existing DIU crest.');
