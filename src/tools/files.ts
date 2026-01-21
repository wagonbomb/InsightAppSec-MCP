import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { InsightAppSecClient } from "../client/api-client.js";
import { formatResponse, formatErrorResponse } from "../utils/response-formatter.js";
import { paginationSchema } from "../schemas/common.js";

const fileTypeSchema = z.enum([
  "MACRO",
  "RECORDED_TRAFFIC",
  "SELENIUM",
  "CERTIFICATE",
  "SWAGGER",
  "WSDL",
  "GRAPHQL",
]);

export function registerFileTools(server: McpServer, client: InsightAppSecClient) {
  // List Files
  server.tool(
    "list_files",
    "List all files for an application (macros, traffic files, selenium scripts, etc.)",
    {
      app_id: z.string().uuid().describe("The unique identifier of the application"),
      ...paginationSchema,
    },
    async ({ app_id, index, size }) => {
      const result = await client.get<unknown>(`/apps/${app_id}/files`, { index, size });

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(result.data);
    }
  );

  // Get File
  server.tool(
    "get_file",
    "Get file metadata by ID",
    {
      app_id: z.string().uuid().describe("The unique identifier of the application"),
      file_id: z.string().uuid().describe("The unique identifier of the file"),
    },
    async ({ app_id, file_id }) => {
      const result = await client.get<unknown>(`/apps/${app_id}/files/${file_id}`);

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(result.data);
    }
  );

  // Create File (metadata only)
  server.tool(
    "create_file",
    `Create file metadata entry. After creating, use upload_file_content to upload the actual file.

Supported file types:
- MACRO: Recorded authentication sequences (.rec)
- RECORDED_TRAFFIC: HTTP traffic captures (.har, .trec, .saz)
- SELENIUM: Browser automation scripts (.html, .side)
- CERTIFICATE: SSL certificates (.pfx)
- SWAGGER: API specifications (.json, .yaml)
- WSDL: Web service definitions (.wsdl)
- GRAPHQL: GraphQL schemas (.graphqls)`,
    {
      app_id: z.string().uuid().describe("The unique identifier of the application"),
      name: z.string().min(1).max(200).describe("Name of the file"),
      type: fileTypeSchema.describe("Type of file"),
      description: z.string().max(2000).optional().describe("Description of the file"),
    },
    async ({ app_id, name, type, description }) => {
      const body: Record<string, unknown> = { name, type };
      if (description) body.description = description;

      const result = await client.post<unknown>(`/apps/${app_id}/files`, body);

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(result.data, "File metadata created. Use upload_file_content to upload the actual file content.");
    }
  );

  // Upload File Content
  server.tool(
    "upload_file_content",
    "Upload binary file content. The file metadata must be created first using create_file.",
    {
      app_id: z.string().uuid().describe("The unique identifier of the application"),
      file_id: z.string().uuid().describe("The unique identifier of the file"),
      content_base64: z.string().describe("Base64-encoded file content"),
    },
    async ({ app_id, file_id, content_base64 }) => {
      // Decode base64 to Uint8Array
      const buffer = Buffer.from(content_base64, "base64");
      const binaryContent = new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength);

      const result = await client.postBinary<unknown>(
        `/apps/${app_id}/files/${file_id}`,
        binaryContent
      );

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(null, "File content uploaded successfully");
    }
  );

  // Delete File
  server.tool(
    "delete_file",
    "Delete a file from an application",
    {
      app_id: z.string().uuid().describe("The unique identifier of the application"),
      file_id: z.string().uuid().describe("The unique identifier of the file to delete"),
    },
    async ({ app_id, file_id }) => {
      const result = await client.delete<unknown>(`/apps/${app_id}/files/${file_id}`);

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(null, "File deleted successfully");
    }
  );

  // Download File
  server.tool(
    "download_file",
    "Download file content as base64-encoded string",
    {
      app_id: z.string().uuid().describe("The unique identifier of the application"),
      file_id: z.string().uuid().describe("The unique identifier of the file"),
    },
    async ({ app_id, file_id }) => {
      const result = await client.getBinary(`/apps/${app_id}/files/${file_id}`);

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      // Convert binary to base64
      const base64Content = Buffer.from(result.data!).toString("base64");

      return formatResponse({
        content_base64: base64Content,
        size_bytes: result.data!.length,
      });
    }
  );
}
