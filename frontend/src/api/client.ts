export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Slots, bookings, awards and notifications are returned in pages of this size (the admin lists use 50). */
export const LIST_PAGE_SIZE = 200;

interface ErrorBody {
  message?: string | string[];
}

async function toApiError(response: Response): Promise<ApiError> {
  const body = (await response.json().catch(() => null)) as ErrorBody | null;
  const message = Array.isArray(body?.message)
    ? body.message.join('. ')
    : (body?.message ?? `Request failed (${response.status})`);
  return new ApiError(response.status, message);
}

type UnauthorizedHandler = () => void;
let onUnauthorized: UnauthorizedHandler | undefined;

/** Called when a protected endpoint answers 401: the session this tab relied on has ended. */
export function setUnauthorizedHandler(handler: UnauthorizedHandler) {
  onUnauthorized = handler;
}

// The sign-in, registration, reset and sign-out endpoints answer 401 for ordinary reasons (a wrong
// password, a wrong recovery key, no session to end). That is their answer, not an ended session.
// `/users/me` is how the app asks who is signed in; its 401 means "nobody" and is read by its own query.
const isSessionProbe = (path: string) => path.startsWith('/auth/') || path === '/users/me';

async function request<T>(
  method: string,
  path: string,
  init: { json?: unknown; file?: File } = {},
): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  let body: BodyInit | undefined;
  if (init.json !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(init.json);
  } else if (init.file) {
    headers['Content-Type'] = init.file.type;
    body = init.file;
  }

  let response: Response;
  try {
    response = await fetch(`/api${path}`, { method, headers, body });
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check your connection and try again');
  }
  if (response.status === 401 && !isSessionProbe(path)) onUnauthorized?.();
  if (!response.ok) throw await toApiError(response);
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export const apiGet = <T>(path: string) => request<T>('GET', path);
export const apiPost = <T>(path: string, json?: unknown) => request<T>('POST', path, { json });
export const apiPatch = <T>(path: string, json: unknown) => request<T>('PATCH', path, { json });
export const apiPutFile = (path: string, file: File) => request<void>('PUT', path, { file });
