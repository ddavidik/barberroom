import { createIsomorphicFn, getGlobalStartContext } from "@tanstack/react-start";

export const getCspNonce: () => string | undefined = createIsomorphicFn()
  .server(() => {
    const context: unknown = getGlobalStartContext();
    return context &&
      typeof context === "object" &&
      "nonce" in context &&
      typeof context.nonce === "string"
      ? context.nonce
      : undefined;
  })
  .client(() => document.querySelector<HTMLMetaElement>('meta[property="csp-nonce"]')?.content);
