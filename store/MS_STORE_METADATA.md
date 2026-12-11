# ListingPro — Microsoft Store Metadata (EN)

> All user-visible store copy is English. Product name: **ListingPro**. Publisher: **LxStudio**.

## Identity

| Field | Value |
|---|---|
| Product name | ListingPro — Local e-commerce listing copy studio |
| Publisher | LxStudio |
| Category | Productivity |
| Age rating | Everyone (E) — no adult content, no data collection beyond local processing |
| Primary language | English (United States) |
| Price tier | Free with optional one-time Pro upgrade ($24 one-time) via Paddle (out-of-band) |

## PWABuilder inputs

| Field | Value |
|---|---|
| App URL | https://lm203688.github.io/listingpro-lx/ |
| Web manifest URL | https://lm203688.github.io/listingpro-lx/manifest.webmanifest |
| Package name | com.lxstudio.listingpro |
| Publisher display name | LxStudio |
| Support URL | https://lm203688.github.io/listingpro-lx/ |

## Short description (36 chars, limit 100)

> Local e-commerce listing copy studio

## Long description

Enter product details and generate marketplace-ready listing copy (title, benefit bullets, description) in your chosen tone and language with your own Gemini key. Save A/B variants locally and export CSV/text. No servers, no accounts, no telemetry.

**Everything is stored on your device.** No servers, no accounts, no telemetry. AI features use your own key (Google Gemini); requests go directly from your app to that provider — we are not in the middle.

**Free** — no account, no sign-up:
- Manual listings (up to 5/month) + AI listing copy (up to 20/month)
- up to 20 AI listings per month

**Pro (one-time, via Paddle)**: Everything in Free, no monthly limits ($24 once).

**FAQ**

- **Does it include keyword data?** No. v1 is a pure copy generator. It writes title, bullets and description from your product details. No keyword database and no marketplace publishing.
- **Where are my listings stored?** On your device in IndexedDB. Nothing is uploaded to us; AI sends only the current product from your browser to your provider.
- **Does it use AI?** Yes — listing copy with your own Gemini key. Requests go directly from your browser to Google; we are not in the middle.
- **What does Pro cost?** $24 one-time, no subscription.

## Keywords (8)

listing, ecommerce, amazon, etsy, shopify, copy, product, ai copy

## Screenshots (1920×1080, English captions — CAPTURE ON A REAL DEVICE BEFORE SUBMITTING)

| File | Caption |
|---|---|
| `screenshots/01-shot1.png` | Product details input: name, features, audience |
| `screenshots/02-shot2.png` | Platform templates: Amazon, Etsy, Shopify website |
| `screenshots/03-shot3.png` | Tone options: Professional, Playful, Premium, Minimal |
| `screenshots/04-shot4.png` | Language options: English, German, French, Spanish |
| `screenshots/05-shot5.png` | AI title + benefit bullets + description with your own Gemini key |

## Icons

- 44×44 (store), 50×50, 120×120, 192×192, 512×512 (repo `icons/`, all generated at assembly).
- Design: product icon glyph, no text.

## Legal / privacy URLs (live)

- Privacy policy: https://lm203688.github.io/listingpro-lx/pages/privacy.html
- Terms of service: https://lm203688.github.io/listingpro-lx/pages/terms.html
- Refund policy: https://lm203688.github.io/listingpro-lx/pages/refund.html

## Release notes

v1.0.0 initial release.

## Open item — out-of-band Paddle (O3)

The Pro upgrade is purchased through **Paddle** (out-of-band checkout), not Microsoft IAP. This path is validated live on PicPress Pro and TextLoom (both MSIX + out-of-band Paddle). If certification flags in-app payments, submit the free-tier store build and keep the PWA (with Paddle Pro) as the full version.
