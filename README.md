# A digital flower bouquet

An animated bouquet gift made in [Remotion](https://www.remotion.dev) (React + TypeScript).
It renders to an MP4, and it also runs as a static web page for GitHub Pages, with a maker page
for designing your own bouquet and sending it as a link. The gift itself has:

- a **Tap to open** cover,
- a music-box tune you can mute,
- a **Breeze** button that sends a gust through the flowers,
- after the 12-second intro the bouquet **keeps swaying** and dropping petals. It never cuts off;
  **Watch again** replays the intro.

Everything is drawn with inline SVG. There are no images or audio files to host. The fonts
(Fraunces and Caveat) load from Google Fonts and fall back to system serif and cursive fonts.

## Run it

```bash
npm install
npm run dev       # the gift page at http://localhost:5173
npm run studio    # Remotion Studio: every preset as its own composition
npm run render    # out/bouquet.mp4 (1080 × 1920, 30 fps, 12 s)
npm run build     # static site in dist/
```

## Make one and send it

Open the site. The main page is the **maker**:

1. Type who it's to, who it's from, and your message (up to 300 characters). You can also change the line above their
   name and the sign-off before yours (left blank, it stays “with love,”).
2. Pick a ready-made mix, a holder (paper wrap, basket, vase, hatbox, hand-tied) and a shape.
3. Add flowers from the picture picker (pick a number to add several at once), remove and
   recolour them. **Drag the dots on the preview** to move a flower, or focus a dot and use the
   arrow keys. **Arrange for me** spaces everything out: blooms fill the middle without piling up,
   greenery goes to the sides and sprays across the top. Each flower also has size, tilt, leaves,
   and (for some) petals and centre colour.
4. Set the ribbon, container and other colours.
5. Tap **Copy gift link** (or **Share…** on a phone) and send it, or print a **Printable card** to
   hand over. **Download QR code** saves just the code, and **Save as image** makes a 1080 × 1920 JPEG of the finished bouquet for a
   story or status.

Your bouquet is saved in this browser as you go (localStorage, nothing is uploaded), so a
refresh doesn't lose it; **Start a new bouquet** clears it (with Undo). To fix a gift you already
sent, open **Fix a gift you already sent** and paste its link: it loads back into the maker.
A sent link can't change, so send the new link it makes.

The whole design is stored inside the link (`?b=…`), so there's no account or database. Anyone
with the link can see the note. Whoever opens it gets the **Tap to open** gift.

Links are packed into a small binary format (`packGift` in `share.ts`), about a quarter of the
length of the old JSON links; a typical gift link is around 230 characters, most of it the
message. Add `&frame=400` to a gift link to open it on a still frame.

### Gifts you've sent

Every gift whose link leaves the maker (copied, shared, QR code, image, or opened) is listed
under **Gifts you've sent**, newest first, with **Copy link**, **Edit** and **Remove**. The list
lives in this browser only (localStorage). It can't tell whether a gift was opened, since there's
no server, and gifts sent before 28 Nov 2026 aren't in it.

### Taking links down

Every link carries a version number, and only the current one (`PACK_VERSION` in `share.ts`)
opens. Older links show **This gift is no longer available**. On 28 Nov 2026 every link made
until then was retired this way: version 1 `?b=` links and the older `?g=…` and
`?to=…&preset=…` forms. To retire every link made so far again, add 1 to `PACK_VERSION`, update
the frozen links in `tests/share.test.ts`, and deploy. A retired link still exists in people's
chats, and its note is still inside the link text; the site just won't show it.

### QR code

The Send section draws a QR code for the link in the bouquet's own colours: round dots fading
from the main flower colour to a deep shade, ringed corner eyes, and a sticker of the bouquet's
leading flower in the middle (`src/maker/QrCode.tsx`, `qr.ts`, `stickers.ts`). **Download QR
code** saves a 1200 × 1500 card with "For <name>" under it.

It's tuned to scan, not just to look nice: error correction level M (higher levels make the code
denser and scanned worse in testing), the lightest dots kept at 4:1 contrast, and the sticker's
colours kept light so a camera can't mistake it for a corner eye. It was checked with the
browser's barcode reader across every preset, 11 flower types × 8 colours, long and short
messages, at sizes from 320 to 1600 px and with blur. Still, scan your own before printing.

### Printable card

Under **Send it**, the card carries one flower of your choice, their name, ruled lines to write on,
your sign-off and the QR code, with small flower clusters in two corners. The typed message is left
off so it stays a surprise. The flower, its colour, the leaf and card colours and the sign-off all
start from your bouquet and can be changed.

