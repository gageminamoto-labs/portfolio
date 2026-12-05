/* Shared sizing for the night-sky pages (the homepage and writing).
 * Designed at 1920×1080 with 24px type. Everything is sized in em off one
 * fluid font size, so pages keep those proportions: 24px on large screens,
 * easing down to 17px on phones. */
export const FLUID_TYPE = "text-[clamp(17px,calc(6px+0.9375vw),24px)]"

/** Page edges, in em off FLUID_TYPE, clear of notches and home indicators. */
export const PAGE_PADDING_X = "px-[max(1.5em,min(3em,4vw))]"
export const PAGE_PADDING_TOP = "pt-[max(2em,calc(env(safe-area-inset-top)+1.5em),min(3em,4vw))]"
export const PAGE_PADDING_BOTTOM = "pb-[max(2em,calc(env(safe-area-inset-bottom)+1.5em),min(3em,4vw))]"
