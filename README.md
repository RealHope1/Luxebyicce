# Luxebyicce WhatsApp Promotional Store

A static HTML/CSS/JavaScript promotional webpage. It has no database, backend, server API or build step.

## Run locally
Open `index.html` in a browser, or use VS Code Live Server.

## Update WhatsApp number
Open `script.js` and edit `WHATSAPP_NUMBER`. Use international format without `+` or spaces.
Current primary number: `233247559387` (024 755 9387).

## Update products
Edit the `products` array in `script.js`. Each item supports:
- `id`: unique number
- `name`: product title
- `category`: bags, shoes, slippers or more
- `price`: displayed price
- `symbol`: temporary emoji visual
- `description`: optional description

The known handbag price GH₵450 is included. Other prices are shown as "Ask for price" rather than guessed.

## Add real product photos
Replace each `.product-visual` emoji visual with an `<img>` using files placed in a new `assets/` folder. Keep image paths relative, e.g. `assets/handbag-01.jpg`. Add `object-fit: cover` styling.

## Deploy with GitHub + Vercel
1. Create a GitHub repository and upload the contents of this folder.
2. In Vercel, choose **Add New → Project** and import that repository.
3. Framework preset: **Other**. Build command: leave empty. Output directory: `.` (if requested).
4. Deploy. The page is static and needs no environment variables.
5. Share the Vercel URL. The Share buttons use the browser's native share sheet when available; otherwise they copy the page link.

## Notes
- WhatsApp ordering opens a pre-filled message to the business. The customer reviews and sends it in WhatsApp.
- The page does not process payments or confirm stock automatically.
- Vercel Hobby is suitable for personal/demo use; review Vercel's current terms before commercial use.
