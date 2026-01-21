import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { InsightAppSecClient } from "../client/api-client.js";
import { formatResponse, formatErrorResponse } from "../utils/response-formatter.js";
import { paginationSchema, sortSchema, vulnerabilityStatusSchema, severitySchema } from "../schemas/common.js";

export function registerVulnerabilityTools(server: McpServer, client: InsightAppSecClient) {
  // List Vulnerabilities
  server.tool(
    "list_vulnerabilities",
    "List vulnerabilities with optional pagination, sorting, and filtering",
    {
      ...paginationSchema,
      ...sortSchema,
    },
    async ({ index, size, sort }) => {
      const result = await client.get<unknown>("/vulnerabilities", { index, size, sort });

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(result.data);
    }
  );

  // Get Vulnerability
  server.tool(
    "get_vulnerability",
    "Get detailed information about a specific vulnerability",
    {
      vulnerability_id: z.string().uuid().describe("The unique identifier of the vulnerability"),
    },
    async ({ vulnerability_id }) => {
      const result = await client.get<unknown>(`/vulnerabilities/${vulnerability_id}`);

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(result.data);
    }
  );

  // Update Vulnerability
  server.tool(
    "update_vulnerability",
    "Update the status or severity of a vulnerability",
    {
      vulnerability_id: z.string().uuid().describe("The unique identifier of the vulnerability"),
      status: vulnerabilityStatusSchema.optional().describe("New status for the vulnerability"),
      severity: severitySchema.optional().describe("New severity for the vulnerability"),
    },
    async ({ vulnerability_id, status, severity }) => {
      const body: Record<string, unknown> = {};
      if (status !== undefined) body.status = status;
      if (severity !== undefined) body.severity = severity;

      const result = await client.put<unknown>(`/vulnerabilities/${vulnerability_id}`, body);

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(result.data, "Vulnerability updated successfully");
    }
  );

  // Get Vulnerability Discoveries
  server.tool(
    "get_vulnerability_discoveries",
    "Get the discovery history for a vulnerability",
    {
      vulnerability_id: z.string().uuid().describe("The unique identifier of the vulnerability"),
      ...paginationSchema,
    },
    async ({ vulnerability_id, index, size }) => {
      const result = await client.get<unknown>(`/vulnerabilities/${vulnerability_id}/discoveries`, {
        index,
        size,
      });

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(result.data);
    }
  );

  // List Vulnerability Comments
  server.tool(
    "list_vulnerability_comments",
    "List all comments on a vulnerability",
    {
      vulnerability_id: z.string().uuid().describe("The unique identifier of the vulnerability"),
    },
    async ({ vulnerability_id }) => {
      const result = await client.get<unknown>(`/vulnerabilities/${vulnerability_id}/comments`);

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(result.data);
    }
  );

  // Add Vulnerability Comment
  server.tool(
    "add_vulnerability_comment",
    "Add a comment to a vulnerability",
    {
      vulnerability_id: z.string().uuid().describe("The unique identifier of the vulnerability"),
      content: z.string().min(1).describe("The comment text to add"),
    },
    async ({ vulnerability_id, content }) => {
      const result = await client.post<unknown>(`/vulnerabilities/${vulnerability_id}/comments`, {
        content,
      });

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(result.data, "Comment added successfully");
    }
  );
}
