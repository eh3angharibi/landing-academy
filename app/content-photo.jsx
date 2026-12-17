import Image from "next/image";
import { assetPath } from "./asset-path";

export function ContentPhoto({ item, sizes, eager = false }) {
  if (!item.image) return null;
  return (
    <Image
      src={assetPath(item.image)}
      alt={item.alt ?? ""}
      fill
      sizes={sizes}
      loading={eager ? "eager" : "lazy"}
      className="object-cover"
      style={{ objectPosition: item.objectPosition }}
    />
  );
}
