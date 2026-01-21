#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { loadConfig } from "./config.js";
import { InsightAppSecClient } from "./client/api-client.js";
import { registerAppTools } from "./tools/apps.js";
import { registerScanTools } from "./tools/scans.js";
import { registerScanConfigTools } from "./tools/scan-configs.js";
import { registerVulnerabilityTools } from "./tools/vulnerabilities.js";
import { registerScheduleTools } from "./tools/schedules.js";
import { registerBlackoutTools } from "./tools/blackouts.js";
import { registerEngineTools } from "./tools/engines.js";
import { registerReportTools } from "./tools/reports.js";
import { registerSearchTools } from "./tools/search.js";
import { registerFileTools } from "./tools/files.js";
import { registerAuthTools } from "./tools/auth.js";

async function main() {
  // Load configuration from environment
  const config = loadConfig();

  // Initialize API client
  const client = new InsightAppSecClient(config);

  // Create MCP server
  const server = new McpServer({
    name: "insightappsec-mcp",
    version: "1.0.0",
  });

  // Register all tool modules
  registerAppTools(server, client);
  registerScanTools(server, client);
  registerScanConfigTools(server, client);
  registerVulnerabilityTools(server, client);
  registerScheduleTools(server, client);
  registerBlackoutTools(server, client);
  registerEngineTools(server, client);
  registerReportTools(server, client);
  registerSearchTools(server, client);
  registerFileTools(server, client);
  registerAuthTools(server, client);

  // Connect via stdio transport
  const transport = new StdioServerTransport();
  await server.connect(transport);

  // Log to stderr (stdout is used for MCP communication)
  console.error("InsightAppSec MCP Server started");
  console.error(`Region: ${config.INSIGHTAPPSEC_REGION}`);
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
