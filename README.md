# Haatly

**Live:** https://haatly.ravidevstudio.com

Haatly is an e-commerce web application, named after the *haat*, the Indian village market where everything is found in one place. It is built with React, Redux Toolkit and Tailwind CSS, with an Express and MongoDB backend. All users are in MongoDB. Firebase only runs the Google and Facebook sign-in windows.

It started as an Amazon clone and is being rebuilt step by step. Measured before and after numbers for each step are in [docs/METRICS.md](docs/METRICS.md).

![Home page](docs/screenshots/home.png)

## Features
- 194 products in 24 categories with instant search, served by our own API from MongoDB. The product images are on Cloudinary, sent in the size and format each screen needs
- Filters by price and rating, and sorting by price, rating or discount. The choices are kept in the address, so a filtered page can be shared
- One cart for visitors (saved in the browser) and signed-in users (saved in the database); the two are joined on sign-in
- Sign in with email, Google or Facebook. The same email is one account, whichever way it signs in
- Signing up with an email sends a 6-digit code to it, and the account is made only after the right code. The user then signs in with the email and password. A forgotten password is replaced the same way
- Passwords are hashed with bcrypt, wrong tries are limited, and a new password signs the account out everywhere
- Prices, stock and totals are checked by the backend. An order, its stock and the cart change in one transaction, so the last piece cannot be sold twice
- Every user can open only their own cart, addresses and orders
- Checkout with saved addresses, and cash on delivery or online payment through Razorpay (test mode). The server sets the amount, checks each payment with Razorpay itself, and refunds orders that are cancelled
- Order history, with cancel and return
- Works on phones, and with a keyboard

| Product list | Product details |
|---|---|
| ![Product list](docs/screenshots/products.png) | ![Product details](docs/screenshots/details.png) |

| Cart | Mobile |
|---|---|
| ![Cart](docs/screenshots/cart.png) | ![Mobile home page](docs/screenshots/mobile.png) |

## Tech Stack
- **Frontend:** React 18, Vite, Redux Toolkit, React Router, Tailwind CSS
- **Backend:** Express 5, MongoDB with Mongoose
- **Sign-in:** bcrypt and JSON Web Tokens, with Firebase for the Google and Facebook windows
- **Tests:** Vitest and Testing Library, Jest and Supertest

## API
| Request | Answer |
|---|---|
| `GET /api/products` | all products, with the fields a product card needs |
| `GET /api/products/:id` | one product, with its description, images and reviews |
| `GET /api/health` | 200 while the database is connected, otherwise 503 |

Signing up and signing in:

| Request | What it does |
|---|---|
| `POST /api/auth/signup/otp` | sends a 6-digit code to the email |
| `POST /api/auth/signup` | makes the account if the code is right |
| `POST /api/auth/login` | checks the email and password, gives a token |
| `POST /api/auth/provider` | the same for Google and Facebook, with the token from Firebase |
| `POST /api/auth/password/otp`, `POST /api/auth/password` | sends a code, then sets a new password |

These need the header `Authorization: Bearer <token>`. The user is read from the token.

| Request | What it does |
|---|---|
| `GET`, `POST`, `DELETE /api/cart` | shows, adds to and empties the cart |
| `PATCH`, `DELETE /api/cart/:productId` | changes the quantity, removes a product |
| `GET`, `POST /api/addresses`, `DELETE /api/addresses/:id` | saved addresses |
| `GET`, `POST /api/orders` | shows the orders, places one |
| `POST /api/orders/:id/payment` | confirms an online payment |
| `POST /api/webhooks/razorpay` | Razorpay tells the server about a payment |
| `PATCH /api/orders/:id` | cancels or returns an order, puts the stock back and refunds what was paid |

Search, filters and sorting run in the browser, because the whole list is only about 8 KB compressed.

## Folder Structure
```
Haatly/
├── Backend/            # Express API
│   ├── index.js        # connects the database, then starts the server
│   ├── app.js          # the Express app (used by the tests too)
│   ├── controller/
│   ├── data/           # the products that npm run seed adds
│   ├── db/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── scripts/
│   ├── services/
│   ├── tests/
│   └── utils/
├── Frontend/           # React app (Vite)
│   └── src/
│       ├── api/
│       ├── Components/
│       ├── constants/
│       ├── context/
│       ├── hooks/
│       ├── Pages/
│       ├── Redux/
│       ├── tests/
│       └── utils/
└── docs/
    ├── METRICS.md      # measured before / after numbers
    └── screenshots/
```

## Installation
```
git clone https://github.com/yadavravi1610/Haatly.git
cd Haatly
```

The backend and the frontend run together, each in its own terminal.

**Backend** (http://localhost:5000). Create `Backend/.env` first, with `PORT=5000`, `MONGO_DB_URL`, `CORS_ORIGINS`, `JWT_SECRET` (a random text of at least 32 characters), and `SMTP_HOST`, `SMTP_USER` and `SMTP_PASS` of the mail account that sends the codes. For online payment, add the test keys `RAZORPAY_API_KEY` and `RAZORPAY_KEY_SECRET`, and on a public server also `RAZORPAY_WEBHOOK_SECRET`. `npm run seed` adds the products from `Backend/data/products.json` and is needed only once. To add products with images from other sites, set `CLOUDINARY_URL` too: `npm run images` copies them to Cloudinary.
```
cd Backend
npm install
npm run seed
npm run dev
```

**Frontend** (opens on http://localhost:5173)
```
cd Frontend
npm install
npm run dev
```
When the two are hosted on different addresses, set `VITE_API_URL` to the backend's address before building the frontend.

## Tests
Run `npm test` or `npm run test:coverage` in `Frontend` or `Backend`. The account, cart, order and payment tests need a real MongoDB: `npm run test:db` in `Backend` runs them in separate databases, `Haatly_test` and `Haatly_test_pay`, which are removed afterwards. Razorpay is replaced in the tests.

`npm run measure` in `Backend` shows how fast the running server answers with the product list.

## Credits
The sample products and their images come from [DummyJSON](https://dummyjson.com).
