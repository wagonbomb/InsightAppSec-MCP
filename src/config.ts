import { z } from "zod";

const ConfigSchema = z.object({
  INSIGHTAPPSEC_API_KEY: z.string().min(1, "API key is required"),
  INSIGHTAPPSEC_REGION: z.enum(["us", "eu", "ap", "ca", "au"]).default("us"),
});

export type Config = z.infer<typeof ConfigSchema>;

export function loadConfig(): Config {
  const result = ConfigSchema.safeParse({
    INSIGHTAPPSEC_API_KEY: process.env.INSIGHTAPPSEC_API_KEY,
    INSIGHTAPPSEC_REGION: process.env.INSIGHTAPPSEC_REGION,
  });

  if (!result.success) {
    const errors = result.error.errors
      .map((e) => `${e.path.join(".")}: ${e.message}`)
      .join(", ");
    throw new Error(`Configuration error: ${errors}`);
  }

  return result.data;
}

export function buildBaseUrl(region: string): string {
  return `https://${region}.api.insight.rapid7.com/ias/v1`;
}
