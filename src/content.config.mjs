import { docsLoader, i18nLoader } from '@astrojs/starlight/loaders';
import { docsSchema, i18nSchema } from '@astrojs/starlight/schema';
import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';

import { parts } from './data/parts.mjs';

// part: the page is about that part of the platform; its title shows the logo and, while the part is not built, the
// label. status: only for a page about something not built that its part does not already say.
const front = z.object({ part: z.enum(parts.map((p) => p.id)).optional(), status: z.enum(['planned', 'now']).optional() });

export const collections = {
  docs: defineCollection({ loader: docsLoader(), schema: docsSchema({ extend: front }) }),
  i18n: defineCollection({ loader: i18nLoader(), schema: i18nSchema() }),
};
