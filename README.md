# Haatly
Haatly is an e-commerce web application, named after the *haat*, the Indian village market where everything is found in one place. It is built with React, Redux Toolkit, Tailwind CSS and Firebase, with an Express backend in progress.

It started as an Amazon clone and is being rebuilt step by step. The screenshots below are from the original version.
</br>
<img src="docs/screenshots/amazon homepage.png">
</br>
## Features :fire:
:tv: 1. Product Listings, Product Search and Product Details.</br>
:tv: 2. Filter based on Rating, Price and Category.</br>
:tv: 3. Sort based on High Price, Low Price and Rating.</br>
</br>
<img src="docs/screenshots/Filter page.png"></br>
</br>
:tv: 4. Add to cart and Buy Now.</br>
</br>
<img src="docs/screenshots/details page.png"></br>
</br>
:tv: 5. Cart Page with Quantity increase/decrease, Delate Product and Clear Cart.</br>
</br>
<img src="docs/screenshots/cart page.png"></br>
</br>
:tv: 6. User Registration and Login.</br>
</br>
<img src="docs/screenshots/login page.png"></br>
</br>
:tv: 7. Save Multiple Addresses.</br>
</br>
<img src="docs/screenshots/address page.png"></br>
</br>
:tv: 8. Order History, Cancel and Return Order.</br>
</br>
<img src="docs/screenshots/orders page.png"></br>
</br>
</br>
:tv: 9. Efficiently manage app state with Redux Toolkit.</br>

## Tech Stack :computer:
:bulb: **Front-end** React, Redux Toolkit, Tailwind-CSS, Framer Motion, Loading Spinner</br>
:bulb: **Back-end** Firebase</br>

## Usage :pencil:
:zap: 1. Visit the live demo or run the app locally.<br>
:zap: 2. Browse products, add items to your cart, and proceed to checkout.<br>
:zap: 3. Sign in or create an account for a personalized experience.<br>
:zap: 4. Enjoy a smooth and intuitive shopping experience!<br>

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
│       ├── assets/
│       ├── Components/
│       ├── constants/
│       ├── context/
│       ├── Pages/
│       ├── Redux/
│       └── tests/
└── docs/
    ├── METRICS.md      # measured before / after numbers
    └── screenshots/
```

## Installation
```
git clone https://github.com/yadavravi1610/amazon_clone.git
cd amazon_clone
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
