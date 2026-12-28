# Gage Minamoto

Personal portfolio site. Designer building everyday products, growing Hawai'i's local design community.

**Live at** [gageminamoto.com](https://gageminamoto.com)

## How it's built

The site started in v0, then moved to GitHub where I use Claude and Conductor to make edits from there on. It runs on Next.js 16 and React 19, set in one font at one size (JetBrains Mono) with plain CSS in `app/globals.css`. The dithered page and photo wipes are drawn on canvas in `lib/terminal/wipe.ts`. Content comes from the Notion API. Deployed on Vercel.
