import type {
  AuthConfig,
  ImportedRequest,
  ProcessedRequest,
  RequestSpec,
} from "../types/index.js";

type ParsedUrl = {
  protocol: string;
  hostname: string;
  port?: string;
  pathname: string;
  search?: string;
};

const parseUrl = (urlString: string): ParsedUrl | undefined => {
  const urlRegex =
    /^(https?):\/\/([^:/\s]+(?::\d+)?)(?:\/([^\s?]*))?(\?[^\s]*)?/;
  const match = urlString.match(urlRegex);
  if (match === null || match[1] === undefined || match[2] === undefined) {
    return undefined;
  }

  const hostPart = match[2];
  const portMatch = hostPart.includes(":")
    ? hostPart.split(":")
    : [hostPart, undefined];
  const hostname = portMatch[0] ?? hostPart;
  const port = portMatch[1];

  const pathPart = match[3];
  const pathname =
    pathPart !== undefined && pathPart !== "" ? "/" + pathPart : "/";

  return {
    protocol: match[1] + ":",
    hostname,
    port,
    pathname,
    search: match[4],
  };
};

const toBase64 = (input: string): string => {
  const bytes = new TextEncoder().encode(input);
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary);
};

const applyAuthentication = (
  request: ImportedRequest,
  authConfig: AuthConfig,
): ImportedRequest => {
  const headers: Record<string, string> = { ...(request.headers ?? {}) };

  switch (authConfig.type) {
    case "apikey":
      if (authConfig.key !== undefined && authConfig.value !== undefined) {
        delete headers["Authorization"];
        delete headers["authorization"];
        headers[authConfig.key] = authConfig.value;
      }
      break;

    case "bearer":
      if (authConfig.token !== undefined) {
        delete headers["X-API-Key"];
        delete headers["x-api-key"];
        delete headers["X-Auth-Token"];
        delete headers["x-auth-token"];
        headers["Authorization"] = `Bearer ${authConfig.token}`;
      }
      break;

    case "basic":
      if (
        authConfig.username !== undefined &&
        authConfig.password !== undefined
      ) {
        delete headers["X-API-Key"];
        delete headers["x-api-key"];
        delete headers["X-Auth-Token"];
        delete headers["x-auth-token"];
        const credentials = toBase64(
          `${authConfig.username}:${authConfig.password}`,
        );
        headers["Authorization"] = `Basic ${credentials}`;
      }
      break;

    case "custom":
      if (authConfig.header !== undefined && authConfig.value !== undefined) {
        if (authConfig.header.toLowerCase() === "authorization") {
          delete headers["X-API-Key"];
          delete headers["x-api-key"];
        }
        headers[authConfig.header] = authConfig.value;
      }
      break;

    default:
      break;
  }

  return { ...request, headers };
};

const formPair = (item: unknown): string => {
  if (typeof item !== "object" || item === null) {
    return "=";
  }
  const key = "key" in item && typeof item.key === "string" ? item.key : "";
  const value =
    "value" in item && typeof item.value === "string" ? item.value : "";
  return `${encodeURIComponent(key)}=${encodeURIComponent(value)}`;
};

const exampleToBody = (
  example: unknown,
  contentType: string | undefined,
): string => {
  if (contentType === "application/json") {
    return JSON.stringify(example, null, 2);
  }
  if (contentType === "application/x-www-form-urlencoded") {
    if (typeof example === "object" && example !== null) {
      return Object.entries(example)
        .map(
          ([key, value]) =>
            `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`,
        )
        .join("&");
    }
    return "";
  }
  return typeof example === "string" ? example : JSON.stringify(example);
};

const buildBody = (body: unknown, headers: Record<string, string>): string => {
  if (typeof body !== "object" || body === null) {
    return "";
  }
  if ("raw" in body && typeof body.raw === "string" && body.raw !== "") {
    return body.raw;
  }
  if ("formdata" in body && Array.isArray(body.formdata)) {
    headers["Content-Type"] = "application/x-www-form-urlencoded";
    return body.formdata.map(formPair).join("&");
  }
  if (
    "example" in body &&
    body.example !== undefined &&
    body.example !== null
  ) {
    const contentType =
      "contentType" in body && typeof body.contentType === "string"
        ? body.contentType
        : undefined;
    if (contentType !== undefined) {
      headers["Content-Type"] = contentType;
    }
    return exampleToBody(body.example, contentType);
  }
  return "";
};

