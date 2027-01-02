import type { Metadata } from "next"
import { portfolioData } from "@/lib/portfolio-data"

export const SITE_URL = "https://gageminamoto.com"
export const SITE_NAME = portfolioData.name
export const SITE_DESCRIPTION = "Designer building everyday products. Growing Hawai'i's local design community."
export const TWITTER_HANDLE = "@gageminamoto"
export const PERSON_ID = `${SITE_URL}/#person`

export const PUBLIC_PAGES = {
  home: { path: "/", name: "Home", description: SITE_DESCRIPTION },
  about: { path: "/about", name: "Info", description: "Designer based in Hawai'i, focused on building everyday products." },
  writing: { path: "/writing", name: "Notes", description: "Notes by Gage Minamoto." },
  earlyDesign: { path: "/early-design", name: "Early design resources", description: "A short reading list for people new to design." },
  shipped: { path: "/2026", name: "Shipped in 2026", description: "Everything Gage Minamoto shipped in 2026, by project and month." },
} as const

const SHARE_IMAGE = { url: "/share.png", width: 1200, height: 630, alt: "Gage Minamoto, part way through a dithered wipe" }

export function absoluteUrl(path = "/") {
  return new URL(path, SITE_URL).toString()
}

interface PageMetadataOptions {
  title: string
  description?: string
  /** Leave out for the site-wide defaults, which have no address of their own. */
  path?: string
  socialTitle?: string
  /** Set for articles, which bring their own share image. */
  article?: { date: string | null }
}

export function pageMetadata({ title, description, path, socialTitle = title, article }: PageMetadataOptions): Metadata {
  const shared = { title: socialTitle, description, ...(article ? {} : { images: [SHARE_IMAGE] }) }
  const site = { siteName: SITE_NAME, locale: "en_US", url: path }
  return {
    title,
    description,
    ...(path ? { alternates: { canonical: path } } : {}),
    ...(article ? { authors: [{ name: SITE_NAME, url: "/" }] } : {}),
    openGraph: article
      ? { type: "article", ...site, ...shared, publishedTime: article.date ?? undefined, authors: ["/"] }
      : { type: "website", ...site, ...shared },
    twitter: { card: "summary_large_image", ...shared, creator: TWITTER_HANDLE },
  }
}
