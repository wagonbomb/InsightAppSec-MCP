import { z } from "zod";

// Pagination parameters used across list endpoints
export const paginationSchema = {
  index: z
    .number()
    .int()
    .min(0)
    .optional()
    .describe("Page index (0-based, default: 0)"),
  size: z
    .number()
    .int()
    .min(1)
    .max(1000)
    .optional()
    .describe("Results per page (default: 50, max: 1000)"),
};

// Sort parameter
export const sortSchema = {
  sort: z
    .string()
    .optional()
    .describe("Sort field and direction (e.g., 'name,ASC' or 'submit_time,DESC')"),
};

// UUID validation
export const uuidSchema = z.string().uuid();

// Common status enums
export const scanStatusSchema = z.enum([
  "QUEUED",
  "RUNNING",
  "PAUSED",
  "STOPPED",
  "COMPLETE",
  "FAILED",
  "CANCELLING",
  "CANCELLED",
]);

export const vulnerabilityStatusSchema = z.enum([
  "UNREVIEWED",
  "FALSE_POSITIVE",
  "VERIFIED",
  "IGNORED",
  "REMEDIATED",
  "DUPLICATE",
]);

export const severitySchema = z.enum([
  "SAFE",
  "INFORMATIONAL",
  "LOW",
  "MEDIUM",
  "HIGH",
]);

export const scanActionSchema = z.enum(["PAUSE", "RESUME", "STOP", "CANCEL"]);
