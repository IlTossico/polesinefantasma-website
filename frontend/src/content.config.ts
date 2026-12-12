import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';
const id=z.uuid();
const reference=id.nullable();
const articoli=defineCollection({loader:glob({pattern:'*.md',base:'./content/articoli',generateId:({data})=>String(data.id)}),schema:z.object({
  id,title:z.string().min(1),slug:z.string().regex(/^[a-z0-9]+(?:[-_][a-z0-9]+)*$/),date:z.coerce.date(),description:z.string(),municipalityId:id,locality:z.string(),
  hero:reference,thumbnail:reference,heroTitle:z.string(),heroSubtitle:z.string(),authors:z.array(id),photographers:z.array(id),tags:z.array(id),photographs:z.array(id),
  photoYear:z.number().nullable(),photoMonth:z.number().nullable(),updated:z.coerce.date().nullable(),publishAt:z.string().nullable(),expiresAt:z.string().nullable(),
})});
const pagine=defineCollection({loader:glob({pattern:'*.md',base:'./content/pagine'}),schema:z.object({id,title:z.string(),slug:z.enum(['privacy','disclaimer','crediti'])})});
export const collections={articoli,pagine};
