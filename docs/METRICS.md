# Metrics: before and after

Every number here was measured, not estimated. Each step adds a new column, so the table
shows which change moved which number.

- **Before:** commit `cd5a02a` on `master` (Create React App, no backend, no tests)
- **Step 1:** split into `Backend` and `Frontend`, Create React App replaced by Vite, unused
  Stripe code removed, tests added (28 December 2026)

## Results

| Metric | Before | Step 1 |
|---|---|---|
| Production build time | 31.0 s | 6.3 s |
| JavaScript bundle (gzip) | 306.9 KB | 291.0 KB |
| CSS bundle (gzip) | 6.3 KB | 6.1 KB |
| Known vulnerabilities, frontend (`npm audit --omit=dev`) | 107 (9 critical, 58 high) | 13 (0 critical, 6 high) |
| Known vulnerabilities, backend (`npm audit --omit=dev`) | no backend | 0 |
| Secret keys in the current source | 1 (Stripe) | 0 |
| Automated tests | 0 | 35 |
| Test coverage, frontend (statements) | 0% | 39.6% |
| Test coverage, backend (statements) | no backend | 98.2% |
| Lighthouse performance, home / products | 62 / 69 | 61 / 64 |
| Lighthouse accessibility, home / products | 81 / 73 | 81 / 73 |
| Lighthouse best practices, home / products | 92 / 96 | 92 / 96 |
| Lighthouse SEO, home / products | 100 / 100 | 100 / 100 |
| Largest Contentful Paint, home | 6.0 s | 6.1 s |
| Products a customer can reach | 100 of 194 | 100 of 194 |
| Home page categories that open empty | 12 of 20 | 12 of 20 |

### Reading these numbers

- Step 1 did not make the pages faster for visitors. The small Lighthouse differences are
  normal variation between runs. Speed, the product API and the design come in later steps.
- The npm audit drop comes mostly from replacing Create React App's build tools, which the
  original app listed as normal dependencies. They ran on the developer's machine, not in
  the visitor's browser.
- 4 of the 35 tests describe known bugs. They are marked `test.fails` until the bug is fixed:
  only 100 products load, an unknown product crashes the page, the cart shows prices such as
  "12.99.00", and the filter sidebar has a stray "x".
- The backend coverage is for a small skeleton. It will change as real APIs are added.
- The old Stripe test key is still in the git history, so it must be rolled in Stripe.

## How they were measured

All on the same Windows 11 laptop, with Node.js 24.

| Metric | Method |
|---|---|
| Build time | `npm run build`, average of 2 runs before; 3 runs in step 1 (5.9, 6.5, 6.3 s), median |
| Bundle size | gzip of the built `.js` and `.css` files |
| Lighthouse | version 13.9.1, mobile, production build on localhost, median of 3 runs, pages `/` and `/allProducts` |
| Vulnerabilities | `npm audit --omit=dev` |
| Coverage | `npm run test:coverage` in each folder |
| Products and categories | compared the app's API call and home page links with the DummyJSON catalogue |
