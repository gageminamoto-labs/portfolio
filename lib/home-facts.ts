/**
 * Little facts the homepage footer rotates through, between the live ones
 * (GitHub status, Honolulu time, latest writing, star count…).
 *
 * Add, edit or remove freely. Keep each one short enough for one line on a
 * phone (about 50 characters), and add an `href` to make it a link.
 */
export interface HomeFact {
  text: string
  href?: string
}

export const HOME_FACTS: HomeFact[] = [
  { text: "Pokémon card rule: cute ones only" },
  { text: "Design books owned vs. read: a private number" },
  { text: "Firm belief: food tastes better outside" },
  { text: "Shoots film, then waits a week to see if it worked" },
  { text: "Rolled at least one natural 1 this month, statistically" },
  { text: "Made a Yahtzee app so nobody has to find a pencil", href: "https://yahtzee-score-card.vercel.app/" },
  { text: "Friendly reminder from Posture: sit up straight", href: "https://www.glaze.app/app/posture-s0bCFQ" },
]
