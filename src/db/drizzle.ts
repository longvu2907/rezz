import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './schema';
import '@/lib/envConfig';

export const db = drizzle(process.env.DATABASE_URL!, { schema, logger: true });
