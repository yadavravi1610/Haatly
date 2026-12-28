# Metrics: before and after

Every number here was measured, not estimated. Each step adds a new column, so the table
shows which change moved which number.

- **Before:** commit `cd5a02a` on `master` (Create React App, no backend, no tests)
- **Step 1:** split into `Backend` and `Frontend`, Create React App replaced by Vite, unused
  Stripe code removed, tests added (28 December 2026)
- **Step 2:** new Haatly design on every page, MUI, Emotion, Framer Motion and the spinner
  library removed, one shared cart, the known bugs fixed (28 December 2026)

## Results

| Metric | Before | Step 1 | Step 2 |
|---|---|---|---|
| Production build time | 31.0 s | 6.3 s | 2.9 s |
| JavaScript bundle (gzip) | 306.9 KB | 291.0 KB | 218.4 KB |
| CSS bundle (gzip) | 6.3 KB | 6.1 KB | 10.7 KB |
| Known vulnerabilities, frontend (`npm audit --omit=dev`) | 107 (9 critical, 58 high) | 13 (0 critical, 6 high) | 13 (0 critical, 6 high) |
| Known vulnerabilities, backend (`npm audit --omit=dev`) | no backend | 0 | 0 |
| Secret keys in the current source | 1 (Stripe) | 0 | 0 |
| Automated tests | 0 | 35 | 66 |
| Test coverage, frontend (statements) | 0% | 39.6% | 88.2% |
| Test coverage, backend (statements) | no backend | 98.2% | 98.2% |
| Lighthouse performance, home / products | 62 / 69 | 61 / 64 | 73 / 65 |
| Lighthouse accessibility, home / products | 81 / 73 | 81 / 73 | 100 / 100 |
| Lighthouse best practices, home / products | 92 / 96 | 92 / 96 | 100 / 100 |
| Lighthouse SEO, home / products | 100 / 100 | 100 / 100 | 100 / 100 |
| Largest Contentful Paint, home | 6.0 s | 6.1 s | 6.0 s |
| Products a customer can reach | 100 of 194 | 100 of 194 | 194 of 194 |
| Home page categories that open empty | 12 of 20 | 12 of 20 | 0 of 12 |
| Image files in the frontend source | 46 | 46 | 0 |
| ESLint problems | not set up | 13 | 0 |

### Reading these numbers

- Step 1 did not make the pages faster for visitors. The small Lighthouse differences are
  normal variation between runs. Speed, the product API and the design come in later steps.
- The npm audit drop comes mostly from replacing Create React App's build tools, which the
  original app listed as normal dependencies. They ran on the developer's machine, not in
  the visitor's browser.
- The smaller JavaScript bundle in step 2 comes from replacing four UI libraries with
  Tailwind and one icon library. The CSS grew because the design is now in our own styles.
- Step 2 raised the home performance score, but its Largest Contentful Paint did not improve:
  the page still waits for the product list from DummyJSON. Our own product API is the next step.
- The 4 bugs that step 1 recorded as failing tests are fixed, and their tests now guard them.
- The home page had 20 category links and now has 12. All 24 categories are in the menu.
- The backend coverage is for a small skeleton. It will change as real APIs are added.
- The old Stripe test key is still in the git history, so it must be rolled in Stripe.

## How they were measured

All on the same Windows 11 laptop, with Node.js 24.

| Metric | Method |
|---|---|
| Build time | `npm run build`, average of 2 runs before; median of 3 runs since (step 1: 5.9, 6.5, 6.3 s; step 2: 2.9, 2.8, 2.9 s) |
| Bundle size | gzip of the built `.js` and `.css` files |
| Lighthouse | version 13.9.1, mobile, production build on localhost, median of 3 runs, pages `/` and `/allProducts` |
| Vulnerabilities | `npm audit --omit=dev` |
| Coverage | `npm run test:coverage` in each folder |
| Products and categories | compared the app's API call and home page links with the DummyJSON catalogue |
