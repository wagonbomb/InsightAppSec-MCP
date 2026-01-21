import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { InsightAppSecClient } from "../client/api-client.js";
import { formatResponse, formatErrorResponse } from "../utils/response-formatter.js";
import { paginationSchema } from "../schemas/common.js";

export function registerSearchTools(server: McpServer, client: InsightAppSecClient) {
  // Search
  server.tool(
    "search",
    `Universal search across InsightAppSec resources using DSL query syntax.

Examples:
- Search high severity vulns: type=VULNERABILITY, query="vulnerability.severity='HIGH'"
- Search running scans: type=SCAN, query="scan.status='RUNNING'"
- Search apps by name: type=APP, query="app.name CONTAINS 'prod'"

Query operators: =, !=, <, >, <=, >=, CONTAINS, IN, AND, OR`,
    {
      type: z
        .enum(["VULNERABILITY", "SCAN", "SCAN_CONFIG", "APP", "SCHEDULE", "BLACKOUT", "MODULE", "ATTACK_TEMPLATE", "ENGINE", "ENGINE_GROUP"])
        .describe("The resource type to search"),
      query: z.string().describe("DSL query string (e.g., \"vulnerability.severity='HIGH'\")"),
      ...paginationSchema,
    },
    async ({ type, query, index, size }) => {
      const result = await client.post<unknown>("/search", {
        type,
        query,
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
