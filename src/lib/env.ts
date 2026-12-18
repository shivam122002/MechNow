import { z } from "zod";

const optionalUrl = z.preprocess(value => value === "" ? undefined : value, z.string().url().optional());

const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().url().optional(),
  BETTER_AUTH_SECRET: z.string().min(32).optional(),
  BETTER_AUTH_URL: z.string().url().default("http://localhost:3000"),
  RESEND_API_KEY: z.string().optional(),
  RESEND_API_URL: z.string().url().default("https://api.resend.com/emails"),
  PAYMENT_PROVIDER: z.enum(["mock", "razorpay"]).default("mock"),
  RAZORPAY_KEY_ID: z.string().optional(),
  RAZORPAY_KEY_SECRET: z.string().optional(),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional(),
  NEXT_PUBLIC_RAZORPAY_KEY_ID: z.string().optional(),
  NEXT_PUBLIC_OSM_TILE_URL: z.string().url().default("https://tile.openstreetmap.org/{z}/{x}/{y}.png"),
  NEXT_PUBLIC_OSM_EMBED_URL: z.string().url().default("https://www.openstreetmap.org/export/embed.html"),
  SOCKET_IO_URL: optionalUrl,
  NEXT_PUBLIC_SOCKET_IO_URL: optionalUrl,
  NOMINATIM_URL: z.string().url().default("https://nominatim.openstreetmap.org"),
  NOMINATIM_USER_AGENT: z.string().min(3).default("MECHNOW/1.0"),
  OSRM_URL: optionalUrl,
});

export const serverEnv = serverEnvSchema.parse({
  NODE_ENV: process.env.NODE_ENV,
  DATABASE_URL: process.env.DATABASE_URL,
  BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET,
  BETTER_AUTH_URL: process.env.BETTER_AUTH_URL,
  RESEND_API_KEY: process.env.RESEND_API_KEY,
  RESEND_API_URL: process.env.RESEND_API_URL,
  PAYMENT_PROVIDER: process.env.PAYMENT_PROVIDER,
  RAZORPAY_KEY_ID: process.env.RAZORPAY_KEY_ID,
  RAZORPAY_KEY_SECRET: process.env.RAZORPAY_KEY_SECRET,
  RAZORPAY_WEBHOOK_SECRET: process.env.RAZORPAY_WEBHOOK_SECRET,
  NEXT_PUBLIC_RAZORPAY_KEY_ID: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
  NEXT_PUBLIC_OSM_TILE_URL: process.env.NEXT_PUBLIC_OSM_TILE_URL,
  NEXT_PUBLIC_OSM_EMBED_URL: process.env.NEXT_PUBLIC_OSM_EMBED_URL,
  SOCKET_IO_URL: process.env.SOCKET_IO_URL,
  NEXT_PUBLIC_SOCKET_IO_URL: process.env.NEXT_PUBLIC_SOCKET_IO_URL,
  NOMINATIM_URL: process.env.NOMINATIM_URL,
  NOMINATIM_USER_AGENT: process.env.NOMINATIM_USER_AGENT,
  OSRM_URL: process.env.OSRM_URL,
});

export const hasDatabase = Boolean(serverEnv.DATABASE_URL);
