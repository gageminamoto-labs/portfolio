"use client"

import Link from "next/link"
import { motion, useReducedMotion } from "framer-motion"
import { NightSkyHeader } from "@/components/layouts/night-sky-header"
import { fadeUp, noMotion, stagger } from "@/lib/animations"
import { FLUID_TYPE, PAGE_PADDING_BOTTOM, PAGE_PADDING_TOP, PAGE_PADDING_X } from "@/lib/night-sky"

export function ArticleUnavailable({ timedOut = false }: { timedOut?: boolean }) {
  const shouldReduceMotion = useReducedMotion()
  const item = shouldReduceMotion ? noMotion : fadeUp

  return (
    <motion.main
      id="main-content"
      className={`${FLUID_TYPE} ${PAGE_PADDING_X} ${PAGE_PADDING_TOP} ${PAGE_PADDING_BOTTOM} flex min-h-svh flex-col gap-[3em]`}
      variants={shouldReduceMotion ? undefined : stagger}
      initial="hidden"
      animate="show"
    >
      <motion.div variants={item}>
        <NightSkyHeader />
      </motion.div>
      <motion.div variants={item} className="mx-auto w-full max-w-[36rem]">
        <h1 className="text-[1.5em] font-semibold leading-[1.2] tracking-tight">
          {timedOut ? "Article is taking too long to load" : "Article unavailable"}
        </h1>
        <p className="mt-4 text-base text-muted-foreground">
          {timedOut
            ? "Please try again in a moment."
            : "The article could not be loaded. Please try again shortly."}
        </p>
        <Link href="/writing" className="mt-6 inline-block text-base font-semibold text-white underline decoration-transparent decoration-1 underline-offset-[0.2em] transition-[text-decoration-color] duration-150 ease-out hover:decoration-white/50">
          Back to writing
        </Link>
      </motion.div>
    </motion.main>
  )
}
