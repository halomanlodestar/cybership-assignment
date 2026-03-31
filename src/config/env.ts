/** @format */

import { z } from "zod";

const envSchema = z.object({
  UPS_CLIENT_ID: z.string().min(1),
  UPS_CLIENT_SECRET: z.string().min(1),
  UPS_SHIPPER_NUMBER: z.string().min(1),
  UPS_BASE_URL: z.string().default("https://wwwcie.ups.com/api"),
  UPS_AUTH_URL: z
    .string()
    .default("https://wwwcie.ups.com/security/v1/oauth/token"),
});

const parseConfig = () => {
  try {
    return envSchema.parse(process.env);
  } catch (error) {
    console.error("❌ Invalid environment configuration:");
    if (error instanceof z.ZodError) {
      error.issues.forEach((err) => {
        console.error(`  ${err.path.join(".")}: ${err.message}`);
      });
    }
    process.exit(1);
  }
};

const config = parseConfig();

export const env = {
  providers: {
    ups: {
      clientId: config.UPS_CLIENT_ID,
      clientSecret: config.UPS_CLIENT_SECRET,
      shipperNumber: config.UPS_SHIPPER_NUMBER,
      baseUrl: config.UPS_BASE_URL,
      authUrl: config.UPS_AUTH_URL,
    },
  },
};
