# [App Name] — Virtual Fridge, Safe Recipes, Meal Planner & Smart Shopping

A mobile-first, installable web app (PWA + Capacitor-ready) for a virtual fridge, an allergy-safe recipe generator, a 7-day meal planner and a smart grocery shopping list. All brand slots use placeholders (`[App Name]`, `[Logo Placeholder]`) so you can add your own name and logo later.

> **Health & safety are never paywalled.** Every allergy, intolerance, medical diet, religious/ethical preference and custom exclusion is available on every tier, including Free. The safety filter always runs before recipes, meal plans and sponsored partner picks are shown.

---

## 1. Recommended production tech stack

| Layer | Recommendation | Why |
| --- | --- | --- |
| Web app | **Next.js (App Router) + React + TypeScript** | SEO-friendly landing pages, server routes for AI, auth callbacks and billing webhooks. This build uses **Vite 6 + React 18 + TypeScript** as a fast SPA shell that packages cleanly with Capacitor; the UI and domain logic move over unchanged. |
| Styling | **Tailwind CSS + Lucide React** | Utility-first responsive design and a consistent icon set. |
| Fonts | **Inter + Plus Jakarta Sans** (self-hosted via Fontsource) | Clean body text and a distinct display face; no external font requests. |
| Client state | **Zustand 5** (persisted slices) | Small, typed stores; the persisted app slice can be replaced by server queries without changing components. |
| Backend / auth / DB | **Supabase** (PostgreSQL, Auth, Row Level Security, Realtime, Storage) | Relational safety profiles, fridge items and shopping lists; Realtime channels power household sync. |
| AI generation | **OpenAI or Anthropic API** behind your own server route | Prompt with fridge stock, safety config, goals and limits. Always re-run the deterministic local safety filter on the response before showing it. Never let a model decide safety alone. |
| Subscriptions | **Stripe** (web) and **RevenueCat** (iOS/Android) | Stripe Customer Portal and webhooks for web; RevenueCat unifies App Store and Play Billing receipts and entitlement state. |
| Scanner | **Device camera + Storage + OCR/vision model** | Upload image to Supabase Storage, call a vision model or receipt OCR service, show detected items for user confirmation, then insert into the fridge. |
| Prices / catalog | **Own normalized product catalog** + optional retailer/affiliate feeds | Launch without private supermarket APIs. Store pack size, price, store index and optional affiliate URLs. |
| Hosting | **Vercel / Cloudflare Pages** for the PWA | Global CDN, preview deployments and serverless routes. |
| Mobile packaging | **Capacitor 7** (`@capacitor/core`, `ios`, `android`) | Wrap the same `dist/` build for the App Store and Google Play. |

### What is simulated in this build

This repository is a complete interactive frontend with realistic mock data. No real payment, AI request, camera upload or server sync happens here:

- **Recipe generation and the meal planner** use deterministic local heuristics over the built-in catalog (the "AI" feel is local only).
- **The fridge & receipt scanner** uses simulated sample detections; no image leaves the device.
- **Household sync** is local state with member profiles and combined safety; it does not connect devices.
- **Tier switching and pricing** are demo controls. No payment is taken.
- **Store prices** are estimates from a normalized catalog multiplied by a per-store index.
- **Recipe photos** load from Unsplash with an emoji/gradient fallback when offline.
- **All app data** persists in `localStorage` under `virtual-fridge-safe-kitchen-v1` (no account needed).

---

## 2. Run locally

Requires Node 20+ or Bun. This workspace uses Bun.

```bash
bun install
bun run dev        # http://127.0.0.1:5173
bun run typecheck  # tsc --noEmit
bun run build      # typecheck + production bundle in dist/
bun run preview    # serve dist/ on http://127.0.0.1:4173
```

With npm, the same scripts work (`npm run dev`, `npm run build`, and so on). On first load, pick **Build my safety profile** or **Try a sample profile** (peanut allergy, lactose intolerance, high-protein goal).

### Scripts

| Script | Purpose |
| --- | --- |
| `dev` | Vite dev server on `127.0.0.1:5173` |
| `build` | Typecheck, then build production assets to `dist/` |
| `typecheck` | TypeScript check only |
| `preview` | Serve the production build locally |
| `icons` | Regenerate PNG icons from `public/icons/icon.svg` (needs `sharp`) |
| `cap:sync` | Copy `dist/` into native projects and sync plugins |
| `cap:add:ios`, `cap:add:android` | Create native projects (run once, on macOS for iOS) |

