import { afterEach, beforeEach, vi } from "vitest";

type RequestRecord = {
  url: string;
  method: string;
  credentials?: RequestCredentials;
  headers: Headers;
  body: BodyInit | null | undefined;
};

export function createFetchMock() {
  const requests: RequestRecord[] = [];

  function jsonResponse(
    data: unknown,
    status = 200,
    message = "Success",
    headers: Record<string, string> = {},
  ) {
    return new Response(
      status === 204
        ? null
        : JSON.stringify({ status, message, data }),
      {
        status,
        headers: { "Content-Type": "application/json", ...headers },
      },
    );
  }

  function stubFetch(
    respond: (request: RequestRecord) => Response | Promise<Response>,
  ) {
    vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
      const request: RequestRecord = {
        url:
          typeof input === "string"
            ? input
            : input instanceof URL
              ? input.href
              : input.url,
        method: init?.method ?? "GET",
        credentials: init?.credentials,
        headers: new Headers(init?.headers),
        body: init?.body,
      };
      requests.push(request);
      return respond(request);
    });
  }

  function parsedBody(request: RequestRecord) {
    return typeof request.body === "string"
      ? JSON.parse(request.body)
      : request.body;
  }

  beforeEach(() => {
    requests.length = 0;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  return { requests, jsonResponse, stubFetch, parsedBody };
}
