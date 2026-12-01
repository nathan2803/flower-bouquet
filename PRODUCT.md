# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Someone making a bouquet for a person they care about (inferred from the repository). They design it
in the maker, then send the link, or print a card carrying its QR code and hand it over. The
recipient scans the card with a phone camera and opens the animated gift.

## Product Purpose

An animated flower bouquet gift with a maker page. The whole design lives inside the link, so there
is no account or database. Success is a gift that arrives as a surprise and opens first time.

## Positioning

The sender composes the bouquet flower by flower, and the gift's own link, QR code and colours come
from that composition.

## Operating Context

- Static site on GitHub Pages, deployed from `main`.
- The maker runs on phones and computers; drafts and the sent list are stored in the browser.
- Printed cards are made on whatever printer the sender has, home printers included.

## Capabilities and Constraints

- Existing: maker, gift link, share, QR code PNG (1200 × 1500), Save as image (1080 × 1920 JPEG).
- The typed message holds up to 300 characters (raised from 140 on 1 Dec 2026). A note longer than
  four lines gets a taller, wider note card; shorter ones look as before.
- Each bouquet has its own link, so its own QR code.
- Confirmed for the printable gift card (1 Dec 2026):
  - A print option inside the maker, working for every bouquet.
  - Portrait and landscape.
  - Sizes: A6, 5 × 7 in, A5, wallet (85.6 × 54 mm), and a custom size the layout adapts to.
  - Flat, one side.
  - Carries To, From, the line above their name, the QR code, a scan instruction, and blank space
    to write by hand.
  - The typed message is not printed: it stays a surprise until the code is scanned.
  - Card colours start from the bouquet's own, and the sender can pick other colours.
  - The sign-off before the sender's name ("with love,") can be changed. A long one must not run
    into the QR code.
  - Design: "Single stem" with subtle hints of the garden border in the corners.
  - The sender chooses which flower the card carries.
- A gift card here is a card that accompanies the gift. It carries no money value, code or expiry.
- Links must keep opening; `tests/share.test.ts` guards this.
- The QR code is tuned to scan (see README, "QR code"); a printed code must still scan.

## Brand Commitments

- Existing visual identity in code: Fraunces (serif) and Caveat (handwriting), warm paper
  background, and colours taken from each bouquet.
- Flowers, wrap and note card are drawn in inline SVG; there are no image files.

## Replies (decided 1 Dec 2026)

- A gift made after replies are switched on carries a Reply button. The reply (name and up to 300
  characters) is stored in Supabase, the one exception to "no account, server or upload".
- A sender reads replies in the browser that made the gift. The site's owner reads every reply from
  any browser with one password (decided 2 Dec 2026, replacing a private link). No accounts.
- The owner can change that password in the maker and reset it with a security question (asked for
  over the safer reset through Supabase; three wrong answers lock it for 24 hours).
- Links sent earlier have no Reply button.

## Evidence on Hand

- Nine preset bouquets (`src/bouquet/config.ts`) and the live drawing code (`src/bouquet/`).
- The QR renderer and flower stickers (`src/maker/QrCode.tsx`, `qr.ts`, `stickers.ts`).

## Product Principles

- The surprise is kept until the recipient opens it.
- No account, server or upload; the card is made in the browser.
- The card belongs to the bouquet it opens: same flowers, same colours.
- Scanning reliably outranks decoration.