---

## 3. Project structure

```text
.
├─ index.html                  # PWA meta, manifest link, theme color
├─ capacitor.config.ts         # Native shell config (placeholder appId/name)
├─ vite.config.ts              # Dev/preview hosts and build target
├─ tailwind.config.js          # Sage/amber/coral palette, fonts, shadows
├─ public/
│  ├─ manifest.webmanifest     # Installable PWA manifest + shortcuts
│  ├─ sw.js                    # Offline app-shell service worker
│  └─ icons/                   # SVG source + generated PNG icons
├─ scripts/
│  └─ generate-icons.mjs       # Sharp icon generator
├─ src/
│  ├─ main.tsx                 # React entry; registers SW in production
│  ├─ App.tsx                  # Onboarding gate, active page, global modals
│  ├─ index.css                # Tailwind layers, design tokens, components
│  ├─ types/index.ts           # Domain types (UserProfile, FridgeItem, Recipe, MealPlan, ShoppingItem, StorePrice, SponsoredCard, ...)
│  ├─ data/
│  │  ├─ allergies.ts          # 44 searchable conditions in 5 groups (all free)
│  │  ├─ ingredients.ts        # Normalized ingredient catalog (58 items) with aisle, pack, price, tags, aliases
│  │  ├─ recipes.ts            # 13 recipes with ingredients, steps, timers, macros, cost
│  │  ├─ sponsored.ts          # 5 Tubi-style native partner cards
│  │  └─ stores.ts             # 6 supermarkets + outbound order URL builder
│  ├─ lib/
│  │  ├─ safety.ts             # Strict ingredient/recipe safety, custom exclusion matching, household combination
│  │  ├─ fridge.ts             # Stock totals, zone counts, freshness ranking, expiry-first deduction
│  │  ├─ recipes.ts            # Ranking, match score, time/equipment checks
│  │  ├─ planner.ts            # 7-day planner with safety + budget steering
│  │  ├─ shopping.ts           # Missing items, pack pricing, store comparison, sponsored items
│  │  ├─ feed.ts               # Inserts sponsored cards after every 3 recipes on Free
│  │  ├─ tiers.ts              # Tier features, prices, limits, upsell copy
│  │  ├─ format.ts             # Units, dates, freshness, ISO week key, formatting
│  │  └─ nav.ts                # Shared navigation metadata
│  ├─ store/
│  │  ├─ useAppStore.ts        # Persisted app state and all actions
│  │  └─ useUiStore.ts         # Modals, active tab, recipe filters
│  ├─ components/
│  │  ├─ layout/               # AppShell, TopBar, Sidebar, BottomNav, TierSwitcher
│  │  ├─ onboarding/           # 4-step onboarding with sample profile
│  │  ├─ pricing/              # Plan comparison modal (monthly/yearly)
│  │  ├─ recipes/              # RecipeCard, SponsoredFeedCard, RecipeDetailModal, CookingMode, PlannerView
│  │  ├─ fridge/               # AddFridgeItemModal (autocomplete, staples, quantity, zone, expiry)
│  │  ├─ shopping/             # ShoppingAddModal
│  │  ├─ scanner/              # ScannerModal (camera UI + simulated flow)
│  │  ├─ household/            # MemberEditorModal
│  │  └─ ui/                   # Modal, Toasts, RecipeImage, MedicalDisclaimer, SafetyProfilePicker
│  └─ pages/                   # HomePage, FridgePage, RecipesPage, ShoppingPage, ProfilePage
```

---

## 4. Features

### Onboarding & safety profile
- 4 steps: welcome → safety profile → goals and kitchen → review.
- **44 conditions** grouped as Major allergens, Intolerances & sensitivities, Medical & health-driven diets, Religious & ethical, and Other (additives and rarer sensitivities).
- Search, per-group accordions, selected chips and **custom free-text exclusions** (e.g. "MSG", "E211", a rare spice).
- Strict engine: any ingredient whose tags match a selected condition (or custom exclusion) is flagged. Conflicting fridge items show a coral warning badge and are **never** used in recipes, plans or partner picks.
- Same safety logic on Free, Pro and Ultra. Custom exclusions support aliases and E-number keywords (MSG, sulfites, benzoates).

