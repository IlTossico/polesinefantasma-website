import { z } from 'zod';
const id = z.uuid();
export const slug = z.string().regex(/^[a-z0-9]+(?:[-_][a-z0-9]+)*$/);
const text = z.string();
const ref = id.nullable();
const named = z.strictObject({ id, name: text });
const asset = z.strictObject({ name: z.string().regex(/^(?:articoli|gallerie|comuni|hero|luoghi|video|altro)\/(?:[a-z0-9]+(?:[-_][a-z0-9]+)*\/)?[a-z0-9]+(?:-[a-z0-9]+)*\.(webp|svg)$/), sha256: z.string().regex(/^[a-f0-9]{64}$/), width: z.number().positive(), height: z.number().positive(), type: z.enum(['image/webp','image/svg+xml']) });
export const articleSchema = z.strictObject({
  id, title: text.min(1), slug, date: z.iso.date(), description: text, municipalityId: id,
  locality: text, hero: ref, thumbnail: ref, heroTitle: text, heroSubtitle: text,
  authors: z.array(id), photographers: z.array(id), tags: z.array(id), photographs: z.array(id),
  photoYear: z.number().int().nullable(), photoMonth: z.number().int().min(1).max(12).nullable(),
  updated: z.iso.date().nullable(), publishAt: text.nullable(), expiresAt: text.nullable(),
});
export const catalogSchema = z.strictObject({
  format: z.literal(1),
  municipalities: z.array(z.strictObject({ id, title: text.min(1), slug, published: z.boolean(), subtitle: text, center: z.tuple([z.number().min(-180).max(180),z.number().min(-90).max(90)]), crest: text.nullable(), hero: ref, credits: z.record(z.string(),text) })),
  places: z.array(z.strictObject({ id, title: text.min(1), slug, municipalityId: id, description: text, cover: ref, hero: ref })),
  galleries: z.array(z.strictObject({ id, title: text.min(1), slug, placeId: id, description: text, credits: text, images: z.array(z.strictObject({ photoId: id, alt: text, caption: text, credits: text, author: text, thumbnail: ref })).min(1) })),
  sources: z.array(z.strictObject({ id, kind: z.enum(['video','fonti']), title: text, placeId: id, description: text, url: z.url(), thumbnail: text.nullable() })),
  photos: z.array(z.strictObject({ id, title: text, asset: text, alt: text, caption: text, credits: text, date: text.nullable(), municipalityIds: z.array(id), placeIds: z.array(id), photographers: z.array(id), tags: z.array(id) })),
  authors: z.array(named), photographers: z.array(named), tags: z.array(named),
  heroes: z.array(z.strictObject({ id, photoId: id, caption: text })), assets: z.array(asset),
  home: z.strictObject({ title: text, aboutTitle: text, contactsTitle: text, aboutParagraphs: z.array(text), contactsParagraphs: z.array(text) }),
  settings: z.strictObject({ title: text.min(1), description: text, email: text, facebook: text, instagram: text, youtube: text }),
});
export function assertSafeMarkdown(body) {
  if (/<\/?(?:script|iframe|object|embed|style)\b|\bon\w+\s*=|javascript\s*:|data\s*:\s*text\/html|(?:geo:|[?&](?:access_token|token|key)=)/i.test(body))
    throw new Error('Contenuto Markdown non sicuro: revisione editoriale richiesta.');
  const unknown = body.replaceAll('{{< crediti-stemmi >}}','');
  if (/\{\{[<%]/.test(unknown)) throw new Error('Shortcode non riconosciuto.');
}
export function safePublicUrl(value) {
  const url = new URL(value);
  if (!['http:','https:'].includes(url.protocol) || url.username || url.password || [...url.searchParams.keys()].some(k=>/token|secret|password|api_key/i.test(k)))
    throw new Error('URL pubblico non valido.');
  return url.href;
}
