import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { InsightAppSecClient } from "../client/api-client.js";
import { formatResponse, formatErrorResponse } from "../utils/response-formatter.js";
import { paginationSchema } from "../schemas/common.js";

export function registerBlackoutTools(server: McpServer, client: InsightAppSecClient) {
  // List Blackouts
  server.tool(
    "list_blackouts",
    "List blackout windows with optional pagination",
    {
      ...paginationSchema,
    },
    async ({ index, size }) => {
      const result = await client.get<unknown>("/blackouts", { index, size });

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(result.data);
    }
  );

  // Get Blackout
  server.tool(
    "get_blackout",
    "Get detailed information about a specific blackout window",
    {
      blackout_id: z.string().uuid().describe("The unique identifier of the blackout window"),
    },
    async ({ blackout_id }) => {
      const result = await client.get<unknown>(`/blackouts/${blackout_id}`);

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(result.data);
    }
  );

  // Create Blackout
  server.tool(
    "create_blackout",
    "Create a blackout window to prevent scans during maintenance periods",
    {
      name: z.string().min(1).describe("Name of the blackout window"),
      start: z.string().describe("Start time in ISO 8601 format (e.g., 2024-01-15T09:00:00Z)"),
      stop: z.string().describe("Stop time in ISO 8601 format"),
      enabled: z.boolean().optional().default(true).describe("Whether the blackout is enabled"),
      all_scan_configs: z.boolean().optional().default(false).describe("Apply to all scan configs globally"),
    },
    async ({ name, start, stop, enabled, all_scan_configs }) => {
      const result = await client.post<unknown>("/blackouts", {
        name,
        start,
        stop,
        enabled,
        all_scan_configs,
      });

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(result.data, "Blackout window created successfully");
    }
  );

  // Update Blackout
  server.tool(
    "update_blackout",
    "Update an existing blackout window",
    {
      blackout_id: z.string().uuid().describe("The unique identifier of the blackout window"),
      name: z.string().optional().describe("New name for the blackout window"),
      start: z.string().optional().describe("New start time (ISO 8601)"),
      stop: z.string().optional().describe("New stop time (ISO 8601)"),
      enabled: z.boolean().optional().describe("Enable or disable the blackout"),
    },
    async ({ blackout_id, name, start, stop, enabled }) => {
      const body: Record<string, unknown> = {};
      if (name !== undefined) body.name = name;
      if (start !== undefined) body.start = start;
      if (stop !== undefined) body.stop = stop;
      if (enabled !== undefined) body.enabled = enabled;

      const result = await client.put<unknown>(`/blackouts/${blackout_id}`, body);

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(result.data, "Blackout window updated successfully");
    }
  );

  // Delete Blackout
  server.tool(
    "delete_blackout",
    "Delete a blackout window",
    {
      blackout_id: z.string().uuid().describe("The unique identifier of the blackout window to delete"),
    },
    async ({ blackout_id }) => {
      const result = await client.delete<unknown>(`/blackouts/${blackout_id}`);

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(null, "Blackout window deleted successfully");
    }
  );
}
