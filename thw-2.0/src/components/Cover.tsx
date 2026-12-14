interface CoverProps {
  src?: string;
  alt?: string;
  size?: number;
  rounded?: "sm" | "md" | "full";
}

export function Cover({ src, alt = "", size = 48, rounded = "sm" }: CoverProps) {
  const radius = rounded === "full" ? "rounded-full" : rounded === "md" ? "rounded-xl" : "rounded-lg";
  return (
    <img
      src={src || "./Juice-WRLD.png"}
      alt={alt}
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      className={`${radius} shrink-0 object-cover bg-white/5`}
      style={{ width: size, height: size }}
      onError={(event) => {
        const img = event.currentTarget;
        if (!img.src.endsWith("Juice-WRLD.png")) img.src = "./Juice-WRLD.png";
      }}
    />
  );
}
