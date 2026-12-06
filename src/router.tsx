import { createRouter } from "@tanstack/react-router";
import { getCspNonce } from "~/domain/csp";
import { routeTree } from "./routeTree.gen";

export const getRouter = () =>
  createRouter({
    routeTree,
    ssr: { nonce: getCspNonce() },
    scrollRestoration: true,
    defaultPreload: "intent",
  });

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
    server: { requestContext: { nonce?: string } };
  }
}