**Download card** saves one card as a 300 dpi PNG (`download.ts`); **Print card** lays it out on paper.
Sizes are A6, 5 × 7 in, A5, wallet (85.6 × 54 mm) or custom (54–297 mm), portrait or landscape,
printed one to a page or as many as fit on A4 or Letter with cut marks. In the print window keep
the scale at 100%, or choose **Save as PDF**. Wallet and other small cards make a very fine code,
so scan a printed one before giving it. The code is in `src/card/` (`layout.ts` places everything,
`GiftCard.tsx` draws it, `print.ts` prints it).

## Replies

Whoever opens a gift can press **Reply**; no sign-in. The maker shows replies to gifts made in that
browser (it keeps a random key, gift links carry only a hash of it, and the database checks it).
The site's owner can read **every** reply from any browser with one password, set once in the
Supabase SQL editor:

```sql
select private.set_owner_password('at least four random words');
```

After that, the maker can change it and set a security question that resets a forgotten one. Three
wrong answers stop resets for 24 hours; running the line above again always works and clears the
lock. Anyone who can answer the question can take over the password, so it should be hard to guess.

Anyone with a gift link can reply under any name.

It needs a Supabase project: run `supabase/migrations` against it, then put the project URL and
publishable key in `src/replies/config.ts` (`VITE_SUPABASE_URL` and `VITE_SUPABASE_KEY` override
them). A free Supabase project pauses after about a week of low activity; while paused, replies
fail until it is restored in the dashboard.

## Short links

Gift links carry the whole design (`?b=…`, about 250 characters), which makes a card's QR code dense.
With `supabase/migrations/20261202090000_short_links.sql` applied, the maker also saves the design
under an 11-character id and uses `?s=…` for the link and QR code. Long links keep working forever
(printed cards included), and the maker falls back to them if saving fails or the table is missing.

## Tests

```bash
npm test
```

`tests/card.test.ts` checks that nothing on the printable card overlaps or falls off, at every size.
`tests/share.test.ts` holds real gift links frozen at the time they were made. It checks that
current links still open the same gift and that retired links stay taken down. It runs before
every deploy, so a change that would alter links people already have stops the deploy instead.

## Hosting on GitHub Pages

`.github/workflows/deploy.yml` builds and publishes the site on every push to `main` (repository
**Settings → Pages → Source: GitHub Actions**). `vite.config.ts` uses `base: './'`, so it works under
any repository name.

## Customise

The maker covers most of this without code. To change the defaults (what the maker starts with,
and what an MP4 render shows), edit [`src/bouquet/config.ts`](src/bouquet/config.ts).

### The bouquet

```ts
export const defaultBouquetProps = {
  recipientName: 'Amelia',
  message: 'Happy birthday! …',
  senderName: 'Theo',
  heading: 'a little something for',
  signoff: 'with love,',
  container: 'wrap',     // 'wrap' | 'basket' | 'vase' | 'box' | 'none'
  arrangement: 'dome',   // 'dome' | 'tall' | 'wide' | 'cascade' | 'posy'
  palette: DEFAULT_PALETTE,
  flowers: DEFAULT_FLOWERS,
};
```

| Container | What it is                                                       |
| --------- | ---------------------------------------------------------------- |
| `wrap`    | Kraft paper folds with tissue and a ribbon bow                   |
| `basket`  | Woven basket with a handle; bow on the handle                    |
| `vase`    | Glass vase with water; stems show through the glass              |
| `box`     | Striped hatbox with a ribbon band                                |
| `none`    | A hand-tied posy: stems bound with ribbon                        |

| Arrangement | Shape                                                                |
| ----------- | -------------------------------------------------------------------- |
| `dome`      | Rounded, the classic bouquet                                         |
| `tall`      | Narrow and upright                                                   |
| `wide`      | Low and spreading                                                    |
| `cascade`   | Auto-placed flowers spill over the front of the container            |
| `posy`      | Small and tight                                                      |

Palette keys: `background`, `rose`, `butter`, `sage`, `kraft`, `ink`, `tissue`, `ribbon`, `cream`,
`wicker` (basket), `glass` (vase), `box` (hatbox).

### Each flower

```ts
{ type: 'lily', color: '#FBEFEA', centerColor: 'rose', x: -0.3, y: 0.8, scale: 1.1 }
```

| Field         | Meaning                                                                       |
| ------------- | ----------------------------------------------------------------------------- |
| `type`        | One of the 17 types below                                                     |
| `color`       | A palette key (`'rose'`) or any hex (`'#F2A17E'`). Each type has a default    |
| `centerColor` | Centre / throat colour (daisy, sunflower, cosmos, anemone, lily, ranunculus)  |
| `petals`      | Petal count (daisy, sunflower, cosmos, anemone, lily)                         |
| `leaves`      | Leaves on the stem, 0–3                                                       |
| `stemColor`   | Stem colour                                                                   |
| `x`           | −1 (far left) to 1 (far right)                                                |
| `y`           | 0 (just above the container) to 1 (top). Negative spills over the front       |
| `scale`       | Size multiplier                                                               |
| `tilt`        | Head rotation in degrees                                                      |
| `delay`       | Extra frames before this stem starts growing                                  |

