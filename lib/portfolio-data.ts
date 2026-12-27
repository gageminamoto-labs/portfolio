/** Everything on the site that does not come from Notion. */

/** One dotted line: a name on the left, a short detail on the right. */
export interface Entry {
  name: string
  url?: string
  detail: string
  /** Shown in brackets after the name, e.g. "in progress". */
  tag?: string
  /** Shown before the name in lists of work, e.g. "2024-now". */
  years?: string
}

export interface SocialLink {
  label: string
  url: string
}

const UH_ESPORTS_BRAND_GUIDE = "https://www.figma.com/deck/5LuGBEAhIF5lbzO5RgrFvc/2025-UHE-Brand-Guides"

export const portfolioData = {
  name: "Gage Minamoto",
  email: "gageminamoto@gmail.com",
  socials: [
    { label: "twitter", url: "https://x.com/gageminamoto" },
    { label: "github", url: "https://github.com/gageminamoto" },
    { label: "linkedin", url: "https://linkedin.com/in/gageminamoto" },
  ] as SocialLink[],
  /** The links on the right of the footer. GitHub is left to search and the site's metadata. */
  footer: [
    { label: "twitter", url: "https://x.com/gageminamoto" },
    { label: "resume", url: "/resume.pdf" },
    { label: "linkedin", url: "https://linkedin.com/in/gageminamoto" },
  ] as SocialLink[],
  projects: [
    { name: "Mizen", url: "https://mizen.recipes", detail: "calm recipes" },
    { name: "Side Tracked", url: "https://www.negi.studio/side-tracked", detail: "a local makers showcase" },
    { name: "Design Talk Story", url: "https://www.negi.studio/design-talk-story", detail: "coffee & design chats" },
    { name: "Posture", url: "https://www.glaze.app/app/posture-s0bCFQ", detail: "sit up, take a break" },
    { name: "Yahtzee Scorecard", url: "https://yahtzee-score-card.vercel.app/", detail: "weekend project" },
    { name: "Gulp Shooters", detail: "PICO-8 twin-stick shooter", tag: "in progress" },
  ] as Entry[],
  work: [
    { name: "Negi", url: "https://negi.studio/", detail: "tiny design studio", years: "2026-now" },
    { name: "Piʻiku", url: "https://piiku.co/", detail: "local design community", years: "2024-now" },
    { name: "Freelance", url: "https://gageminamoto.com/", detail: "product & brand designer", years: "2024-2026" },
    { name: "NVIDIA", url: "https://www.nvidia.com/", detail: "generative AI analyst", years: "2024-2025" },
    { name: "UH Esports", url: UH_ESPORTS_BRAND_GUIDE, detail: "creative director", years: "2023-2025" },
    { name: "Umi", url: "https://umiapp.co/", detail: "product designer", years: "2024" },
    { name: "Gen.G Esports", url: "https://geng.gg/", detail: "intern", years: "2024" },
    { name: "Servco", url: "https://www.servco.com/", detail: "design intern", years: "2023-2024" },
  ] as Entry[],
  sideProjects: [
    { name: "Gulp Shooters", detail: "PICO-8, in progress" },
    { name: "Gunnar's Trash Trade", url: "https://magethegage.itch.io/gunnars-trash-trade", detail: "PICO-8, made in a day" },
    { name: "UH Esports Branding", url: UH_ESPORTS_BRAND_GUIDE, detail: "visual identity" },
  ] as Entry[],
  speaking: [
    { name: "UXHICon 2026, Case Study Showcase", url: "https://uxhiconference.com", detail: "Oct 2026" },
    { name: "Piʻikū Alumni Panel, Tech but Build it Local", url: "https://luma.com/dkxxm2tz?tk=gAV0PB", detail: "Sep 2026" },
    {
      name: "Cutting Through the AI Noise as a Designer",
      url: "https://www.linkedin.com/posts/piiku-co_hot-take-ai-tools-activity-7449913912835338240-4tUX",
      detail: "Apr 2026",
    },
    { name: "Becoming Impossible to Ignore", detail: "Oct 2025" },
    { name: "UX 101 for UH Mānoa Students", detail: "Sep 2025" },
    { name: "Reel Fluent, HNL Tech Week", url: "https://lu.ma/aljkkoaw", detail: "Sep 2024" },
    { name: "Designing a Path to Success in Esports", detail: "2023-2024" },
    { name: "Esports & Gaming Resume Workshop", detail: "Apr, Oct 2023" },
  ] as Entry[],
  freeTime: [
    { name: "Pokémon cards", url: "https://www.pokemon.com/us/pokemon-tcg", detail: "only the cute ones" },
    { name: "TTRPGs", detail: "rolling dice, telling stories" },
    { name: "PICO-8 games", url: "https://www.lexaloffle.com/pico-8.php", detail: "small games, big constraints" },
    { name: "Analog photography", detail: "slow photos on film" },
    { name: "Design books", detail: "occasionally read" },
    { name: "Camping", detail: "eating outdoors is peak" },
  ] as Entry[],
}
