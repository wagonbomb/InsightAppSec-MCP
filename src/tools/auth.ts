import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { InsightAppSecClient } from "../client/api-client.js";
import { formatResponse, formatErrorResponse } from "../utils/response-formatter.js";

export function registerAuthTools(server: McpServer, client: InsightAppSecClient) {
  // Get Scan Config Options
  server.tool(
    "get_scan_config_options",
    "Get the full scan configuration options including authentication settings",
    {
      scan_config_id: z.string().uuid().describe("The unique identifier of the scan configuration"),
    },
    async ({ scan_config_id }) => {
      const result = await client.get<unknown>(`/scan-configs/${scan_config_id}/options`);

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(result.data);
    }
  );

  // Configure Form Authentication
  server.tool(
    "configure_form_auth",
    "Configure form-based authentication (username/password login) for a scan configuration",
    {
      scan_config_id: z.string().uuid().describe("The unique identifier of the scan configuration"),
      username_field: z.string().describe("Form field name for username (e.g., 'username', 'email')"),
      password_field: z.string().describe("Form field name for password (e.g., 'password', 'pass')"),
      username: z.string().describe("Test username to use for authentication"),
      password: z.string().describe("Test password to use for authentication"),
      login_link_regex: z.string().optional().describe("Regex pattern to find login page links"),
      logged_in_regex: z.string().optional().describe("Regex pattern to detect successful login (e.g., 'Welcome|Dashboard')"),
      logout_link_regex: z.string().optional().describe("Regex pattern to detect logout links to avoid"),
    },
    async ({ scan_config_id, username_field, password_field, username, password, login_link_regex, logged_in_regex, logout_link_regex }) => {
      const authConfig: Record<string, unknown> = {
        type: "FORM",
        username_form: username_field,
        password_form: password_field,
        username_http: username,
        password_http: password,
      };

      if (login_link_regex) authConfig.login_link_regex = login_link_regex;
      if (logged_in_regex) authConfig.logged_in_regex = logged_in_regex;
      if (logout_link_regex) authConfig.logout_link_regex = logout_link_regex;

      const result = await client.patch<unknown>(`/scan-configs/${scan_config_id}/options`, {
        auth_config: authConfig,
      });

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(result.data, "Form authentication configured successfully");
    }
  );

  // Configure OAuth
  server.tool(
    "configure_oauth",
    "Configure OAuth 2.0 authentication for a scan configuration",
    {
      scan_config_id: z.string().uuid().describe("The unique identifier of the scan configuration"),
      grant_type: z.enum(["AUTHORIZATION_CODE", "CLIENT_CREDENTIALS", "RESOURCE_OWNER_PASSWORD", "IMPLICIT"])
        .describe("OAuth grant type"),
      token_url: z.string().url().describe("Token endpoint URL"),
      client_id: z.string().describe("OAuth client ID"),
      client_secret: z.string().describe("OAuth client secret"),
      scope: z.string().optional().describe("OAuth scope (space-separated)"),
      authorization_url: z.string().url().optional().describe("Authorization URL (for authorization_code grant)"),
      redirect_uri: z.string().url().optional().describe("Redirect URI (for authorization_code grant)"),
      username: z.string().optional().describe("Username (for resource_owner_password grant)"),
      password: z.string().optional().describe("Password (for resource_owner_password grant)"),
    },
    async ({ scan_config_id, grant_type, token_url, client_id, client_secret, scope, authorization_url, redirect_uri, username, password }) => {
      const oauthConfig: Record<string, unknown> = {
        authorization_grant_type: grant_type,
        token_server_url: token_url,
        client_id,
        client_secret,
      };

      if (scope) oauthConfig.scope = scope;
      if (authorization_url) oauthConfig.authorization_server_url = authorization_url;
      if (redirect_uri) oauthConfig.redirect_uri = redirect_uri;
      if (username) oauthConfig.username = username;
      if (password) oauthConfig.password = password;

      const result = await client.patch<unknown>(`/scan-configs/${scan_config_id}/options`, {
        auth_config: {
          oauth_config: oauthConfig,
        },
      });

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(result.data, "OAuth authentication configured successfully");
    }
  );

  // Configure Token Replacement
  server.tool(
    "configure_token_replacement",
    `Configure global token replacement rules to extract tokens from responses and inject them into subsequent requests.

Use this for dynamic tokens like CSRF tokens, API keys, or session identifiers that need to be captured and replayed.`,
    {
      scan_config_id: z.string().uuid().describe("The unique identifier of the scan configuration"),
      extraction_location: z.enum(["REQUEST_URL", "REQUEST_HEADER", "REQUEST_BODY", "RESPONSE_HEADER", "RESPONSE_BODY", "REQUEST_COOKIE"])
        .describe("Where to extract the token from"),
      extraction_pattern: z.string().describe("Regex pattern to extract the token value"),
      injection_location: z.enum(["REQUEST_URL", "REQUEST_HEADER", "REQUEST_BODY", "REQUEST_COOKIE"])
        .describe("Where to inject the token"),
      injection_parameter: z.string().describe("Parameter/field name where the token should be injected"),
      match_criteria: z.enum(["LITERAL", "WILDCARD", "REGEX"]).optional().default("REGEX")
        .describe("How to match the extraction pattern"),
    },
    async ({ scan_config_id, extraction_location, extraction_pattern, injection_location, injection_parameter, match_criteria }) => {
      const tokenReplacement = {
        extraction_parameter_location: extraction_location,
        extraction_parameter: extraction_pattern,
        extraction_parameter_match_criteria: match_criteria,
        injection_parameter_location: injection_location,
        injection_parameter: injection_parameter,
        injection_parameter_match_criteria: "LITERAL",
      };

      // Get current options to append to existing token replacement list
      const currentOptions = await client.get<{ global_token_replacement_list?: unknown[] }>(
        `/scan-configs/${scan_config_id}/options`
      );

      const existingList = currentOptions.data?.global_token_replacement_list || [];

      const result = await client.patch<unknown>(`/scan-configs/${scan_config_id}/options`, {
        global_token_replacement_list: [...existingList, tokenReplacement],
      });

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(result.data, "Token replacement rule added successfully");
    }
  );

  // Configure Session Handling
  server.tool(
    "configure_session_handling",
    "Configure session management including cookie handling and automatic re-login on session loss",
    {
      scan_config_id: z.string().uuid().describe("The unique identifier of the scan configuration"),
      session_cookie_regex: z.string().optional().describe("Regex pattern to identify session cookies (e.g., 'JSESSIONID|PHPSESSID')"),
      session_loss_regex: z.string().optional().describe("Regex pattern in response body indicating session expired (e.g., 'session expired|login required')"),
      session_loss_header_regex: z.string().optional().describe("Regex pattern in response headers indicating session loss"),
      relogin_on_session_loss: z.boolean().optional().default(true).describe("Automatically re-authenticate when session is lost"),
      lock_cookies: z.boolean().optional().describe("Prevent modification of session cookies during attacks"),
    },
    async ({ scan_config_id, session_cookie_regex, session_loss_regex, session_loss_header_regex, relogin_on_session_loss, lock_cookies }) => {
      const sessionConfig: Record<string, unknown> = {};

      if (session_cookie_regex !== undefined) sessionConfig.session_cookie_regex = session_cookie_regex;
      if (session_loss_regex !== undefined) sessionConfig.session_loss_regex = session_loss_regex;
      if (session_loss_header_regex !== undefined) sessionConfig.session_loss_header_regex = session_loss_header_regex;
      if (relogin_on_session_loss !== undefined) sessionConfig.relogin_after_session_loss = relogin_on_session_loss;
      if (lock_cookies !== undefined) sessionConfig.lock_cookies = lock_cookies;

      const result = await client.patch<unknown>(`/scan-configs/${scan_config_id}/options`, sessionConfig);

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(result.data, "Session handling configured successfully");
    }
  );

  // Configure CSRF Handling
  server.tool(
    "configure_csrf_handling",
    "Configure automatic CSRF token detection and injection",
    {
      scan_config_id: z.string().uuid().describe("The unique identifier of the scan configuration"),
      auto_detect: z.boolean().describe("Enable automatic CSRF token detection"),
      token_name_regex: z.string().optional().describe("Regex pattern for CSRF token field names (e.g., 'csrf|_token|authenticity_token')"),
      token_value_regex: z.string().optional().describe("Regex pattern for CSRF token values (e.g., '[a-f0-9]{32,}')"),
    },
    async ({ scan_config_id, auto_detect, token_name_regex, token_value_regex }) => {
      const csrfConfig: Record<string, unknown> = {
        auto_detect_csrf: auto_detect,
      };

      if (token_name_regex) csrfConfig.token_name_regex = token_name_regex;
      if (token_value_regex) csrfConfig.token_value_regex = token_value_regex;

      const result = await client.patch<unknown>(`/scan-configs/${scan_config_id}/options`, {
        one_time_token_config: csrfConfig,
      });

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(result.data, "CSRF handling configured successfully");
    }
  );

  // Configure Macro Authentication
  server.tool(
    "configure_macro_auth",
    "Configure macro-based authentication using a previously uploaded macro file",
    {
      scan_config_id: z.string().uuid().describe("The unique identifier of the scan configuration"),
      macro_file_id: z.string().uuid().describe("The unique identifier of the macro file (upload first using create_file + upload_file_content)"),
      replay_speed: z.number().min(0.1).max(10).optional().default(1).describe("Playback speed multiplier (1 = normal speed)"),
      extra_delay_ms: z.number().int().min(0).optional().describe("Additional delay after macro completion (milliseconds)"),
    },
    async ({ scan_config_id, macro_file_id, replay_speed, extra_delay_ms }) => {
      const macroConfig: Record<string, unknown> = {
        type: "MACRO",
        macro_file: { id: macro_file_id },
      };

      if (replay_speed !== undefined) macroConfig.replay_speed = replay_speed;
      if (extra_delay_ms !== undefined) macroConfig.extra_delay_after_macro = extra_delay_ms;

      const result = await client.patch<unknown>(`/scan-configs/${scan_config_id}/options`, {
        auth_config: macroConfig,
      });

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(result.data, "Macro authentication configured successfully");
    }
  );

  // Configure Traffic Authentication
  server.tool(
    "configure_traffic_auth",
    "Configure traffic-based authentication using a previously uploaded traffic file (.har, .trec, .saz)",
    {
      scan_config_id: z.string().uuid().describe("The unique identifier of the scan configuration"),
      traffic_file_id: z.string().uuid().describe("The unique identifier of the traffic file"),
      traffic_file_password: z.string().optional().describe("Password for encrypted traffic files"),
    },
    async ({ scan_config_id, traffic_file_id, traffic_file_password }) => {
      const trafficConfig: Record<string, unknown> = {
        type: "TRAFFIC",
        traffic_file: { id: traffic_file_id },
      };

      if (traffic_file_password) trafficConfig.traffic_file_password = traffic_file_password;

      const result = await client.patch<unknown>(`/scan-configs/${scan_config_id}/options`, {
        auth_config: trafficConfig,
      });

      if (result.error) {
        return formatErrorResponse(result.error);
      }

      return formatResponse(result.data, "Traffic authentication configured successfully");
    }
  );
}
