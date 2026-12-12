import sharp from 'sharp';
import { createHash } from 'node:crypto';

export const digest = bytes => createHash('sha256').update(bytes).digest('hex');

// Metadata removal at container level: VP8/VP8L/ALPH compressed bytes are preserved.
export function stripWebpMetadata(input) {
  if (input.length < 12 || input.toString('ascii', 0, 4) !== 'RIFF' || input.toString('ascii', 8, 12) !== 'WEBP' || input.readUInt32LE(4) + 8 !== input.length)
    throw new Error('Contenitore WebP non valido.');
  const chunks = [];
  for (let offset = 12; offset < input.length;) {
    if (offset + 8 > input.length) throw new Error('Chunk WebP troncato.');
    const type = input.toString('ascii', offset, offset + 4);
    const length = input.readUInt32LE(offset + 4);
    const end = offset + 8 + length + (length % 2);
    if (end > input.length) throw new Error('Dimensione chunk WebP non valida.');
    // Unknown ancillary chunks may contain private metadata. ICCP is functional color data.
    if (['VP8X','ICCP','ANIM','ANMF','ALPH','VP8 ','VP8L'].includes(type)) {
      const chunk = Buffer.from(input.subarray(offset, end));
      if (type === 'VP8X') {
        if (length !== 10) throw new Error('VP8X non valido.');
        chunk[8] &= ~(0x08 | 0x04);
      }
      chunks.push(chunk);
    }
    offset = end;
  }
  const body = Buffer.concat([Buffer.from('WEBP'), ...chunks]);
  const header = Buffer.alloc(8); header.write('RIFF'); header.writeUInt32LE(body.length, 4);
  return Buffer.concat([header, body]);
}

export async function editorialImage(bytes, type) {
  if (type === 'image/svg+xml') {
    const svg = bytes.toString('utf8');
    // Institutional SVGs are only displayed as images; reject active/external constructs.
    if (/<\s*(script|foreignObject|iframe)\b|\bon\w+\s*=|<!ENTITY|@import|url\(\s*["']?\s*(?!#|data:)[^)]|(?:href|src)\s*=\s*["']\s*(?!#|data:image\/(?:png|webp|jpeg);base64,)[^"']+/i.test(svg))
      throw new Error('SVG con contenuti attivi o riferimenti esterni.');
    // Preserve institutional SVG copyright/license notices; raster metadata is handled separately.
    const clean = svg.replace(/<!DOCTYPE[^>]*>/gi, '');
    const meta = await sharp(Buffer.from(clean), { limitInputPixels: 100000000 }).metadata();
    const output = Buffer.from(clean);
    return { bytes: output, asset: { name: digest(output) + '.svg', sha256: digest(output), width: meta.width || 100, height: meta.height || 100, type } };
  }
  if (!['image/jpeg','image/png','image/webp','image/avif','image/tiff'].includes(type)) throw new Error('Formato immagine non autorizzato.');
  const image = sharp(bytes, { limitInputPixels: 100000000 });
  const meta = await image.metadata();
  if (!meta.width || !meta.height || (meta.pages ?? 1) > 1) throw new Error('Immagine non statica o dimensioni assenti.');
  const output = type === 'image/webp' && Math.max(meta.width, meta.height) <= 2560 && (!meta.orientation || meta.orientation === 1)
    ? stripWebpMetadata(bytes)
    : await image.rotate().resize({ width: 2560, height: 2560, fit: 'inside', withoutEnlargement: true }).webp({ quality: 84 }).toBuffer();
  const result = await sharp(output).metadata();
  if (result.exif || result.xmp || result.iptc) throw new Error('Metadati privati residui.');
  return { bytes: output, asset: { name: digest(output) + '.webp', sha256: digest(output), width: result.width, height: result.height, type: 'image/webp' } };
}
