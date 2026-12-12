import { z } from "zod";

// Zod probes for `new Function` support the first time a schema is built,
// and the CSP (lib/securityHeaders.ts) forbids eval. The probe's throw is
// caught, but the browser still reports it as a CSP violation, which costs
// every page a Best Practices point in Lighthouse. Zod skips the probe when
// jitless is set; the only price is the generated fast path for parsing,
// which client-side form validation never needed. Stored on globalThis by
// Zod itself, so it covers every chunk that bundles the library.
z.config({ jitless: true });
