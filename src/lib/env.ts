import { z } from "zod";

const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().url().optional(),
  BETTER_AUTH_SECRET: z.string().min(32).optional(),
  BETTER_AUTH_URL: z.string().url().default("http://localhost:3000"),
  RESEND_API_KEY: z.string().optional(),
  RESEND_API_URL: z.string().url().default("https://api.resend.com/emails"),
  NEXT_PUBLIC_OSM_TILE_URL: z.string().url().default("https://tile.openstreetmap.org/{z}/{x}/{y}.png"),
  NEXT_PUBLIC_OSM_EMBED_URL: z.string().url().default("https://www.openstreetmap.org/export/embed.html"),
});

export const serverEnv = serverEnvSchema.parse({
  NODE_ENV: process.env.NODE_ENV,
  DATABASE_URL: process.env.DATABASE_URL,
  BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET,
  BETTER_AUTH_URL: process.env.BETTER_AUTH_URL,
  RESEND_API_KEY: process.env.RESEND_API_KEY,
  RESEND_API_URL: process.env.RESEND_API_URL,
  NEXT_PUBLIC_OSM_TILE_URL: process.env.NEXT_PUBLIC_OSM_TILE_URL,
  NEXT_PUBLIC_OSM_EMBED_URL: process.env.NEXT_PUBLIC_OSM_EMBED_URL,
});

export const hasDatabase = Boolean(serverEnv.DATABASE_URL);
