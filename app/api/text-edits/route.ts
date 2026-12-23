import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

/*
 * Development only: writes text edited on the page into the source, so it
 * becomes the site's text. The edits are kept by text id in text-edits.json,
 * which content.ts applies over its datasets.
 */

const FILE = path.join(process.cwd(), 'components/engine/text-edits.json')

export async function POST(request: Request) {
  if (process.env.NODE_ENV !== 'development') return new Response('Not found', { status: 404 })

  const body: unknown = await request.json().catch(() => null)
  const edits = (body as { edits?: unknown } | null)?.edits
  if (!edits || typeof edits !== 'object' || Array.isArray(edits)) {
    return Response.json({ error: 'Send { edits: { [textId]: string } }.' }, { status: 400 })
  }
  for (const [id, value] of Object.entries(edits)) {
    if (typeof value !== 'string' || !id) {
      return Response.json({ error: `The edit for "${id}" isn't text.` }, { status: 400 })
    }
  }

  const current = JSON.parse(await readFile(FILE, 'utf8')) as Record<string, string>
  const next = { ...current, ...(edits as Record<string, string>) }
  const sorted = Object.fromEntries(Object.entries(next).sort(([a], [b]) => a.localeCompare(b)))
  await writeFile(FILE, `${JSON.stringify(sorted, null, 2)}\n`)

  return Response.json({ applied: Object.keys(edits).length })
}
