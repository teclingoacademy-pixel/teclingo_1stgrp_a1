const TOKEN_KEY = 'teclingo_session_token';

export function setSessionToken(token?: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export function getSessionToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function installApiSession(): void {
  const originalFetch = window.fetch.bind(window);
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = typeof input === 'string'
      ? input
      : input instanceof URL
        ? input.toString()
        : input.url;
    const headers = new Headers(init?.headers || (input instanceof Request ? input.headers : undefined));
    const token = getSessionToken();
    if (token && url.includes('/api/') && !headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    const response = await originalFetch(input, { ...init, headers });
    if (response.status === 403) {
      response.clone().json().then((body) => {
        if (body?.code === 'PASS_EXPIRED') {
          window.dispatchEvent(new CustomEvent('teclingo:pass-expired'));
        }
      }).catch(() => undefined);
    }
    return response;
  };
}