### Home
- Greeting, safety-shield summary, fridge-first top match, KPI tiles and "Use soon" list.
- Ranked smart picks, optional weekly plan snapshot and Family & Ultra prompt.
- Medical disclaimer.

### My Fridge
- Three storage zones: **Fridge**, **Freezer**, **Pantry & spices**.
- Freshness badges: green (Fresh), amber (≤ 3 days), coral (today/tomorrow/expired), grey (no date).
- Search, "use within 3 days" filter, quantity −/+ controls, remove, and a conflict banner plus per-card conflict badges.
- Add-item modal: autocomplete search, safe one-tap staples, quantity + unit (g/kg, ml/L, pcs), optional expiry date, storage zone, freshness preview.
- **Free limit**: 30 active items. The sample kitchen starts with 44 items, so on Free the limit is explained and adding new lines is paused until items are removed or the user switches to Pro. Existing items remain usable. Merging into an existing line is still allowed.

### Recipes & Plan
- **Cook now**: quick filters (All safe, Use soon, Under 30 min, High protein, Saved), search, sort, match scores, "In your fridge" vs "Missing" tags, nutrition, and the free generation counter.
- Free tier shows native **Sponsored** cards after every 3 recipes. Pro and Ultra show none.
- Recipe detail modal: servings scaler, ingredient availability, nutrition, cook's notes, method preview, **Add missing to list**, **Start cooking**.
- **Cooking mode**: step-by-step large text, per-step countdown timer (start/pause/reset), ingredient checkboxes (mise en place), servings control, finish → **smart fridge deduction** (soonest expiry used first) with toast summary.
- **Meal planner** (Pro/Ultra): 7 days × breakfast, lunch, dinner, snack. Uses only recipes that pass safety, time and equipment filters. Steers choices using real pack prices and fridge stock to keep the weekly basket near/under the budget. On Ultra, safety combines up to 5 household members and shows per-member needs. Add all missing groceries in one tap.

### Shopping List
- Aisle-grouped list in supermarket walk order, item check-off, remove, clear checked, add manual items.
- Store selector: Lidl, Aldi, Kaufland, Carrefour, Billa, Fantastico. Pack-based estimates in EUR.
- **Free**: featured brand partner suggestion (safety-filtered, fixed partner price, "Sponsored" label). `pro`/`ultra`: ad-free.
- **Ultra**: side-by-side basket comparison across all six stores, cheapest highlighted, one-tap switch.
- Budget meter (Pro/Ultra), outbound "Order online" affiliate hook with UTM parameters.

### Profile & Plan
- Name, always-free safety editor, household members (Ultra), goal and calorie target, kitchen preferences (budget slider, max cooking time, skill, equipment, servings), subscription card and plan chooser.
- Demo reset returns the app to onboarding with the seeded kitchen.

### Tiers

| Capability | Free (€0) | Pro (€9.99/mo · €89.99/yr) | Family & Ultra (€19.99/mo · €179.99/yr) |
| --- | --- | --- | --- |
| All allergies, medical diets, custom exclusions | Yes | Yes | Yes |
| Strict safety filtering | Yes | Yes | Yes |
| Native sponsored cards + partner suggestions | Yes (no pop-ups, no interstitials) | No | No |
| AI generations | 3 per week (counter shown) | Unlimited | Unlimited |
| Fridge items | Up to 30 active | Unlimited + expiry priority | Unlimited + expiry priority |
| Shopping list | Basic, aisle-grouped | + budget optimization | + multi-store comparison |
| Macros, fitness goals, 7-day planner | Locked (upsell preview) | Yes | Yes |
| Household sync (up to 5), multi-profile planning, scanner | Locked | Locked | Yes |

Use the **Demo tier** pill in the header (or the pricing modal) to switch tiers instantly and see the app adapt. Free → Pro → Ultra is a demo switch; no payment is processed.

---

## 5. Data architecture

Core types live in `src/types/index.ts` and map directly to a future relational schema:

