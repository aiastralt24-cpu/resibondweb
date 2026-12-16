import Image, { type ImageProps } from "next/image";
import { getSiteImageAlt } from "@/lib/site-image-alt";

export async function SiteImage({ src, alt, ...props }: Omit<ImageProps, "src" | "alt"> & { src: string; alt: string }) {
  const finalAlt = await getSiteImageAlt(src, alt);
  return <Image src={src} alt={finalAlt} {...props} />;
}
