/**
 * Typed API client boundary.
 * Replace this stub with OpenAPI-generated client calls when the backend contract is available.
 * Do not reimplement financial policy rules here — the backend remains authoritative.
 */

export type ApiError = {
  message: string;
  code?: string;
};

export class ApiClient {
  constructor(private readonly baseUrl: string = process.env.NEXT_PUBLIC_API_BASE_URL ?? "") {}

  // Placeholder for future fetch helpers (agents, policies, approvals).
  getBaseUrl(): string {
    return this.baseUrl;
  }
}

export const api = new ApiClient();
