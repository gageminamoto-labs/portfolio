export type EarlyDesignResource = {
  id?: string
  title: string
  url?: string
  note?: string
}

export const earlyDesignResources: EarlyDesignResource[] = [
  {
    title: "Interface Craft",
    url: "https://interfacecraft.dev/",
    note: "There’s a level of craft all designers should strive for, and this course shares practical lessons on how to get there.",
  },
  {
    title: "Design of Everyday Things",
    url: "https://dn790006.ca.archive.org/0/items/pdfy-9Bb1XUCNFvb5HrMP/Design%20of%20Everyday%20Things_text.pdf",
    note: "The go-to book for designers and a good overview of the field as a whole.",
  },
  {
    title: "Linear Method – Practices for building",
    url: "https://linear.app/method",
    note: "I believe Linear has innovated on a simple but hard-to-master approach to building great products.",
  },
  {
    title: "Family Values",
    url: "https://benji.org/family-values",
    note: "Learn Benji's and his team's design principles for creating a wonderful experience.",
  },
  {
    title: "Output isn't design",
    url: "https://linear.app/now/output-isn-t-design",
    note: "I revisit this regularly as a reminder of where a designer's value lies, which matters even more as output becomes more democratized.",
  },
  {
    title: "Animating in public",
    url: "https://emilkowal.ski/ui/animating-in-public",
    note: "Like we shared in our talk, Impossible to Ignore, many of the opportunities I've gotten came from being curious and sharing that passion with others.",
  },
  {
    title: "Developing taste",
    url: "https://emilkowal.ski/ui/developing-taste",
  },
  {
    title: "Design is a Search",
    url: "https://x.com/karrisaarinen/status/1999730838280503775",
  },
  {
    title: "Novelty",
    url: "https://rauno.me/craft/novelty",
  },
  {
    title: "How to Do Great Work",
    url: "https://paulgraham.com/greatwork.html",
  },
  {
    title: "Ira Glass on Taste",
    url: "https://x.com/emilkowalski/status/1765004718131068971",
  },
  {
    title: "Train Your Judgement",
    url: "https://emilkowal.ski/ui/train-your-judgement",
  },
  {
    title: "Skills for Designers and Engineers",
    url: "https://github.com/emilkowalski/skills",
  },
  {
    title: "Why is quality so rare?",
    url: "https://linear.app/now/why-is-quality-so-rare",
  },
  {
    title: "The types of portfolios that get designers hired",
    url: "https://www.youtube.com/watch?v=0pfidFgk7G8",
  },
  {
    title: "Agenti-quette",
    url: "https://www.agentiquette.dev/",
  },
  {
    title: "Design Engineering Nights by Granoola",
    url: "https://youtube.com/playlist?list=PL4tqAmtnUMjO4EmmwJ-D2edgLardYJrvv",
  },
]

/** Notion URL fields may omit the scheme (e.g. gageminamoto.com). */
export function normalizeExternalUrl(
  url: string | undefined | null,
): string | undefined {
  if (!url) return undefined
  const trimmed = url.trim()
  if (!trimmed) return undefined

  const withScheme = /^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed)
    ? trimmed
    : `https://${trimmed}`

  try {
    const parsed = new URL(withScheme)
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return undefined
    }
    return parsed.href
  } catch {
    return undefined
  }
}

export function getResourceHost(url: string): string {
  try {
    const normalized = normalizeExternalUrl(url) ?? url
    return new URL(normalized).hostname.replace(/^www\./, "")
  } catch {
    return url
      .replace(/^https?:\/\//, "")
      .replace(/^www\./, "")
      .replace(/\/$/, "")
      .split("/")[0]
  }
}
