import { ApiError } from "../client/api-client.js";

// Type compatible with MCP SDK's expected response format
type McpToolResponse = {
  [key: string]: unknown;
  content: Array<{ type: "text"; text: string }>;
  isError?: boolean;
};

export function formatResponse(data: unknown, message?: string): McpToolResponse {
  const output = message ? { message, data } : data;

  return {
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(output, null, 2),
      },
    ],
  };
}

export function formatErrorResponse(error: ApiError): McpToolResponse {
  const errorOutput: Record<string, unknown> = {
    error: true,
    status: error.status,
    message: error.message,
  };

  if (error.correlationId) {
    errorOutput.correlationId = error.correlationId;
  }

  if (error.details) {
    errorOutput.details = error.details;
  }

  return {
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(errorOutput, null, 2),
      },
    ],
    isError: true,
  };
}
