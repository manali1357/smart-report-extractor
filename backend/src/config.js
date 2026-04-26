const { z } = require("zod");

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  MAX_FILE_SIZE_MB: z.coerce.number().positive().default(10),
  LLM_API_URL: z.string().trim().optional().or(z.literal("")),
  LLM_API_KEY: z.string().trim().optional().or(z.literal("")),
  LLM_MODEL: z.string().trim().optional().or(z.literal(""))
});

function loadConfig() {
  const parsed = envSchema.safeParse(process.env);

  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");

    throw new Error(`Invalid environment configuration: ${details}`);
  }

  const data = parsed.data;

  return {
    port: data.PORT,
    nodeEnv: data.NODE_ENV,
    maxFileSizeBytes: data.MAX_FILE_SIZE_MB * 1024 * 1024,
    llm: {
      apiUrl: data.LLM_API_URL || null,
      apiKey: data.LLM_API_KEY || null,
      model: data.LLM_MODEL || null
    }
  };
}

module.exports = { loadConfig };
