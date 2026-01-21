import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { InsightAppSecClient } from "../client/api-client.js";
import { formatResponse, formatErrorResponse } from "../utils/response-formatter.js";
import { paginationSchema, sortSchema, scanActionSchema } from "../schemas/common.js";

export function registerScanTools(server: McpServer, client: InsightAppSecClient) {
  // List Scans
  server.tool(
    "list_scans",
    "List scans with optional pagination, sorting, and filtering",
    {
      ...paginationSchema,
      ...sortSchema,
    },
    async ({ index, size, sort }) => {
      const result = await client.get<unknown>("/scans", { index, size, sort });

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(result.data);
    }
  );

  // Get Scan
  server.tool(
    "get_scan",
    "Get detailed information about a specific scan",
    {
      scan_id: z.string().uuid().describe("The unique identifier of the scan"),
    },
    async ({ scan_id }) => {
      const result = await client.get<unknown>(`/scans/${scan_id}`);

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(result.data);
    }
  );

  // Submit Scan
  server.tool(
    "submit_scan",
    "Submit a new scan based on a scan configuration",
    {
      scan_config_id: z.string().uuid().describe("The ID of the scan configuration to use"),
    },
    async ({ scan_config_id }) => {
      const result = await client.post<unknown>("/scans", {
        scan_config: { id: scan_config_id },
      });

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(result.data, "Scan submitted successfully");
    }
  );

  // Delete Scan
  server.tool(
    "delete_scan",
    "Delete a scan. Only scans in FAILED status can be deleted.",
    {
      scan_id: z.string().uuid().describe("The unique identifier of the scan to delete"),
    },
    async ({ scan_id }) => {
      const result = await client.delete<unknown>(`/scans/${scan_id}`);

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(null, "Scan deleted successfully");
    }
  );

  // Control Scan
  server.tool(
    "control_scan",
    "Control a running scan (pause, resume, stop, or cancel)",
    {
      scan_id: z.string().uuid().describe("The unique identifier of the scan"),
      action: scanActionSchema.describe("The action to perform on the scan"),
    },
    async ({ scan_id, action }) => {
      const result = await client.put<unknown>(`/scans/${scan_id}/action`, {
        action: action,
      });

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(null, `Scan ${action.toLowerCase()} action submitted successfully`);
    }
  );

  // Get Scan Execution Details
  server.tool(
    "get_scan_execution_details",
    "Get real-time execution metrics for a running or completed scan",
    {
      scan_id: z.string().uuid().describe("The unique identifier of the scan"),
    },
    async ({ scan_id }) => {
      const result = await client.get<unknown>(`/scans/${scan_id}/execution-details`);

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(result.data);
    }
  );

  // Get Scan Engine Events
  server.tool(
    "get_scan_engine_events",
    "Get engine event logs for a scan",
    {
      scan_id: z.string().uuid().describe("The unique identifier of the scan"),
      ...paginationSchema,
    },
    async ({ scan_id, index, size }) => {
      const result = await client.get<unknown>(`/scans/${scan_id}/engine-events`, {
        index,
        size,
      });

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(result.data);
    }
  );
}
