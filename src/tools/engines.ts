import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { InsightAppSecClient } from "../client/api-client.js";
import { formatResponse, formatErrorResponse } from "../utils/response-formatter.js";
import { paginationSchema } from "../schemas/common.js";

export function registerEngineTools(server: McpServer, client: InsightAppSecClient) {
  // List Engines
  server.tool(
    "list_engines",
    "List registered scan engines with optional pagination",
    {
      ...paginationSchema,
    },
    async ({ index, size }) => {
      const result = await client.get<unknown>("/engines", { index, size });

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(result.data);
    }
  );

  // Get Engine
  server.tool(
    "get_engine",
    "Get detailed information about a specific scan engine",
    {
      engine_id: z.string().uuid().describe("The unique identifier of the engine"),
    },
    async ({ engine_id }) => {
      const result = await client.get<unknown>(`/engines/${engine_id}`);

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(result.data);
    }
  );

  // List Engine Groups
  server.tool(
    "list_engine_groups",
    "List engine groups with optional pagination",
    {
      ...paginationSchema,
    },
    async ({ index, size }) => {
      const result = await client.get<unknown>("/engine-groups", { index, size });

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(result.data);
    }
  );

  // Get Engine Group
  server.tool(
    "get_engine_group",
    "Get detailed information about a specific engine group",
    {
      engine_group_id: z.string().uuid().describe("The unique identifier of the engine group"),
    },
    async ({ engine_group_id }) => {
      const result = await client.get<unknown>(`/engine-groups/${engine_group_id}`);

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(result.data);
    }
  );
}
