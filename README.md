# Guma Gumalu Authentic Restaurant — Full-Stack Web Platform

Production-ready restaurant website, digital menu, ordering portal, loyalty tracker, WhatsApp Business campaign manager, printable QR code menu generator, and authenticated Owner Admin Dashboard for **Guma Gumalu Authentic Restaurant** in Nellore, Andhra Pradesh, India.

## Features

- **Digital Menu with Verified Pricing**: Searchable and filterable across 12 verified menu categories from the restaurant's printed menu (Non-Veg & Veg Biryani, Seafood, Non-Veg & Veg Starters, Non-Veg & Veg Curries, Fried Rice, Noodles, Spring Rolls & Platters, Breads, and Soups). Includes an interactive Original Menu Book viewer with zoomable menu pages.
- **Unified Cart (WhatsApp & Pickup Pre-Order)**: Customers can send structured orders directly to WhatsApp (`+91 83280 99329`) or submit pickup pre-orders validated against live IST opening hours (`11:30 AM – 11:00 PM IST`).
- **Today's Special Showcase**: Dynamic daily special banner managed and scheduled from the Admin Dashboard.
- **Photo Gallery & Lightbox**: Responsive category-filtered photo gallery with full-screen keyboard-accessible lightbox and admin upload/delete controls.
- **Guma Gumalu Foodie Rewards**: Mobile-number loyalty tracker (`10 meals = 11th meal FREE`) plus configurable birthday celebration discounts. Points are credited only when staff mark orders as completed.
- **Customer Reviews & Feedback**: Structured multi-rating review form (Overall, Food, Service, Ambience) with moderation queue (`pending` -> `approved`) and direct "Review Us on Google" link.
- **Festival WhatsApp Greeting Campaigns**: Meta WhatsApp Business Cloud API (`v21.0`) integration with festival templates (Sankranti, Ugadi, Sri Rama Navami, Eid, Diwali, Christmas, New Year, Dasara), consent filtering, opt-out compliance, and background scheduling.
- **Printable QR Code Digital Menu**: Admin-side QR generator exporting print-ready PNGs and branded A4 PDF table-tent posters linking directly to `#menu`.
- **Interactive Google Maps**: Powered by `@vis.gl/react-google-maps` with `AdvancedMarkerElement` pinned at `14.4345737, 79.9946279` (Harinathpuram, Nellore).

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Lucide Icons, `@vis.gl/react-google-maps`, `qrcode`, `jspdf`
- **Backend**: Express + TypeScript (`tsx server.ts`)
- **Database**: Cloud SQL PostgreSQL + Drizzle ORM (`src/db/schema.ts`)
- **Authentication**: Firebase Authentication (Google Sign-In) + `firebase-admin` token verification (`ADMIN_EMAILS` / `admin_users` table)

---

## Environment Setup

Copy `.env.example` to `.env` and configure the variables:

```env
# PostgreSQL (Cloud SQL)
SQL_HOST="..."
SQL_PORT="5432"
SQL_USER="..."
SQL_PASSWORD="..."
SQL_DB_NAME="..."

# Google Maps Platform (Client-side Vite key)
VITE_GOOGLE_MAPS_API_KEY="..."

# Admin Access (comma-separated Google emails)
ADMIN_EMAILS="owner@example.com"

# WhatsApp Business Cloud API (Optional — required for automated campaign delivery)
WHATSAPP_ACCESS_TOKEN="..."
WHATSAPP_PHONE_NUMBER_ID="..."
WHATSAPP_BUSINESS_ACCOUNT_ID="..."
WHATSAPP_DEFAULT_LANGUAGE="en"
```

---

## Local Development & Database

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Push Drizzle schema to PostgreSQL**:
   ```bash
   npx drizzle-kit push --config=src/db/drizzle.config.ts
   ```

3. **Start the full-stack server (port 3000)**:
   ```bash
   npm run dev
   ```
   On the first `/api/*` request, `ensureDatabaseSeeded()` automatically seeds verified menu items, default settings, initial Today's Special, gallery showcase, and loyalty reward rules if empty.

---

## Production Build & Deployment

1. **Build the Vite frontend**:
   ```bash
   npm run build
   ```

2. **Start the production Express server**:
   ```bash
   NODE_ENV=production npm start
   ```

---

## Owner Admin Dashboard

Access the Admin Dashboard by visiting `/#admin` or clicking **Owner Admin Portal** in the footer or mobile menu. Sign in with an authorized Google email listed in `ADMIN_EMAILS` or added in **Settings & QR Menu**.
