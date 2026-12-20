import { readFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const root = process.cwd();
const svgPath = path.join(root, 'public', 'icons', 'icon.svg');
const outDir = path.join(root, 'public', 'icons');
const svg = await readFile(svgPath);

await mkdir(outDir, { recursive: true });

const targets = [
  { file: 'icon-192.png', size: 192 },
  { file: 'icon-512.png', size: 512 },
  { file: 'icon-maskable-512.png', size: 512 },
  { file: 'apple-touch-icon.png', size: 180 },
];

for (const target of targets) {
  await sharp(svg, { density: 384 })
    .resize(target.size, target.size, { fit: 'cover' })
    .png()
    .toFile(path.join(outDir, target.file));
  console.log(`generated ${target.file}`);
}
