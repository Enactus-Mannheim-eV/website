/**
 * Security headers applied to every response via next.config.ts's
 * `headers()`. Not `proxy.ts`: that middleware's matcher deliberately
 * excludes `/api` (its own comment explains why — locale rewriting has no
 * business running there), so anything meant to cover API routes too has to
 * live in next.config.ts instead.
 *
 * The CSP's one deliberate looseness is `script-src 'self' 'unsafe-inline'`.
 * A strict, nonce-based CSP is the harder alternative, but Next's inline
 * bootstrap scripts would need a per-request nonce threaded through
 * `proxy.ts`, which forces every page onto dynamic rendering — directly
 * against the LCP budget in docs/engineering.md, on a site with no
 * `dangerouslySetInnerHTML`, no `innerHTML`, and no third-party script
 * beyond Vercel Analytics (REVIEW.md's own audit) to begin with. `'self'`
 * still blocks the actual risk a CSP defends against here: a future,
 * accidentally-added third-party script tag. `style-src 'unsafe-inline'` is
 * not a similar trade-off, it's a requirement — Radix UI and `motion` both
 * position and animate elements via inline `style` attributes, which no
 * nonce can ever cover (nonces apply to `<style>` elements, never to a
 * `style="..."` attribute).
 *
 * `frame-ancestors 'none'` is doing the practically important work: it
 * closes the one concrete gap the review found (REVIEW.md's finding 5) —
 * /admin/bewerbungen was embeddable in a foreign frame.
 *
 * `connect-src` needed one addition for the CV upload: `upload()` from
 * `@vercel/blob/client` (ApplicationForm.tsx) runs entirely in the
 * browser and PUTs the file straight to `https://vercel.com/api/blob`
 * (the package's own default control-plane endpoint, `getApiUrl` in its
 * source — not this project's server, and not a `*.blob.vercel-storage.com`
 * subdomain despite what the store's own download URLs look like). Without
 * this, every real CV upload fails the same way it failed here first: not
 * as an application error, but as a CSP-blocked fetch the browser's own
 * console reports as "violates connect-src" — caught by the e2e suite,
 * not by any Vitest mock, since the request never reaches this server at
 * all.
 */

const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https://i.ytimg.com",
  "media-src 'self'",
  "font-src 'self'",
  "connect-src 'self' https://vercel.com",
  "frame-src https://www.youtube-nocookie.com",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  // Deliberately no `upgrade-insecure-requests`. It buys nothing here —
  // production is HTTPS-only on Vercel, every asset is same-origin and
  // already https, and Strict-Transport-Security below already forces the
  // scheme at the browser level for the real domain. What it *does* do is
  // break every non-HTTPS environment: WebKit applies it to
  // http://localhost too (Chromium exempts localhost as a trustworthy
  // origin), so the stylesheet and client bundle get upgraded to an https
  // URL nothing is listening on. The page then renders unstyled and never
  // hydrates — which took out 21 Mobile Safari e2e tests across six specs
  // when this directive was first added, in ways that looked like layout
  // and interaction bugs rather than a CSP problem.
].join("; ");

export const SECURITY_HEADERS: { key: string; value: string }[] = [
  { key: "Content-Security-Policy", value: CONTENT_SECURITY_POLICY },
  // Belt-and-braces alongside frame-ancestors above: an older browser that
  // doesn't understand CSP2 frame-ancestors still gets clickjacking
  // protection from this.
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Every browser feature this site has no use for, denied outright rather
  // than left to the browser's own default allowlist.
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  // Puts the site in its own browsing context group, so a window another
  // origin opened (or that this one opens) cannot hold a reference to it.
  // Nothing here uses window.open or a popup handshake: the CV upload is a
  // plain fetch, and the YouTube embed is an iframe, which this does not touch.
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];
