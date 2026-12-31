# Metrics: before and after

Every number here was measured, not estimated. Each step adds a new column, so the table
shows which change moved which number.

- **Before:** commit `cd5a02a` on `master` (Create React App, no backend, no tests)
- **Step 1:** split into `Backend` and `Frontend`, Create React App replaced by Vite, unused
  Stripe code removed, tests added (28 December 2026)
- **Step 2:** new Haatly design on every page, MUI, Emotion, Framer Motion and the spinner
  library removed, one shared cart, the known bugs fixed (28 December 2026)
- **Step 3:** products moved from DummyJSON to our own MongoDB and Express API (28 December 2026)
- **Step 4:** cart, addresses and orders moved from Firestore to MongoDB, behind a checked
  sign-in (28 December 2026).
  All users are in MongoDB too, with our own passwords and tokens. An email account is made
  only after the code sent to it is entered. Firebase only runs the Google and Facebook
  windows (29 December 2026)
- **Step 5:** product images moved to our own Cloudinary account, and the sample products to a
  file in this project, so nothing is loaded from DummyJSON any more (30 December 2026). It
  changed only the numbers below the table

## Results

| Metric | Before | Step 1 | Step 2 | Step 3 | Step 4 |
|---|---|---|---|---|---|
| Production build time | 31.0 s | 6.3 s | 2.9 s | 3.0 s | 2.4 s |
| JavaScript bundle (gzip) | 306.9 KB | 291.0 KB | 218.4 KB | 218.6 KB | 122.5 KB |
| CSS bundle (gzip) | 6.3 KB | 6.1 KB | 10.7 KB | 10.8 KB | 10.8 KB |
| Known vulnerabilities, frontend (`npm audit --omit=dev`) | 107 (9 critical, 58 high) | 13 (0 critical, 6 high) | 13 (0 critical, 6 high) | 13 (0 critical, 6 high) | 13 (0 critical, 6 high) |
| Known vulnerabilities, backend (`npm audit --omit=dev`) | no backend | 0 | 0 | 0 | 0 |
| Secret keys in the current source | 1 (Stripe) | 0 | 0 | 0 | 0 |
| Automated tests | 0 | 35 | 66 | 83 | 159 |
| Test coverage, frontend (statements) | 0% | 39.6% | 88.2% | 89.0% | 93.5% |
| Test coverage, backend (statements) | no backend | 98.2% | 98.2% | 92.7% | 96.9% |
| Lighthouse performance, home / products | 62 / 69 | 61 / 64 | 73 / 65 | to be measured | to be measured |
| Lighthouse accessibility, home / products | 81 / 73 | 81 / 73 | 100 / 100 | 100 / 100 | to be measured |
| Lighthouse best practices, home / products | 92 / 96 | 92 / 96 | 100 / 100 | 100 / 100 | to be measured |
| Lighthouse SEO, home / products | 100 / 100 | 100 / 100 | 100 / 100 | 100 / 100 | to be measured |
| Largest Contentful Paint, home | 6.0 s | 6.1 s | 6.0 s | to be measured | to be measured |
| Products a customer can reach | 100 of 194 | 100 of 194 | 194 of 194 | 194 of 194 | 194 of 194 |
| Home page categories that open empty | 12 of 20 | 12 of 20 | 0 of 12 | 0 of 12 | 0 of 12 |
| Image files in the frontend source | 46 | 46 | 0 | 0 | 0 |
| ESLint problems | not set up | 13 | 0 | 0 | 0 |
| Product list download (compressed) | not measured | not measured | 31.3 KB | 7.9 KB | 7.9 KB |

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
- The product list became smaller in step 3 because it now has only what the cards need. The
  description, images and reviews are loaded when a product is opened.
- The speed of step 3 is not filled in: the computer was busy with other work during the runs,
  so the numbers could not be compared fairly with step 2.
- The build times of steps 3 and 4 are from one run each.
- The JavaScript became smaller in step 4 because the Firestore library is gone from the browser,
  and the rest of Firebase loads only on the sign-in page (another 30.2 KB there).
- 34 of the backend tests run against a real MongoDB. They check, among other things, that two
  buyers cannot both get the last piece and that a failed order changes nothing.
- Step 5 moved all 668 images, and every new address was checked. There are now 166 automated
  tests (74 frontend, 92 backend).
- For 10 sample products, the images in the cart went from 80 KB to 46 KB together. The images on
  the product cards (80 KB) and the product page (583 KB) stayed the same size.
- Online payment through Razorpay came after step 5 (31 December 2026). There are now 186
  automated tests (79 frontend, 107 backend).
- The old Stripe test key is still in the git history, so it must be rolled in Stripe.

## The live site

https://haatly.ravidevstudio.com, measured on 1 January 2027 with the same Lighthouse settings
(mobile, median of 3 runs). "Before" is the original app on localhost.

| Metric | Home before | Home live | Products before | Products live |
|---|---|---|---|---|
| Page weight | 1,990 KB | 524 KB | 1,661 KB | 402 KB |
| First Contentful Paint | 3.6 s | 1.1 s | 3.8 s | 1.1 s |
| Largest Contentful Paint | 6.0 s | 3.7 s | 5.5 s | 2.7 s |
| Accessibility | 81 | 100 | 73 | 100 |
| Best practices | 92 | 100 | 96 | 100 |

- The performance score is left out: the laptop's processor was slow during the live runs, and the
  score changed too much between them (62 to 85 for the home page).
- The product list is 8.6 KB (compressed) now that it has the longer Cloudinary addresses.

### The product list API under load

Measured on the live server itself (one small AWS EC2 server with 1 GB of memory, which also runs
another app) on 1 January 2027, before and after the server started to keep the product list for
10 seconds. 10 seconds for each row, one run each, no failed requests. `npm run measure` in
`Backend` repeats it. This is a load test, not real visitors.

| Users at once | Median before | Median after | p95 before | p95 after | Requests/s before | Requests/s after |
|---|---|---|---|---|---|---|
| 1 | 12.5 ms | 1.6 ms | 25.0 ms | 3.0 ms | 50 | 494 |
| 20 | 201.2 ms | 26.4 ms | 802.2 ms | 62.6 ms | 53 | 626 |
| 50 | 962.9 ms | 64.6 ms | 1,293.7 ms | 98.2 ms | 56 | 745 |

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
