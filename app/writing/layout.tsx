import type { Viewport } from "next"
import { NightSkyPage } from "@/components/layouts/night-sky-page"

// Writing sits under the same night sky as the homepage, so the browser chrome matches it.
export const viewport: Viewport = {
  themeColor: "#090d1c",
}

export default function WritingLayout({ children }: { children: React.ReactNode }) {
  return <NightSkyPage>{children}</NightSkyPage>
}
