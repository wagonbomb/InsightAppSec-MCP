import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { InsightAppSecClient } from "../client/api-client.js";
import { formatResponse, formatErrorResponse } from "../utils/response-formatter.js";
import { paginationSchema, sortSchema } from "../schemas/common.js";

export function registerAppTools(server: McpServer, client: InsightAppSecClient) {
  // List Apps
  server.tool(
    "list_apps",
    "List all applications with optional pagination and sorting",
    {
      ...paginationSchema,
      ...sortSchema,
    },
    async ({ index, size, sort }) => {
      const result = await client.get<unknown>("/apps", { index, size, sort });

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(result.data);
    }
  );

  // Get App
  server.tool(
    "get_app",
    "Get detailed information about a specific application",
    {
      app_id: z.string().uuid().describe("The unique identifier of the application"),
    },
    async ({ app_id }) => {
      const result = await client.get<unknown>(`/apps/${app_id}`);

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(result.data);
    }
  );

  // Create App
  server.tool(
    "create_app",
    "Create a new application",
    {
      name: z.string().min(1).describe("Name of the application"),
      description: z.string().optional().describe("Description of the application"),
    },
    async ({ name, description }) => {
      const body: Record<string, unknown> = { name };
      if (description) {
        body.description = description;
      }

      const result = await client.post<unknown>("/apps", body);

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(result.data, "Application created successfully");
    }
  );

  // Update App
  server.tool(
    "update_app",
    "Update an existing application",
    {
      app_id: z.string().uuid().describe("The unique identifier of the application"),
      name: z.string().min(1).optional().describe("New name for the application"),
      description: z.string().optional().describe("New description for the application"),
    },
    async ({ app_id, name, description }) => {
      const body: Record<string, unknown> = {};
      if (name !== undefined) body.name = name;
      if (description !== undefined) body.description = description;

      const result = await client.put<unknown>(`/apps/${app_id}`, body);

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(result.data, "Application updated successfully");
    }
  );

  // Delete App
  server.tool(
    "delete_app",
    "Delete an application. This will also delete all associated scan configs, scans, and vulnerabilities.",
    {
      app_id: z.string().uuid().describe("The unique identifier of the application to delete"),
    },
    async ({ app_id }) => {
      const result = await client.delete<unknown>(`/apps/${app_id}`);

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(null, "Application deleted successfully");
    }
  );

  // Manage App Tags
  server.tool(
    "manage_app_tags",
    "Add or remove tags from an application",
    {
      app_id: z.string().uuid().describe("The unique identifier of the application"),
      action: z.enum(["add", "remove"]).describe("Whether to add or remove the tag"),
      tag_id: z.string().uuid().describe("The unique identifier of the tag"),
    },
    async ({ app_id, action, tag_id }) => {
      if (action === "add") {
        const result = await client.put<unknown>(`/apps/${app_id}/tags/${tag_id}`, {});

        if (result.error) {
          return formatErrorResponse(result.error);
        }

        return formatResponse(null, "Tag added to application successfully");
      } else {
        const result = await client.delete<unknown>(`/apps/${app_id}/tags/${tag_id}`);

        if (result.error) {
          return formatErrorResponse(result.error);
        }

        return formatResponse(null, "Tag removed from application successfully");
      }
    }
  );
}
