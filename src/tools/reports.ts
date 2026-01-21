import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { InsightAppSecClient } from "../client/api-client.js";
import { formatResponse, formatErrorResponse } from "../utils/response-formatter.js";
import { paginationSchema } from "../schemas/common.js";

export function registerReportTools(server: McpServer, client: InsightAppSecClient) {
  // List Reports
  server.tool(
    "list_reports",
    "List generated reports with optional pagination",
    {
      ...paginationSchema,
    },
    async ({ index, size }) => {
      const result = await client.get<unknown>("/reports", { index, size });

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(result.data);
    }
  );

  // Generate Report
  server.tool(
    "generate_report",
    "Generate a new vulnerability report for an application or scan",
    {
      name: z.string().min(1).describe("Name of the report"),
      report_type: z.enum(["scan", "app", "compliance"]).describe("Type of report to generate"),
      format: z.enum(["PDF", "HTML", "CSV"]).optional().default("PDF").describe("Output format"),
      scan_id: z.string().uuid().optional().describe("Scan ID for scan-type reports"),
      app_id: z.string().uuid().optional().describe("App ID for app-type or compliance reports"),
    },
    async ({ name, report_type, format, scan_id, app_id }) => {
      const body: Record<string, unknown> = {
        name,
        report_type,
        format,
      };

      if (scan_id) body.scan = { id: scan_id };
      if (app_id) body.app = { id: app_id };

      const result = await client.post<unknown>("/reports", body);

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(result.data, "Report generation started. Use get_report_status to check progress.");
    }
  );

  // Get Report Status
  server.tool(
    "get_report_status",
    "Get the status and details of a generated report",
    {
      report_id: z.string().uuid().describe("The unique identifier of the report"),
    },
    async ({ report_id }) => {
      const result = await client.get<unknown>(`/reports/${report_id}`);

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(result.data);
    }
  );
}
