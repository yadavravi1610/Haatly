# Haatly
Haatly is an e-commerce web application, named after the *haat*, the Indian village market where everything is found in one place. It is built with React, Redux Toolkit and Tailwind CSS, with an Express and MongoDB backend for the products. Accounts, carts and orders are in Firebase for now.

It started as an Amazon clone and is being rebuilt step by step. Measured before and after numbers for each step are in [docs/METRICS.md](docs/METRICS.md).

![Home page](docs/screenshots/home.png)

## Features
- 194 products in 24 categories with instant search, served by our own API from MongoDB. They are sample data from [DummyJSON](https://dummyjson.com)
- Filters by price and rating, and sorting by price, rating or discount. The choices are kept in the address, so a filtered page can be shared
- One cart for visitors (saved in the browser) and signed-in users (saved in Firestore); the two are joined on sign-in
- Sign in with email, Google or Facebook, and password reset by email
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
- **Accounts, carts and orders:** Firebase Authentication and Firestore
- **Tests:** Vitest and Testing Library, Jest and Supertest

## API
| Request | Answer |
|---|---|
| `GET /api/products` | all products, with the fields a product card needs |
| `GET /api/products/:id` | one product, with its description, images and reviews |
| `GET /api/health` | 200 while the database is connected, otherwise 503 |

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
│   └── tests/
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

**Backend** (http://localhost:5000). Create `Backend/.env` first, with `PORT=5000`, `MONGO_DB_URL` and `CORS_ORIGINS`. `npm run seed` adds the sample products and is needed only once.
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
Run `npm test` or `npm run test:coverage` in `Frontend` or `Backend`.
