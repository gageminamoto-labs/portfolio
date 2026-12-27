import "server-only"

import sharp from "sharp"
import { isAllowedImageUrl } from "./image-url"

export interface ImageInfo {
  width: number
  height: number
  /** A tiny copy, as raw RGB in base64. It colors the dots shown before the photo arrives. */
  preview: string
  previewWidth: number
}

const PREVIEW_WIDTH = 20

/** Throws when the image can't be read, so a failure is never cached. */
export async function readImageInfo(src: string): Promise<ImageInfo> {
  if (!URL.canParse(src) || !isAllowedImageUrl(new URL(src))) throw new Error("Image host not allowed")

  const response = await fetch(src, { cache: "no-store", signal: AbortSignal.timeout(10_000) })
  if (!response.ok) throw new Error(`Image request returned ${response.status}`)

  const image = sharp(Buffer.from(await response.arrayBuffer()))
  // autoOrient swaps the sides of photos stored on their side.
  const { width, height } = (await image.metadata()).autoOrient
  const { data, info } = await image
    .autoOrient()
    .resize({ width: PREVIEW_WIDTH, height: Math.max(1, Math.round((PREVIEW_WIDTH * height) / width)), fit: "fill" })
    .flatten({ background: "#ffffff" })
    .toColorspace("srgb")
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })

  return { width, height, preview: data.toString("base64"), previewWidth: info.width }
}
