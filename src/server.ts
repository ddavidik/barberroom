import {
  createStartHandler,
  defaultStreamHandler,
  type RequestHandler,
} from "@tanstack/react-start/server";
import type { Register } from "@tanstack/react-router";
import { contentSecurityPolicy, securityHeaders } from "./server/security";

const handleRequest = createStartHandler(defaultStreamHandler);
export const fetch: RequestHandler<Register> = async (request, options) => {
  const nonce = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(18))));
  const response = await handleRequest(request, {
    ...options,
    context: { ...options?.context, nonce },
  });
  for (const [name, value] of Object.entries(securityHeaders)) response.headers.set(name, value);
  response.headers.set(
    "Content-Security-Policy-Report-Only",
    contentSecurityPolicy([`'nonce-${nonce}'`]),
  );
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("Netlify-CDN-Cache-Control", "no-store");
  if (response.status === 404) response.headers.set("X-Robots-Tag", "noindex");
  return response;
};
export default { fetch };
