import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { InsightAppSecClient } from "../client/api-client.js";
import { formatResponse, formatErrorResponse } from "../utils/response-formatter.js";
import { paginationSchema } from "../schemas/common.js";

export function registerScheduleTools(server: McpServer, client: InsightAppSecClient) {
  // List Schedules
  server.tool(
    "list_schedules",
    "List scan schedules with optional pagination",
    {
      ...paginationSchema,
    },
    async ({ index, size }) => {
      const result = await client.get<unknown>("/schedules", { index, size });

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(result.data);
    }
  );

  // Get Schedule
  server.tool(
    "get_schedule",
    "Get detailed information about a specific schedule",
    {
      schedule_id: z.string().uuid().describe("The unique identifier of the schedule"),
    },
    async ({ schedule_id }) => {
      const result = await client.get<unknown>(`/schedules/${schedule_id}`);

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(result.data);
    }
  );

  // Create Schedule
  server.tool(
    "create_schedule",
    "Create a new scan schedule for automated recurring scans",
    {
      scan_config_id: z.string().uuid().describe("The ID of the scan configuration to schedule"),
      frequency: z.enum(["ONCE", "DAILY", "WEEKLY", "MONTHLY"]).describe("How often the scan should run"),
      first_start: z.string().describe("ISO 8601 datetime for the first scheduled run (e.g., 2024-01-15T09:00:00Z)"),
      enabled: z.boolean().optional().default(true).describe("Whether the schedule is enabled"),
    },
    async ({ scan_config_id, frequency, first_start, enabled }) => {
      const result = await client.post<unknown>("/schedules", {
        scan_config: { id: scan_config_id },
        frequency,
        first_start,
        enabled,
      });

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(result.data, "Schedule created successfully");
    }
  );

  // Update Schedule
  server.tool(
    "update_schedule",
    "Update an existing scan schedule",
    {
      schedule_id: z.string().uuid().describe("The unique identifier of the schedule"),
      frequency: z.enum(["ONCE", "DAILY", "WEEKLY", "MONTHLY"]).optional().describe("New frequency"),
      first_start: z.string().optional().describe("New start time (ISO 8601)"),
      enabled: z.boolean().optional().describe("Enable or disable the schedule"),
    },
    async ({ schedule_id, frequency, first_start, enabled }) => {
      const body: Record<string, unknown> = {};
      if (frequency !== undefined) body.frequency = frequency;
      if (first_start !== undefined) body.first_start = first_start;
      if (enabled !== undefined) body.enabled = enabled;

      const result = await client.put<unknown>(`/schedules/${schedule_id}`, body);

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(result.data, "Schedule updated successfully");
    }
  );

  // Delete Schedule
  server.tool(
    "delete_schedule",
    "Delete a scan schedule",
    {
      schedule_id: z.string().uuid().describe("The unique identifier of the schedule to delete"),
    },
    async ({ schedule_id }) => {
      const result = await client.delete<unknown>(`/schedules/${schedule_id}`);

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(null, "Schedule deleted successfully");
    }
  );
}
