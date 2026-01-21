import { Config, buildBaseUrl } from "../config.js";

export interface ApiResponse<T> {
  data?: T;
  error?: ApiError;
}

export interface ApiError {
  status: number;
  message: string;
  correlationId?: string;
  details?: unknown;
}

export interface PaginatedResponse<T> {
  data: T[];
  metadata?: {
    index: number;
    size: number;
    total_data: number;
    total_pages: number;
  };
  links?: {
    self?: string;
    next?: string;
    prev?: string;
  };
}

export class InsightAppSecClient {
  private baseUrl: string;
  private apiKey: string;

  constructor(config: Config) {
    this.baseUrl = buildBaseUrl(config.INSIGHTAPPSEC_REGION);
    this.apiKey = config.INSIGHTAPPSEC_API_KEY;
  }

  private async request<T>(
    method: string,
    path: string,
    options?: {
      body?: unknown;
      params?: Record<string, string | number | undefined>;
    }
  ): Promise<ApiResponse<T>> {
    const url = new URL(`${this.baseUrl}${path}`);

    if (options?.params) {
      Object.entries(options.params).forEach(([key, value]) => {
        if (value !== undefined) {
          url.searchParams.append(key, String(value));
        }
      });
    }

    try {
      const response = await fetch(url.toString(), {
        method,
        headers: {
          "X-Api-Key": this.apiKey,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: options?.body ? JSON.stringify(options.body) : undefined,
      });

      const correlationId = response.headers.get("r7-correlation-id") || undefined;

      if (!response.ok) {
        return this.handleErrorResponse(response, correlationId);
      }

      // Handle 204 No Content
      if (response.status === 204) {
        return { data: undefined as T };
      }

      const data = await response.json();
      return { data };
    } catch (error) {
      return {
        error: {
          status: 0,
          message: error instanceof Error ? error.message : "Network error",
        },
      };
    }
  }

  private async handleErrorResponse<T>(
    response: Response,
    correlationId?: string
  ): Promise<ApiResponse<T>> {
    let details: unknown;

    try {
      const text = await response.text();
      details = text ? JSON.parse(text) : undefined;
    } catch {
      // If parsing fails, details remain undefined
    }

    const errorMessages: Record<number, string> = {
      400: "Bad request. Check request parameters.",
      401: "Authentication failed. Check your API key.",
      403: "Access forbidden. Insufficient permissions.",
      404: "Resource not found.",
      409: "Resource conflict. The resource may already exist or be in use.",
      422: "Validation error. Check request parameters.",
      429: "Rate limit exceeded. Please retry after some time.",
      500: "Server error. Please try again later.",
      502: "Bad gateway. Service temporarily unavailable.",
      503: "Service unavailable. Please try again later.",
    };

    return {
      error: {
        status: response.status,
        message: errorMessages[response.status] || `HTTP ${response.status} error`,
        correlationId,
        details,
      },
    };
  }

  async get<T>(path: string, params?: Record<string, string | number | undefined>): Promise<ApiResponse<T>> {
    return this.request<T>("GET", path, { params });
  }

  async post<T>(path: string, body?: unknown): Promise<ApiResponse<T>> {
    return this.request<T>("POST", path, { body });
  }

  async put<T>(path: string, body?: unknown): Promise<ApiResponse<T>> {
    return this.request<T>("PUT", path, { body });
  }

  async patch<T>(path: string, body?: unknown): Promise<ApiResponse<T>> {
    return this.request<T>("PATCH", path, { body });
  }

  async delete<T>(path: string): Promise<ApiResponse<T>> {
    return this.request<T>("DELETE", path);
  }

  /**
   * Upload binary content (for file uploads)
   */
  async postBinary<T>(path: string, content: Uint8Array): Promise<ApiResponse<T>> {
    const url = new URL(`${this.baseUrl}${path}`);

    try {
      const response = await fetch(url.toString(), {
        method: "POST",
        headers: {
          "X-Api-Key": this.apiKey,
          "Content-Type": "application/octet-stream",
        },
        body: content as BodyInit,
      });

      const correlationId = response.headers.get("r7-correlation-id") || undefined;

      if (!response.ok) {
        return this.handleErrorResponse(response, correlationId);
      }

      if (response.status === 201 || response.status === 204) {
        return { data: undefined as T };
      }

      const data = await response.json();
      return { data };
    } catch (error) {
      return {
        error: {
          status: 0,
          message: error instanceof Error ? error.message : "Network error",
        },
      };
    }
  }

  /**
   * Download binary content (for file downloads)
   */
  async getBinary(path: string): Promise<ApiResponse<Uint8Array>> {
    const url = new URL(`${this.baseUrl}${path}`);

    try {
      const response = await fetch(url.toString(), {
        method: "GET",
        headers: {
          "X-Api-Key": this.apiKey,
          Accept: "application/octet-stream",
        },
      });

      const correlationId = response.headers.get("r7-correlation-id") || undefined;

      if (!response.ok) {
        return this.handleErrorResponse(response, correlationId);
      }

      const arrayBuffer = await response.arrayBuffer();
      return { data: new Uint8Array(arrayBuffer) };
    } catch (error) {
      return {
        error: {
          status: 0,
          message: error instanceof Error ? error.message : "Network error",
        },
      };
    }
  }
}
