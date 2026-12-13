# Dependency remediation

3 October 2026. Bun 1.3.4; Node 24+. One Bun lockfile. No repository pnpm references remained outside historical review/plan. esbuild lifecycle allowed explicitly; sharp uses registry platform packages and its install script remains blocked; simple-git-hooks is invoked explicitly by the root postinstall.

Compatible direct-parent updates plus fresh transitive resolution removed tar <=7.5.20 (critical through Netlify edge bundler), svgo 4.0.1 and fast-uri 3.1.2 (Netlify/IPX/AJV), and stale transitive parser packages. Original audit saved outside public assets. Frozen install and production build checked.

`sharp` override 0.35.5: only IPX via Netlify Vite image emulation and the build-only artwork generator consume it. Remove the override when IPX allows the patched release. This is a deliberate minor change in a 0.x dependency; validate native import, image generation and Netlify preview rather than assuming compatibility.

Remaining advisories: braces 3.0.3 through micromatch/nano-staged/build file globbing; node-forge 1.4.0 through listhen (IPX local server certificate support). Registry latest is still the vulnerable release for both. No remote glob-pattern input, upload/image endpoint or locally issued TLS server is used by this application. Keep development server bound to loopback and never run build tooling on untrusted input. Neither package is in the application browser bundle. Monitor parent fixes and rerun `bun audit`; severity does not establish a public application exploit. Production function bundle inclusion is checked in final evidence.

Final audit still contains only GHSA-vfj7-8cjw-p6xm (braces) and GHSA-86w9-cpqp-85rv (node-forge). Runtime server output has no package/forge implementation matches; the generated handler imports only the application server bundle. The exact advisory URLs are temporarily allowed by `security-audit-exceptions.json`, owned by the repository maintainer and expiring 3 November 2026. CI fails for any unreviewed advisory or expired exception. This is documented residual exposure, not a claim that `bun audit` passes with zero vulnerabilities.
