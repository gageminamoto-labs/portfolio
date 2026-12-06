import { NextResponse } from "next/server"
import { countVisit, readVisits } from "@/lib/visits"

export const dynamic = "force-dynamic"

// Only the live site adds to the count, so previews and local runs don't inflate it.
const counts = process.env.VERCEL_ENV === "production"

/** GET: the total. POST: count this visit (once per browser session) and return the new total. */
export async function GET() {
  return NextResponse.json({ visits: await readVisits() })
}

export async function POST() {
  return NextResponse.json({ visits: await (counts ? countVisit() : readVisits()) })
}
