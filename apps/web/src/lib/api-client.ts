export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, "The server can't be reached. Check your connection and try again.");
  }

  const text = await response.text();
  if (!response.ok) throw new ApiError(response.status, readErrorMessage(response.status, text));
  return (text ? JSON.parse(text) : undefined) as T;
}

function readErrorMessage(status: number, text: string) {
  if (status === 429) return 'Too many attempts. Wait a minute, then try again.';
  if (status === 413) return 'That is too large to send.';
  if (status >= 500) return "The server can't be reached. Try again shortly.";
  try {
    const { message } = JSON.parse(text);
    return Array.isArray(message) ? message.join('. ') : message;
  } catch {
    return 'Something went wrong. Try again.';
  }
}

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body),
  patch: <T>(path: string, body?: unknown) => request<T>('PATCH', path, body),
  put: <T>(path: string, body?: unknown) => request<T>('PUT', path, body),
  delete: <T>(path: string) => request<T>('DELETE', path),
};
