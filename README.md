# Chaotically Enchanted — website concept

The established client-review site is `https://chaotically-enchanted.vercel.app/`, deployed from GitHub `main`. Vercel runs `node scripts/build-site.cjs` and serves only `dist/` as static content. The review site retains `noindex, nofollow` until the final Porkbun domain and launch are approved. For an isolated local UI check, run `node scripts/preview-server.cjs` and open `http://127.0.0.1:8765/`; its hub responses are synthetic and send no mail or Google writes.

## Current architecture

- `index.html` retains the approved visual design. Its Current Collection is a six-card, one-row carousel that advances one card every 4.5 seconds, wraps to the start, supports swipe/keyboard/buttons and Pause, and starts paused for reduced-motion users.
- `shop.html` is the full Shop All showcase with the original 12 cards and filters. Product prices and availability are omitted. Eleven cards link to matching Big Cartel listings; Black Gemstone links to the nail category pending Jazz's exact listing confirmation. This is a curated display until a reviewed Big Cartel product-feed integration replaces the static cards. Big Cartel remains the sole source for product catalog, inventory, orders, checkout, payments and shipping at its current URL.
- `integrations/chaotically-enchanted.profile.json` is the managed-service toolkit profile: events, inquiries and testimonials on; reservations off. `integrations/2e-hub-generated/` holds the toolkit-generated package. The native Start Here dashboard, event publishing, inquiry queues, email delivery logging, and moderation logic come from that package.
- `hub/` contains the toolkit's website form adapter and public profile, with only business-specific wording and brand CSS added. `hub-client.mjs` mounts custom/general inquiry and testimonial forms and reads the toolkit's public event/testimonial projections at same-origin `/api/hub`. The production route is connected through Vercel's private environment settings.
- `api/hub.js` adapts the toolkit's Vercel gateway to the shared `server/proxy.cjs`; `cloudflare/worker.mjs` and `wrangler.jsonc` preserve the earlier Cloudflare option. The public `dist/` build excludes all server code and credentials. `HUB_SCRIPT_URL` and `HUB_SCRIPT_SECRET` belong only in private hosting environment secrets. `data/site-content.json` remains for confirmed public social links/posts, which are outside the toolkit.
- Porkbun remains the registrar. No DNS, live Big Cartel store, or Embody Yoga project has been changed.

## Managed Business Hub installation

The dedicated private standalone Apps Script project and Google Sheet are installed in 2e Studio's existing Google account. `setupManagedHub` created the native Start Here dashboard, Events, Inquiries, Testimonials, Notifications, and review queues with the owner-run edit trigger. The Sheet is private; no client editor was added. Credentials and client records remain outside this repository. Jazz will use the Sheet only after sharing is separately approved.

Connected Apps Script tests on December 4, 2026 used fictional records and the operator email. The script rejected an invalid secret and invalid inquiry, published a test event, saved both inquiry types, hid a pending testimonial, published it after approval, rejected reservations, and recorded three sent owner notifications. All three messages were found in the operator's Gmail inbox. The dashboard showed the test counts; fictional records and temporary test code were removed. The Sheet returned to zero counts. The latest toolkit tests passed 21/21. The synthetic local browser check also verified Shop All filters, carousel controls, event/testimonial display, and the three form paths.

After explicit approval, the owner-executed Apps Script web app was deployed with `Anyone` access and the existing secret gate. Its URL and secret are configured as private, production-only Vercel environment values. The live website's event and testimonial reads returned successful empty projections, and a fictional custom design request was saved through the website. Its notification arrived in the operator's inbox. The fictional Sheet rows were removed afterward. `OWNER_EMAIL` now points to Jazz at `Chaotically.enchantedLLC@gmail.com` for future inquiries and feedback; her Sheet access remains private pending separate sharing approval. Do not expose the backend URL or secret in browser files or Git.

Before final-domain launch, confirm public business details, exact Big Cartel listing links, social URLs, event copy, and testimonial consent wording. Complete `docs/website-launch-checklist.md` and obtain publication approval. See `integrations/2e-hub-generated/INSTALL.md` for the maintenance and connected acceptance checklist.

## What changed