const buildRequestSpec = (
  request: ImportedRequest,
  hostname: string | undefined,
): RequestSpec | undefined => {
  let targetUrl = request.url;
  const host = hostname?.trim();
  const hasTemplate = targetUrl.includes("{{") && targetUrl.includes("}}");

  if (host !== undefined && host !== "") {
    if (hasTemplate) {
      targetUrl = targetUrl.replace(/\{\{[^}]+\}\}/g, host);
    } else if (targetUrl.startsWith("/")) {
      targetUrl = `https://${host}${targetUrl}`;
    } else {
      const parsed = parseUrl(
        targetUrl.startsWith("http") ? targetUrl : "https://" + targetUrl,
      );
      targetUrl =
        parsed !== undefined
          ? `${parsed.protocol}//${host}${parsed.pathname}${parsed.search ?? ""}`
          : `https://${host}${targetUrl.startsWith("/") ? targetUrl : "/" + targetUrl}`;
    }
  } else if (hasTemplate) {
    targetUrl = targetUrl.startsWith("/")
      ? `https://example.com${targetUrl}`
      : targetUrl.replace(/\{\{[^}]+\}\}/g, "example.com");
  } else if (targetUrl.startsWith("/")) {
    targetUrl = `https://example.com${targetUrl}`;
  }

  if (!targetUrl.startsWith("http")) {
    targetUrl = "https://" + targetUrl;
  }

  const parsed = parseUrl(targetUrl);
  if (parsed === undefined) {
    return undefined;
  }

  const headers: Record<string, string> = { ...(request.headers ?? {}) };
  const body = buildBody(request.body, headers);

  return {
    method: request.method,
    host: parsed.hostname,
    port:
      parsed.port !== undefined && parsed.port !== ""
        ? parseInt(parsed.port, 10)
        : parsed.protocol === "https:"
          ? 443
          : 80,
    path: parsed.pathname !== "" ? parsed.pathname : "/",
    query: parsed.search ?? "",
    headers,
    body,
    tls: parsed.protocol === "https:",
  };
};

const generateSessionName = (request: ImportedRequest): string => {
  let fullPath = request.url;

  if (fullPath.includes("://")) {
    const afterProtocol = fullPath.split("://")[1];
    if (afterProtocol !== undefined && afterProtocol !== "") {
      const firstSlash = afterProtocol.indexOf("/");
      fullPath = firstSlash !== -1 ? afterProtocol.substring(firstSlash) : "/";
    }
  } else if (fullPath.includes("}}")) {
    const templateEnd = fullPath.lastIndexOf("}}");
    if (templateEnd !== -1) {
      const afterTemplate = fullPath.substring(templateEnd + 2);
      fullPath = afterTemplate.startsWith("/")
        ? afterTemplate
        : "/" + afterTemplate;
    }
  } else if (!fullPath.startsWith("/")) {
    fullPath = "/" + fullPath;
  }

  const queryPart = fullPath.split("?")[0];
  if (queryPart !== undefined && queryPart !== "") {
    fullPath = queryPart;
  }

  const hashPart = fullPath.split("#")[0];
  if (hashPart !== undefined && hashPart !== "") {
    fullPath = hashPart;
  }

  fullPath = fullPath.replace(/\/+/g, "/");

  if (!fullPath.startsWith("/")) {
    fullPath = "/" + fullPath;
  }

  if (fullPath === "/" && request.url !== "/") {
    const stripped = request.url.replace(/^https?:\/\/[^/]+/, "");
    fullPath = stripped !== "" ? stripped : "/";
  }

  return `${request.method.toUpperCase()} ${fullPath}`;
};

export const buildProcessedRequests = (
  requests: ImportedRequest[],
  authConfig: AuthConfig,
): ProcessedRequest[] => {
  const processed: ProcessedRequest[] = [];

  for (const request of requests) {
    const authed = applyAuthentication(request, authConfig);
    const spec = buildRequestSpec(authed, authConfig.hostname);
    if (spec !== undefined) {
      processed.push({
        request: authed,
        spec,
        sessionName: generateSessionName(authed),
      });
    }
  }

  return processed;
};