Leave out `x` and `y` and the flower is placed automatically. Stems grow in list order, and lower
flowers are drawn in front.

**Blooms:** `rose`, `tulip`, `daisy`, `ranunculus`, `lily`, `peony`, `sunflower`, `carnation`,
`cosmos`, `hydrangea`, `anemone`.
**Greenery and sprays:** `eucalyptus`, `babysBreath`, `lavender`, `fern`, `forgetMeNot`, `berries`.

**Adding your own type:** add its name to `HeadType` or `FillerType` in
[`src/bouquet/types.ts`](src/bouquet/types.ts) and an entry to `FLOWER_TYPES` in
[`src/bouquet/flowers.ts`](src/bouquet/flowers.ts). A `head` draws a bloom around (0, 0) and uses
`bloom(delay)` for each petal's spring; a `filler` grows along the stem.

### Presets

`PRESETS` in `config.ts` holds ten ready-made compositions (`classic`, `blush`, `sunday`, `lavender`,
`sunflowerBasket`, `lilyVase`, `peonyBox`, `wildflowerPosy`, `blueSkies`, `greenGarden`). Pick one in the maker, use one
in code (`{ ...defaultBouquetProps, ...PRESETS.peonyBox }`), or copy one as the starting point for your own.

## Rendering an MP4 with your text

```bash
npx remotion render src/remotion/index.ts Bouquet out/gift.mp4 \
  --props='{"recipientName":"Sam","senderName":"Alex","container":"basket","message":"You make every day brighter."}'
```

`Bouquet-breeze` shows a gust at 10 s. To put gusts in your own video, pass `"gusts":[300]`
(frame numbers) in `--props`.

## Music

Put an mp3 in `public/` (for example `public/song.mp3`), then create a `.env` file containing
`VITE_AUDIO_SRC=./song.mp3`. Without it, the page plays the built-in music box. The breeze makes a soft
whoosh either way. The MP4 has no audio; add a Remotion `<Audio>` to the composition if you want sound
in the video.

## How it's built

```
src/
  App.tsx                  Routes: the maker, or a gift when the link has one
  Builder.tsx              The maker page: live preview, flower list, colours, Copy link
  Gift.tsx                 Gift page: cover, music, breeze, endless hold
  share.ts                 Packs a design into the link and reads it back safely
  card/                    The printable card: layout, drawing, colours, controls, printing
  maker/                   Pickers, drag handles, QR code, saved draft, Save as image, sent list
  Unavailable.tsx          The page for retired or broken links
tests/share.test.ts        Frozen links that must keep opening
  audio/musicBox.ts        Web Audio music box and breeze whoosh
  remotion/Root.tsx        Compositions (Bouquet, Bouquet-breeze, one per preset)
  bouquet/
    BouquetComposition.tsx Layer order for the whole scene
    Flower.tsx             One stem: stem layer and head layer
    flowers.ts             Flower library, arrangements, layout, sway and breeze bend
    arrange.ts             Arrange for me: size-aware placement
    containers.ts          Basket, vase, hatbox, posy and the bow
    WrappingPaper.tsx      Kraft wrap and tissue
    Container.tsx          Container components
    NoteCard.tsx · card.ts Note card
    Opening.tsx · openingModel.ts  Wax seal, sparkles, heading
    FloatingPetals.tsx · petals.ts Drifting and blown petals
    PaperBackground.tsx    Paper colour, grain and vignette
    timing.ts              Choreography, springs, ambient loop and gusts
    geometry.ts            Colour, path and bezier helpers
    config.ts / types.ts   Defaults, presets and prop types
scripts/canvas/            Bundles the same scene code for the Design canvas preview
```

All motion is computed from `useCurrentFrame()` (with `spring()` and `interpolate()`) plus the list of
gust frames. Nothing uses CSS keyframes, timers or `Math.random`, so every frame renders the same way in
the Studio, the Player and the MP4. Ambient motion repeats exactly every 720 frames, which is why the
hold can loop without a seam. With `prefers-reduced-motion` the sway is gentler, and the page pauses
when its tab is hidden.

`npm run canvas:bundle` rebuilds the scene bundle used by the Design canvas preview
(`out/canvas-scene.js`).

Remotion is free for individuals and small teams. See the [Remotion license](https://www.remotion.dev/license).
