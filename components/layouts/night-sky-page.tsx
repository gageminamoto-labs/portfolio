import { Starfield } from "@/components/home/starfield"

/* The homepage's night sky behind a page that scrolls: the navy gradient and
 * starfield stay fixed while the content moves over them. data-night-sky-page
 * switches the site's colour tokens to the night palette (see globals.css),
 * so shared components such as the article blocks follow along, and `dark`
 * turns on their dark: styles whatever the visitor's theme setting. */
export function NightSkyPage({ children }: { children: React.ReactNode }) {
  return (
    <div data-night-sky-page className="dark relative isolate z-10 min-h-svh font-display text-foreground">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 bg-gradient-to-b from-[#090d1c] to-[#111e4e]">
        <Starfield />
        <div className="absolute inset-0 bg-[linear-gradient(to_bottom,#0a0e1e_0%,rgba(10,14,30,0.3)_30.6%,rgba(10,14,30,0)_61.2%)]" />
      </div>
      {children}
    </div>
  )
}
