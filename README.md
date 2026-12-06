# UNBOUND — Fashion Store Starter

This is a beginner-friendly React + Vite front-end starter based on your Canva UNBOUND fashion-store design.

## Requirements
- Install Node.js (the LTS version) from https://nodejs.org/
- Install Visual Studio Code from https://code.visualstudio.com/

## Run the website
1. Extract this ZIP to a folder.
2. Open VS Code.
3. Choose **File → Open Folder** and select the `unbound-starter` folder.
4. Open **Terminal → New Terminal**.
5. Run:

   ```bash
   npm install
   npm run dev
   ```

6. Open the local URL Vite prints in the terminal (usually `http://localhost:5173`).

## What works in this starter
- Responsive fashion storefront inspired by your Canva design
- Product cards and demo add-to-bag interaction
- Demo wishlist
- Login and sign-up screen layouts
- Customer, seller and admin dashboard previews
- Responsive mobile navigation

## Important limitations
This is **not yet a production login system**. The login/signup form currently demonstrates the UI only and does not create or authenticate accounts. The role previews are not security controls. Do not use real passwords or customer data in this demo.

## Next step: real authentication and role permissions
We'll connect Supabase Auth and a database after the starter runs on your computer. Role assignment must be enforced on the server/database side. Customers must not be able to promote themselves to seller/admin by changing a form value. Admin accounts should be provisioned securely, and seller accounts should require approval if your teacher wants that workflow.

The Unsplash images are remote demo images and require internet access. Replace them with approved project images if needed.
