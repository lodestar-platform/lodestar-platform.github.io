import { docsLoader, i18nLoader } from '@astrojs/starlight/loaders';
import { docsSchema, i18nSchema } from '@astrojs/starlight/schema';
import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';

// A page declares whether what it describes is built, planned, or a mix (planned parts marked inline); an overview
// page declares none.
const status = z.object({ status: z.enum(['built', 'planned', 'mixed']).optional() });

export const collections = {
  docs: defineCollection({ loader: docsLoader(), schema: docsSchema({ extend: status }) }),
  i18n: defineCollection({ loader: i18nLoader(), schema: i18nSchema() }),
};
