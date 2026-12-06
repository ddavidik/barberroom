# Delivery and security policy

The local preview does not reproduce the production CDN's compression and caching behavior. Verify those headers on the deployed site.

Static pages receive build-generated `_headers`; SSR responses receive the same protections in `src/server.ts`. Netlify custom static headers do not apply to function responses ([Netlify documentation](https://docs.netlify.com/manage/routing/headers/)). Both paths set MIME sniffing, framing, referrer and permissions restrictions.

CSP begins in report-only mode. SSR uses a fresh cryptographic nonce, passed into the request-scoped TanStack router before its hydration scripts are created. Static pages use SHA-256 hashes of their actual inline scripts. Scripts, workers, fonts, network and media are restricted to this origin; image data URLs support artwork. Inline styles remain allowed for React state-driven progress, canvas dimensions and SVG masks. No unsafe script wildcard or unsafe-eval is allowed. Report-only framing is backed by enforced X-Frame-Options. No reporting endpoint is configured: preview checks inspect browser violations; a release owner must connect reporting and observe production before enforcement.

Hashed JS/CSS, optimized images and byte-identical hashed font copies receive a one-year immutable policy. Static HTML revalidates. Unversioned originals use Netlify's default revalidation policy ([cache documentation](https://docs.netlify.com/build/caching/caching-overview/)). Booking and other dynamically rendered responses are private/no-store at browser and Netlify CDN levels, keeping query variants and nonces request-specific. Asset changes produce new filenames; do not overwrite bytes under an existing content hash.

The generated function and static policy are checked locally. No deployment was requested. Post-deploy validation remains with the release owner: inspect all three booking variants and new static headers, gzip/Brotli on HTML/CSS/JS, immutable asset headers, and report-only violations across navigation, artwork, workers and enabled sound. Only then promote the reviewed CSP to enforcement. Existing deployment measurements describe the old site, not these changes.

Static hashes use browser-normalized script text: CRLF/CR becomes LF and NUL becomes U+FFFD. TanStack hydration serialization includes NUL route delimiters; hashing the raw bytes caused a real report-only violation. Normalizing the hash input fixed it without changing serialized application data. Browser navigation, enabled Freezer worker/audio and dynamic booking now produce zero observed CSP violations. Keep this check when updating TanStack or serializers.

The local preview is a test adapter for the generated Netlify function and `_headers`, not a substitute for the production CDN. It supports the generated exact/prefix rules and gzip static text/font files; Netlify's broader routing/cache semantics and function compression must still be verified after deployment.
