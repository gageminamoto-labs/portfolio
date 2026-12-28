import { getOptimizedImageUrl } from "@/lib/image-url"
import type { NotionBlock } from "@/lib/notion"

export type ImageBlock = Extract<NotionBlock, { type: "image" }>

const THEME_MARKER = /^\[theme:(light|dark)\]\s*/i
const WIDTHS = [720, 1080, 1440]

const captionOf = (block: ImageBlock) => block.image.caption.map((item) => item.plain_text).join("")

/** A caption starting with [theme:light] or [theme:dark] marks half of a pair. */
export function getImageTheme(block: NotionBlock): "light" | "dark" | null {
  if (block.type !== "image") return null
  return (captionOf(block).match(THEME_MARKER)?.[1].toLowerCase() as "light" | "dark" | undefined) ?? null
}

function Picture({ block, alt, className }: { block: ImageBlock; alt: string; className?: string }) {
  const { image, imageInfo } = block
  const source = image.type === "external" ? image.external.url : image.file.url
  return (
    // The photo is already resized by /api/image, and the wipe needs a plain <img>.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={className}
      src={getOptimizedImageUrl(source, { width: 1440, quality: 80 })}
      srcSet={WIDTHS.map((width) => `${getOptimizedImageUrl(source, { width, quality: 80 })} ${width}w`).join(", ")}
      sizes="(max-width: 768px) calc(100vw - 48px), 612px"
      width={imageInfo?.width ?? 1440}
      height={imageInfo?.height ?? 810}
      alt={alt}
      loading="lazy"
      data-photo={block.id}
      data-full={getOptimizedImageUrl(source, { width: 2400, quality: 90 })}
      data-preview={imageInfo?.preview}
      data-preview-width={imageInfo?.previewWidth}
    />
  )
}

/** A photo that opens larger. With a dark version, the stylesheet shows the one that suits the theme. */
export function Photo({ block, dark }: { block: ImageBlock; dark?: ImageBlock }) {
  const alt = [block, dark]
    .map((image) => (image ? captionOf(image).replace(THEME_MARKER, "").trim() : ""))
    .find(Boolean) ?? ""
  return (
    <button type="button" className="photo" data-zoom aria-label={alt ? `Enlarge image: ${alt}` : "Enlarge image"}>
      <Picture block={block} alt={alt} className={dark && "on-light"} />
      {dark && <Picture block={dark} alt={alt} className="on-dark" />}
    </button>
  )
}
