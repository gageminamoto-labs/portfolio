export type Story = {
  id: string
  section: string
  title: string
  summary: string
  standfirst: string
  body: string[]
}

export type Theme = {
  id: string
  name: string
  /** "bars" draws every line of text as a grey bar; "text" shows the words. */
  ink: 'bars' | 'text'
  lead: Story
  briefs: Story[]
  shelf: Story[]
}

const BODY = [
  'Body copy. A paragraph of running text sits here so the measure, the leading and the space between paragraphs can be judged at reading size.',
  'A second paragraph follows the first. It runs a little longer than the one before it, the way real writing does, and wraps over several lines.',
  'A closing paragraph ends the piece. Swap this placeholder for a case study once the layout holds at every width.',
]

function story(id: string, title: string): Story {
  return {
    id,
    section: 'Section',
    title,
    summary: 'Content summary',
    standfirst: 'A short standfirst that says what this piece is about.',
    body: BODY,
  }
}

function wireframe(id: string, name: string, ink: Theme['ink']): Theme {
  return {
    id,
    name,
    ink,
    lead: story('lead', 'Featured item'),
    briefs: Array.from({ length: 8 }, (_, i) => story(`brief-${i + 1}`, `Item ${i + 1}`)),
    shelf: Array.from({ length: 6 }, (_, i) => story(`shelf-${i + 1}`, `Item ${i + 9}`)),
  }
}

export const THEMES: Theme[] = [
  wireframe('blocks', 'Blocks', 'bars'),
  wireframe('words', 'Words', 'text'),
]

export function allStories(theme: Theme): Story[] {
  return [theme.lead, ...theme.briefs, ...theme.shelf]
}
