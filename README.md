# MONSTER Clothing — storefront demo

A responsive, client-side fashion storefront concept for MONSTER. This is a frontend demonstration only: products and prices are sample content, the cart is local to the browser, and there is no inventory, order processing, payment, email collection, or backend.

## Run locally

Open `index.html` in a browser, or open the project in VS Code and use Live Server. No build step or package installation is required. Google Fonts and the sample Unsplash photography load over the internet.

## Project files

- `index.html` — semantic storefront sections and accessible interaction shells.
- `css/style.css` — responsive visual design and motion preferences.
- `js/products.js` — centralized sample product data.
- `js/script.js` — filtering, quick view, demo cart, newsletter message, and interactions.

## Demo configuration

- Replace the sample products, prices, and remote image URLs in `js/products.js` with client-approved content.
- The WhatsApp action links to `+91 00000 00000` (`910000000000` in `js/script.js`). Replace this placeholder with the business number in international digits before presenting a live ordering flow. Clicking opens a prefilled message; it does not send automatically.
- The newsletter and checkout are intentionally non-functional demos. Cart data is stored in this browser's `localStorage` under `monster-demo-cart-v1`.
- Contact email, store location, and policy links are placeholders. Confirm all business contact, legal, product, and pricing details before launch.