| Type | Suggested table | Notes |
| --- | --- | --- |
| `UserProfile` | `profiles` | `1:1` with `auth.users`; goal, calorie target, preferences JSONB. |
| `AllergySafetyConfig` | `safety_profiles` (or JSONB on `profiles`) | `condition_ids text[]`, `custom_exclusions text[]`. |
| `HouseholdMember` | `household_members` | `household_id`, profile fields, `user_id`; RLS by household membership. |
| `FridgeItem` | `fridge_items` | `user_id`/`household_id`, `ingredient_id`, quantity, unit, zone, expiry date. |
| `Ingredient`, `Recipe` | `ingredients`, `recipes` (+ join table for recipe ingredients) | Catalog can be global read-only; tags drive safety. |
| `MealPlan` | `meal_plans` + JSONB `days` | Stores safety signature and household names at generation time. |
| `ShoppingItem` | `shopping_items` | Realtime subscription for collaborative check-off. |
| `Store`, `StorePrice` | `stores`, `store_prices` | `store_prices` keyed by `(ingredient_id, store_id)` when live feeds arrive. |
| `SponsoredCard` | `sponsored_cards` | Admin-managed; safety-filtered per user before display. |

All current state actions are in `src/store/useAppStore.ts`, so swapping local persistence for Supabase queries is isolated to that store and the data modules.

---

## 6. PWA & app-store packaging

### PWA
- `public/manifest.webmanifest` provides name, colors, icons (192, 512, maskable) and shortcuts (`/?tab=fridge`, `/?tab=recipes`).
- `public/sw.js` caches the app shell and uses network-first navigation with a cached fallback. It registers only in production builds (`import.meta.env.PROD`).
- Build and preview: `bun run build && bun run preview`.

### Capacitor (iOS & Android)
1. Set your real `appId` (reverse-DNS) and `appName` in `capacitor.config.ts`.
2. Replace the placeholder icons in `public/icons/` and run `bun run icons` if you change the SVG.
3. Build the web assets: `bun run build`.
4. Add platforms: `bun run cap:add:android` and (on macOS with Xcode) `bun run cap:add:ios`.
5. Sync after every web build: `bun run cap:sync`.
6. Open native projects with `npx cap open android` / `npx cap open ios`, then configure signing and release in Xcode / Android Studio.
7. Before submission: update the privacy policy to cover camera/receipt images, add store screenshots and descriptions, and verify health claims and disclaimers in the store listing. For billing, replace the demo tier switch with RevenueCat entitlements.

---

## 7. Production integration notes

1. **Auth and data**: add Supabase Auth (email magic link, Apple, Google). Create the tables above with Row Level Security. Replace persisted Zustand data with server reads/writes and optimistic updates.
2. **AI generation**: move prompts to a server route. Send fridge stock, combined safety config, goals and remaining budget. Validate model output against `evaluateRecipeSafety` and the ingredient catalog before display. Cache generations and enforce the Free weekly limit server-side.
3. **Scanner**: replace the simulated detections in `ScannerModal` with a camera capture (`<input capture>` or Capacitor Camera), upload to Storage, call vision/OCR, then show an editable confirmation list before adding to the fridge.
4. **Household sync**: use Supabase Realtime on `fridge_items` and `shopping_items` scoped to the household; combine member safety with `combineHouseholdSafety`.
5. **Billing**: Stripe Checkout + Customer Portal for web; RevenueCat for native. Gate features with entitlement state instead of `setTier`; keep all safety features ungated on the server too.
6. **Live prices**: keep the normalized catalog as the base and import store prices through an adapter that fills `StorePrice`. Affiliate links belong in `buildOrderOnlineUrl` in `src/data/stores.ts`.
7. **Images**: replace Unsplash URLs in `src/data/recipes.ts` with your own hosted images in Storage/CDN; `RecipeImage` already handles load errors with a gradient + emoji fallback.
8. **Branding**: search for `[App Name]` and `[Logo Placeholder]` and replace them with your product name and logo assets. Also update `index.html`, `public/manifest.webmanifest` and `capacitor.config.ts`.

---

## 8. Medical disclaimer

The disclaimer is shown in onboarding and in recipe views, meal plans and other key screens:

> This app strictly filters recipes based on your selected allergies and conditions, but AI-generated content is for informational purposes only and is not medical advice. Always double-check physical product packaging and labels for trace allergens.
