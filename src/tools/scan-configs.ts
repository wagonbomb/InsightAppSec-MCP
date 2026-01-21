import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { InsightAppSecClient } from "../client/api-client.js";
import { formatResponse, formatErrorResponse } from "../utils/response-formatter.js";
import { paginationSchema, sortSchema } from "../schemas/common.js";

export function registerScanConfigTools(server: McpServer, client: InsightAppSecClient) {
  // List Scan Configs
  server.tool(
    "list_scan_configs",
    "List scan configurations with optional pagination",
    {
      ...paginationSchema,
      ...sortSchema,
    },
    async ({ index, size, sort }) => {
      const result = await client.get<unknown>("/scan-configs", { index, size, sort });

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(result.data);
    }
  );

  // Get Scan Config
  server.tool(
    "get_scan_config",
    "Get detailed information about a specific scan configuration",
    {
      scan_config_id: z.string().uuid().describe("The unique identifier of the scan configuration"),
    },
    async ({ scan_config_id }) => {
      const result = await client.get<unknown>(`/scan-configs/${scan_config_id}`);

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(result.data);
    }
  );

  // Create Scan Config
  server.tool(
    "create_scan_config",
    "Create a new scan configuration for an application",
    {
      name: z.string().min(1).describe("Name of the scan configuration"),
      app_id: z.string().uuid().describe("The ID of the application this config belongs to"),
      attack_template_id: z.string().uuid().describe("The ID of the attack template to use"),
      description: z.string().optional().describe("Description of the scan configuration"),
    },
    async ({ name, app_id, attack_template_id, description }) => {
      const body: Record<string, unknown> = {
        name,
        app: { id: app_id },
        attack_template: { id: attack_template_id },
      };

      if (description) {
        body.description = description;
      }

      const result = await client.post<unknown>("/scan-configs", body);

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(result.data, "Scan configuration created successfully");
    }
  );

  // Update Scan Config
  server.tool(
    "update_scan_config",
    "Update an existing scan configuration",
    {
      scan_config_id: z.string().uuid().describe("The unique identifier of the scan configuration"),
      name: z.string().min(1).optional().describe("New name for the scan configuration"),
      description: z.string().optional().describe("New description for the scan configuration"),
    },
    async ({ scan_config_id, name, description }) => {
      const body: Record<string, unknown> = {};
      if (name !== undefined) body.name = name;
      if (description !== undefined) body.description = description;

      const result = await client.put<unknown>(`/scan-configs/${scan_config_id}`, body);

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(result.data, "Scan configuration updated successfully");
    }
  );

  // Delete Scan Config
  server.tool(
    "delete_scan_config",
    "Delete a scan configuration",
    {
      scan_config_id: z.string().uuid().describe("The unique identifier of the scan configuration to delete"),
    },
    async ({ scan_config_id }) => {
      const result = await client.delete<unknown>(`/scan-configs/${scan_config_id}`);

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(null, "Scan configuration deleted successfully");
    }
  );
}
