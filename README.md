# Gage Minamoto

Personal portfolio site, being rebuilt from scratch.

**Live at** [gageminamoto.com](https://gageminamoto.com)

## Where it stands

The site is currently one page: a layout engine the portfolio will be built in. It is a single card that reflows through two, three and four columns as it gets wider, filled with placeholder content, with three overlays for checking the work:

- **Grid** (G) draws the columns, gutters and margins.
- **Spacing** (S) measures every gap and padding in the card.
- **Type** (T) lists the type styles in view and highlights where each is used.

Selecting an item opens it in a reader inside the card. The switch in the dock swaps between grey blocks and readable placeholder words.

## How it's built

Next.js 16 and React 19, deployed on Vercel. The engine lives in `components/engine` and is styled with plain CSS and container queries.

```
npm ci
npm run dev
```
