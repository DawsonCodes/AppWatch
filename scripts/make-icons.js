/**
 * Redraws the PNG icons from public/icons/favicon.svg. Needs `sharp`, which
 * isn't a dependency: `npm install --no-save sharp` first.
 */

import sharp from 'sharp';

async function draw(size, name, { solid = false } = {}) {
  let icon = sharp('public/icons/favicon.svg', { density: 600 }).resize(size, size);
  // Phones cut the corners themselves, so theirs are filled in.
  if (solid) icon = icon.flatten({ background: '#17191d' });
  await icon.png({ palette: true }).toFile(`public/icons/${name}.png`);
}

await draw(192, 'icon-192');
await draw(512, 'icon-512');
await draw(512, 'icon-maskable-512', { solid: true });
await draw(180, 'apple-touch-icon', { solid: true });