- Preserved the original Gemini project at `/Users/home/ChaoticallyEnchanted` without modifying it. This directory is the repaired working copy.
- Copied the five product photos referenced by the original HTML from Desktop into this copy’s `assets` directory. Desktop originals remain intact.
- Retained the supplied wordmark and gold flourish. Their displayed versions were visually checked on the actual cream/dark page backgrounds; no replacement artwork was generated.
- Kept the existing hero, collection, editorial section, product order, and black/cream/gold/blue direction.
- Replaced the remote Tailwind runtime and font imports with a local stylesheet and system fonts. The layout now works without remote styling dependencies.
- Added category filtering, an accessible result count, a skip link, visible keyboard focus, reduced-motion support, and safer new-tab link attributes.
- Improved header spacing and compact two-column product layouts on phones/tablets; added the exact studio footer credit.
- Removed unsupported “verified inventory” claims. Existing product labels, descriptions, and prices remain provisional pending client confirmation. No live stock or price verification was performed.

## Structure decision

Plain HTML/CSS plus a small JavaScript filter is sufficient for five products and a platform-independent client mockup. React/Vite conversion is not warranted by the current behavior. Reconsider the structure when a commerce platform, a larger catalog, product variants, or shared page templates are approved.

## Verification

- Browser checks at 320, 390, 768, and 1440 pixels: no document-level horizontal overflow.
- Visual checks of phone hero/collection, tablet lower collection/editorial, and desktop hero.
- All 11 image elements loaded successfully after scrolling to load deferred images.
- Nails filter: 1 visible product; accessories filter: 4; all pieces: 5. Navigation anchors exercised.
- JavaScript syntax and HTML tag nesting passed.
- Store link destinations were inspected without purchases or live-store changes.

## Before any future launch

The Vercel address is a `noindex, nofollow` client-review concept; the final Porkbun domain remains unconnected. The branded social card and route metadata are prepared for the review URL. See `docs/launch-notes.md` for observed deployment and debugger results. Complete `docs/website-launch-checklist.md` again before a final-domain launch. Confirm all product names, materials, claims, and availability before publication.

## November 6, 2026 — storefront refinements

- Aligned tablet/desktop logo, Shop All/About navigation, and store button on one row; retained the two-row phone header.
- Added the supplied matte black flourish as a subtle background texture in the hero, about section, and footer.
- Removed unconfirmed ownership claims from the about copy.
- Changed product photography to contain sizing, removed hover zoom, and placed catalog labels below the photo area to avoid obscuring products.
- Added four nail sets, the third silhouette keychain, and one phone grip: 11 products total. The phone grip’s alternate angles are available under More views. Packaging assets are not listed as products. New names are descriptive placeholders and prices follow the supplied filenames under the existing provisional-content notice.
- Focused checks passed: JavaScript syntax, HTML nesting, local image references, product/category totals, filter counts and active states, Shop All reset, ownership copy removal, and retained studio credit.
- Browser security policy blocked the local-file preview. Phone/tablet/desktop visual layout, overflow, and native More views interaction remain unverified in a rendered browser. No deployment or production metadata changes were made.

## Browser annotation corrections — November 6, 2026

Renamed all three silhouette product titles and alt text to Beauty Keychain #1–#3. Restored the original full-height, edge-to-edge hero photo treatment; catalog images retain contain sizing. Replaced the plain flourish overlay with an asset-shaped CSS mask, directional highlight, dark relief shadow, and faint glow. About photos now use natural proportions with a larger stagger so the blue photo's visible bottom sits below its neighbor.

Verified in the user's running localhost preview at 390, 768, and 1262 px: no horizontal document overflow, all three updated keychain names, restored hero cover sizing, and blue About photo's bottom below the adjacent image at every size. Visually inspected the restored desktop hero and About section. About navigation worked. No publication performed.

## Product galleries and new photos — November 6, 2026

Combined the three Beauty Keychain versions into one card and moved all three phone-grip views into the same native swipe/scroll gallery pattern. Both include manual arrows, keyboard navigation, and live image counts; no autoplay. Added Pink Ribbon and Boss Lady nail sets ($15 each) and Glitter Lip Gloss ($7), using supplied filename prices under the existing provisional-content note. Catalog now has 12 cards: seven nail sets, four accessories, and one gloss.

Lightened every part of the embossed flourish and positioned single flourishes in open areas of the hero, About section, and footer. Preserved the user's entire About HTML and all packaging image placement styles. Kept equal square catalog frames with contained, proportionate images; no photo cropping or stretching added.

Checks: JS syntax, HTML nesting, all local image paths, and exact preservation of About markup passed. Browser checks at 390/768/1262 px found no horizontal document overflow and equal square image frames. Visually inspected phone/tablet cards and desktop flourishes/packaging. Both gallery next controls and keychain keyboard navigation changed the image/count; lip-gloss filtering returned one product. Native touch swipe support uses horizontal scroll snap; no physical touch-device test was performed. No deployment.
