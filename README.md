# Khmer-Fresh — Restaurant Ordering Frontend

Storefront and admin panel for **Khmer-Fresh**, a demo restaurant that serves Khmer food, drinks and coffee.
Customers order in **Khmer or English** for delivery and book a table; staff run the counter, the kitchen and the deliveries from the same app.

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![TanStack Query](https://img.shields.io/badge/TanStack%20Query-5-FF4154?logo=reactquery&logoColor=white)

- **Live demo:** [food-shop-api.vercel.app](https://food-shop-api.vercel.app). The free API server sleeps when nobody uses it, so the first visit can take about a minute.
- **Backend (Laravel API):** [Chana758/Food_Shop_Backend](https://github.com/Chana758/Food_Shop_Backend)
- **Try it:** the login page has a button for each demo account: *Customer*, *Staff* and *Admin*.

**In short**

- A complete restaurant system: menu, cart, checkout, reservations, POS, deliveries and reports.
- Three roles: customers, staff and admins each see only what they may use.
- Khmer and English, on phones and computers.
- Waits politely for the free server: a "waking up" notice instead of an error.

> **Practicum project.** Started at the Royal University of Phnom Penh in a team of three; I wrote the frontend and the backend. Later I improved it and put it online for my portfolio.
>
> **Demo only.** All data is invented and no real payment is possible. Please don't enter your real details; choose **Cash on Delivery** to test checkout.

![Khmer-Fresh home page](docs/screenshots/home.jpg)

---

## Contents

- [Features](#features)
- [Screenshots](#screenshots)
- [Demo accounts](#demo-accounts)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Deployment](#deployment)
- [Author](#author)

---

## Features

### Customers
- **Menu** by category, with search, price range and sorting.
- **Product pages** with discounts, stock and customer reviews.
- **Favourites**, cart and checkout with a delivery fee and free delivery over a set amount. If a price changed meanwhile, the customer sees the new total before ordering.
- **Payment:** Cash on Delivery, or KHQR with a countdown (demo only).
- **Table reservations** and order history with cancelling.

### Staff
- **Dashboard:** sales, orders, low stock and a "needs your attention" list.
- **POS terminal:** dine-in or takeaway, table, discount, cash, card or KHQR (demo), and a printed receipt.
- **Orders:** move each order from pending to cooking to served.
- Reservations, payments, customer messages and reviews.

### Admins
Everything staff can do, plus:
- Products, categories and tables, with a trash to restore from.
- **Delivery:** assign riders and follow each delivery.
- Staff and customer accounts, reports, backups and shop settings.

---

## Screenshots

### Storefront

| Categories | Menu |
|---|---|
| ![Categories](docs/screenshots/categories.jpg) | ![Menu](docs/screenshots/menu.jpg) |

![Checkout](docs/screenshots/checkout.jpg)

### Admin panel

| Dashboard | POS |
|---|---|
| ![Admin dashboard](docs/screenshots/admin-dashboard.jpg) | ![POS terminal](docs/screenshots/admin-pos.jpg) |
| **Orders** | **Reports** |
| ![Order management](docs/screenshots/admin-orders.jpg) | ![Reports](docs/screenshots/admin-reports.jpg) |

---

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Admin | `demo-admin@example.com` | `DemoAdmin@2026` |
| Staff | `demo-staff@example.com` | `DemoStaff@2026` |
| Customer | `demo-user@example.com` | `DemoUser@2026` |

They are shared, so they can't delete or export the shop's data, or change accounts and settings.

---

## Tech stack

| Area | Tools |
|---|---|
| UI | React 19, Tailwind CSS 4, React Icons, Lucide |
| Build | Vite 7 |
| Routing | React Router 7 with guards for each role |
| Data | TanStack Query, Axios |
| Language | i18next (Khmer and English) |
| Charts and export | Recharts, SheetJS (Excel) |
| Payments | KHQR (Bakong) with ts-khqr and qrcode.react |
| Live updates | Laravel Echo and Reverb (optional; without it the pages refresh by themselves) |

---

## Project structure

```
src/
├── api/          # Axios client, waking the free server
├── components/   # common UI, layout, route guards, payment
├── config/       # demo accounts, KHQR settings
├── context/      # signed-in user, shop settings
├── hooks/        # useProducts, useOrder, useReservation …
├── locales/      # Khmer and English texts
├── pages/        # user, auth and admin pages
├── service/      # one file per API resource
└── utils/        # prices, dates, images, errors
docs/screenshots/ # images used in this README
```

---

## Getting started

Requires Node.js 20+.

```bash
git clone https://github.com/Chana758/Food_Shop_API.git
cd Food_Shop_API
npm install
npm run dev                  # http://localhost:5173
```

The app uses the hosted demo API by default. To use your own, start the [Laravel API](https://github.com/Chana758/Food_Shop_Backend) on port 8000, then:

```bash
cp .env.example .env.local   # restart npm run dev after this
```

| Variable | What it is for |
|---|---|
| `VITE_BACKEND_URL` | The API's address, without `/api` |
| `VITE_DEMO` | `true` shows the demo login buttons |
| `VITE_REVERB_*` | Optional: live updates |
| `VITE_BAKONG_ACCOUNT_ID` | Optional: your Bakong account for KHQR |

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Build for production into `dist/` |
| `npm run preview` | Preview the production build |
| `npm run lint` | Run ESLint |

---

## Deployment

Vercel builds and publishes the site on every push to `main`. The API runs on Render with a Neon PostgreSQL database; its setup is in the [backend README](https://github.com/Chana758/Food_Shop_Backend#deployment).

---

## Author

**Sam Channa** — ITE student at the Royal University of Phnom Penh

- GitHub: [@Chana758](https://github.com/Chana758)
- Email: csam26176@gmail.com
