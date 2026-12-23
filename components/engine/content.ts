import TEXT_EDITS from './text-edits.json'

export type Story = {
  id: string
  section: string
  title: string
  /** Empty when the story has none. */
  summary: string
  standfirst: string
  body: string[]
}

/** What the card shows: a lead story, a list beside it and a row below. */
export type Content = {
  lead: Story | null
  briefs: Story[]
  shelf: Story[]
}

/** How the card draws its text. */
export type Theme = {
  id: string
  name: string
  /** "bars" draws every line of text as a grey bar; "text" shows the words. */
  ink: 'bars' | 'text'
}

export const THEMES: Theme[] = [
  { id: 'wireframe', name: 'Wireframe', ink: 'bars' },
  { id: 'text', name: 'Text', ink: 'text' },
]

/* Demo ------------------------------------------------------------------ */

const BODY = [
  'Body copy. A paragraph of running text sits here so the measure, the leading and the space between paragraphs can be judged at reading size.',
  'A second paragraph follows the first. It runs a little longer than the one before it, the way real writing does, and wraps over several lines.',
  'A closing paragraph ends the piece. Swap this placeholder for a case study once the layout holds at every width.',
]

function story(id: string, title: string, overrides: Partial<Story> = {}): Story {
  return {
    id,
    section: 'Section',
    title,
    summary: 'Content summary',
    standfirst: 'A short standfirst that says what this piece is about.',
    body: BODY,
    ...overrides,
  }
}

const demo: Content = {
  lead: story('lead', 'Featured item'),
  briefs: Array.from({ length: 8 }, (_, i) => story(`brief-${i + 1}`, `Item ${i + 1}`)),
  shelf: Array.from({ length: 6 }, (_, i) => story(`shelf-${i + 1}`, `Item ${i + 9}`)),
}

/* Worst case -------------------------------------------------------------
 * Realistic values a portfolio entry can carry, spread across the first rows
 * so each kind of failure is on screen at once. No limits exist yet on any
 * field, so long values are long-but-believable rather than a schema maximum.
 */

const LONG_BODY = [
  'We spent the first six weeks shadowing permit clerks at the Kapolei and Hilo offices, and what we found was that most applications stalled not on the review itself but on a single missing attachment that nobody flagged until the forty-fifth day.',
  'The redesign moved every requirement to the start of the form. Read the full write-up at https://www.hawaii.gov/dot/highways/permits/contractor-onboarding-research-findings-2026-final-v3.pdf for the interview notes.',
  'Ninety days after launch, the median time to approval had dropped from 46 days to 11.',
]

const worst: Content = {
  lead: story('lead', "Rebuilding the Hawaiʻi Department of Transportation's permit portal for 40,000 contractors", {
    section: 'Service design & public-sector infrastructure',
    summary:
      'How a two-person team replaced a 1998 PDF workflow with a guided application that cut median approval time from 46 days to 11, without changing a single regulation.',
    standfirst:
      'A two-person team, a 1998 PDF workflow, and the question of why most permit applications stalled on day forty-five.',
    body: LONG_BODY,
  }),
  briefs: [
    story('brief-1', 'Jo', { section: 'Type', summary: 'A one-weekend typeface.' }),
    story('brief-2', 'Negi Studio — brand identity, website and design system for a Honolulu design collective', {
      section: 'Brand',
      summary: 'Identity, site and component library, delivered over eleven months with a rotating team of five.',
    }),
    story('brief-3', 'Menu for Ōkuu Kitchen', { section: 'Product', summary: '' }),
    story('brief-4', 'Onboarding flow redesign (v2)', {
      section: 'Research',
      summary: 'bartholomew.fitzgerald@northwind-industries-holdings.example.com asked for this one.',
    }),
    story('brief-5', 'Wayfinding', { section: 'Signage & environmental graphics for transit', summary: 'Kalihi–Pālama' }),
    story('brief-6', 'Mobile banking app for Hawaiian Electric Federal Credit Union members', {
      section: 'Product',
      summary: 'Checking, savings and bill pay, rebuilt for 1,284 beta testers.',
    }),
    story('brief-7', 'Untitled', { section: '', summary: '' }),
    story('brief-8', 'Icon set', { section: 'Illustration', summary: '312 icons, 3 sizes, 2 weights.' }),
  ],
  shelf: [
    story('shelf-1', 'Pop-up shop for a local surf brand during the Vans Triple Crown of Surfing on the North Shore', {
      section: 'Retail',
      summary: 'Six weeks from brief to opening day, built and struck in a single weekend.',
    }),
    story('shelf-2', 'UI', { section: 'Writing', summary: '' }),
    story('shelf-3', 'A field guide to designing forms that people actually finish, with examples from twelve state agencies', {
      section: 'Writing & talks',
      summary: 'Given at Hawaiʻi Design Week 2025 and rewritten for the web.',
    }),
    story('shelf-4', 'Ōhiʻa', { section: 'Photography', summary: 'Pu‘u ‘Ō‘ō trail, after the 2018 eruption.' }),
    story('shelf-5', 'Dashboard', { section: 'Product', summary: 'Internal tool for a logistics company with depots on O‘ahu, Maui and Kauaʻi.' }),
    story('shelf-6', 'Annual report 2025', { section: 'Print', summary: '64 pages.' }),
  ],
}

/* Edges ----------------------------------------------------------------- */

const empty: Content = { lead: null, briefs: [], shelf: [] }

const one: Content = { lead: story('lead', 'Featured item'), briefs: [], shelf: [] }

const many: Content = {
  lead: story('lead', 'Featured item'),
  briefs: Array.from({ length: 240 }, (_, i) => story(`brief-${i + 1}`, `Item ${(i + 1).toLocaleString('en-US')}`)),
  shelf: Array.from({ length: 120 }, (_, i) => story(`shelf-${i + 1}`, `Item ${(i + 241).toLocaleString('en-US')}`)),
}

export type DatasetId = 'demo' | 'worst' | 'empty' | 'one' | 'many'

/** Text edited on the page and applied to the source, by text id. */
const edits: Record<string, string> = TEXT_EDITS

function edited(s: Story): Story {
  const pick = (field: string, value: string) => edits[`${s.id}:${field}`] ?? value
  return {
    ...s,
    section: pick('section', s.section),
    title: pick('title', s.title),
    summary: pick('summary', s.summary),
    standfirst: pick('standfirst', s.standfirst),
    body: s.body.map((p, i) => pick(`body:${i}`, p)),
  }
}

/** Story ids carry their dataset, so text edited in one dataset stays there. */
function scoped(id: DatasetId, content: Content): Content {
  const scope = (s: Story): Story => edited({ ...s, id: `${id}:${s.id}` })
  return { lead: content.lead && scope(content.lead), briefs: content.briefs.map(scope), shelf: content.shelf.map(scope) }
}

export const DATASETS: { id: DatasetId; name: string; content: Content }[] = [
  { id: 'demo', name: 'Demo', content: scoped('demo', demo) },
  { id: 'worst', name: 'Worst case', content: scoped('worst', worst) },
  { id: 'empty', name: 'Empty', content: scoped('empty', empty) },
  { id: 'one', name: 'One', content: scoped('one', one) },
  { id: 'many', name: 'Many', content: scoped('many', many) },
]

export function allStories(content: Content): Story[] {
  return [...(content.lead ? [content.lead] : []), ...content.briefs, ...content.shelf]
}
