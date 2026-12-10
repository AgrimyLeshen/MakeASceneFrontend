/** Shared upstream transport and URL/query rules; domain fetches use apiJson/apiFetch. */
export type ApiParamValue =
  | string
  | number
  | boolean
  | readonly (string | number | boolean)[]
  | null
  | undefined;
export type ApiParams = Record<string, ApiParamValue>;
export type ApiFetchInit = RequestInit & {
  next?: { revalidate?: number | false; tags?: string[] };
};

export const API_BASE_URL = (
  process.env.API_URL ?? "https://api.makeascene.social/v1"
).replace(/\/+$/, "");

/** Build one consistent backend URL; array values become repeated query keys. */
export function buildApiUrl(
  path: string,
  params: ApiParams = {},
  baseUrl = API_BASE_URL,
): string {
  const url = new URL(path.replace(/^\/+/, ""), `${baseUrl.replace(/\/+$/, "")}/`);

  for (const [key, value] of Object.entries(params)) {
    if (value == null) continue;
    url.searchParams.delete(key);
    if (Array.isArray(value)) {
      for (const item of value) url.searchParams.append(key, String(item));
    } else {
      url.searchParams.set(key, String(value));
    }
  }

  return url.toString();
}

/** Raw backend request for callers that need to inspect status codes. */
export function apiFetch(
  path: string,
  init: ApiFetchInit = {},
  params: ApiParams = {},
): Promise<Response> {
  return fetch(buildApiUrl(path, params), init);
}

export class ApiError extends Error {
  readonly method: string;
  readonly path: string;
  readonly status: number;
  readonly responseBody: string;

  constructor(method: string, path: string, status: number, responseBody = "") {
    super(`${method} ${path} failed with status ${status}`);
    this.method = method;
    this.path = path;
    this.status = status;
    this.responseBody = responseBody;
    this.name = "ApiError";
  }
}

/** JSON request with a consistent non-2xx error, for API reads. */
export async function apiJson<T>(
  path: string,
  params: ApiParams = {},
  init: ApiFetchInit = {},
): Promise<T> {
  const method = init.method ?? "GET";
  const response = await apiFetch(path, init, params);
  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new ApiError(method, path, response.status, body);
  }
  return response.json() as Promise<T>;
}
