# Haatly
Haatly is an e-commerce web application, named after the *haat*, the Indian village market where everything is found in one place. It is built with React, Redux Toolkit and Tailwind CSS, with an Express and MongoDB backend. Firebase is used for signing in only.

It started as an Amazon clone and is being rebuilt step by step. Measured before and after numbers for each step are in [docs/METRICS.md](docs/METRICS.md).

![Home page](docs/screenshots/home.png)

## Features
- 194 products in 24 categories with instant search, served by our own API from MongoDB. They are sample data from [DummyJSON](https://dummyjson.com)
- Filters by price and rating, and sorting by price, rating or discount. The choices are kept in the address, so a filtered page can be shared
- One cart for visitors (saved in the browser) and signed-in users (saved in the database); the two are joined on sign-in
- Sign in with email, Google or Facebook, and password reset by email
- Signing up with an email sends a 6-digit code to it, and the account is made only after the right code. The user then signs in with the email and password. The backend refuses accounts whose email was never confirmed
- Prices, stock and totals are checked by the backend. An order, its stock and the cart change in one transaction, so the last piece cannot be sold twice
- Every user can open only their own cart, addresses and orders
- Checkout with saved addresses and cash on delivery. Online payment is planned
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
- **Sign-in:** Firebase Authentication, checked in the backend with Firebase Admin
- **Tests:** Vitest and Testing Library, Jest and Supertest

## API
| Request | Answer |
|---|---|
| `GET /api/products` | all products, with the fields a product card needs |
| `GET /api/products/:id` | one product, with its description, images and reviews |
| `GET /api/health` | 200 while the database is connected, otherwise 503 |

Signing up starts without an account, so these two are open:

| Request | What it does |
|---|---|
| `POST /api/signup/otp` | sends a 6-digit code to the email |
| `POST /api/signup/verify` | checks the code and gives a ticket for the new account |

These need the header `Authorization: Bearer <Firebase ID token>`. The user is read from the token.

| Request | What it does |
|---|---|
| `GET /api/account` | says whether the email is confirmed |
| `POST /api/account/otp` | sends a 6-digit code to the user's email |
| `POST /api/account/verify` | checks the code |
| `POST /api/account/confirm` | confirms a new account with the ticket from `/api/signup/verify` |
| `PUT /api/account` | saves the name and mobile number |
| `GET`, `POST`, `DELETE /api/cart` | shows, adds to and empties the cart |
| `PATCH`, `DELETE /api/cart/:productId` | changes the quantity, removes a product |
| `GET`, `POST /api/addresses`, `DELETE /api/addresses/:id` | saved addresses |
| `GET`, `POST /api/orders` | shows the orders, places one |
| `PATCH /api/orders/:id` | cancels or returns an order, and puts the stock back |

Search, filters and sorting run in the browser, because the whole list is only about 8 KB compressed.

## Folder Structure
```
Haatly/
├── Backend/            # Express API
│   ├── index.js        # connects the database, then starts the server
│   ├── app.js          # the Express app (used by the tests too)
│   ├── controller/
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

**Backend** (http://localhost:5000). Create `Backend/.env` first, with `PORT=5000`, `MONGO_DB_URL`, `CORS_ORIGINS`, and `SMTP_HOST`, `SMTP_USER` and `SMTP_PASS` of the mail account that sends the codes. `npm run seed` adds the sample products and is needed only once.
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
Run `npm test` or `npm run test:coverage` in `Frontend` or `Backend`. The cart and order tests need a real MongoDB: `npm run test:db` in `Backend` runs them in a separate database, `Haatly_test`, which is removed afterwards.
