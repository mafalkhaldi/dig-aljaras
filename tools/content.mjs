// Reads everything under content/ into one object.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const GAME_FILE = path.join(ROOT, 'Dig-Aljaras-v2.html');
const MIME = { '.webp': 'image/webp', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg' };

const readJson = file => {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    throw new Error(path.relative(ROOT, file) + ': ' + e.message);
  }
};

export function readContent() {
  const dir = path.join(ROOT, 'content');
  const files = fs.readdirSync(path.join(dir, 'categories')).filter(f => f.endsWith('.json')).sort();
  const images = {};
  for (const folder of ['photos', 'flags', 'logos'])
    for (const file of fs.readdirSync(path.join(dir, 'images', folder)).sort()) {
      const { name, ext } = path.parse(file);
      if (!MIME[ext]) throw new Error('Unknown picture type: ' + folder + '/' + file);
      const id = folder + '/' + name;
      if (images[id]) throw new Error('Two pictures share the name ' + id);
      images[id] =
        'data:' + MIME[ext] + ';base64,' + fs.readFileSync(path.join(dir, 'images', folder, file)).toString('base64');
    }
  return {
    categories: files.map(f => readJson(path.join(dir, 'categories', f))),
    lineups: readJson(path.join(dir, 'lineups.json')),
    credits: readJson(path.join(dir, 'image-credits.json')),
    images
  };
}
