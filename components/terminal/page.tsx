import type { ReactNode } from "react"
import { portfolioData } from "@/lib/portfolio-data"
import { Arrive } from "./arrive"
import { EmailPrompt } from "./email-prompt"
import { Link } from "./link"
import { SearchButton } from "./terminal"
import { ThemeButton } from "./theme"

interface Crumb {
  label: string
  href?: string
}

interface PageProps {
  /** Where this page sits. The last one without a link is the page's heading. Leave out on the homepage. */
  path?: Crumb[]
  /** Text under the name, inside the header. */
  intro?: ReactNode
  footer?: boolean
  children: ReactNode
}

/** The frame around every page: name, path, theme, search and footer. */
export function Page({ path, intro, footer = true, children }: PageProps) {
  return (
    <main id="main-content">
      <header>
        <div className="top">
          {path ? (
            <nav className="path" aria-label="Breadcrumb">
              <Link href="/">GAGE MINAMOTO</Link>
              {path.map(({ label, href }) => (
                <span key={label}>
                  {" / "}
                  {href ? <Link href={href}>{label}</Link> : <h1>{label}</h1>}
                </span>
              ))}
            </nav>
          ) : (
            <h1>
              <Link href={portfolioData.socials[0].url}>GAGE MINAMOTO</Link>, DESIGNER
            </h1>
          )}
          <div className="actions" data-no-markdown>
            <ThemeButton />
            <SearchButton />
          </div>
        </div>
        {intro}
      </header>
      {children}
      {footer && (
        <footer className="end">
          <EmailPrompt />
          <div className="links mute">
            {portfolioData.socials.map(({ label, url }) => (
              <Link key={label} href={url}>
                {label}
              </Link>
            ))}
          </div>
        </footer>
      )}
      <Arrive />
    </main>
  )
}
