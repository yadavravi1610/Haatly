# Haatly
Haatly is an e-commerce web application, named after the *haat*, the Indian village market where everything is found in one place. It is built with React, Redux Toolkit, Tailwind CSS and Firebase, with an Express backend in progress.

It started as an Amazon clone and is being rebuilt step by step. Measured before and after numbers for each step are in [docs/METRICS.md](docs/METRICS.md).

![Home page](docs/screenshots/home.png)

## Features
- All 194 products of the [DummyJSON](https://dummyjson.com) sample catalogue in 24 categories, with instant search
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
- **Accounts and data:** Firebase Authentication and Firestore
- **Backend (in progress):** Express 5 and MongoDB
- **Tests:** Vitest and Testing Library, Jest and Supertest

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

**Frontend** (opens on http://localhost:5173)
```
cd Frontend
npm install
npm run dev
```

**Backend** (http://localhost:5000). Create `Backend/.env` first, with `PORT`, `MONGO_DB_URL` and `CORS_ORIGINS`.
```
cd Backend
npm install
npm run dev
```

## Tests
Run `npm test` or `npm run test:coverage` in `Frontend` or `Backend`.
