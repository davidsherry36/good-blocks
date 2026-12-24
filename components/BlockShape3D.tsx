import { shadeHex, type BlockShape } from "@/lib/shapes";

function shapePaths(shape: string): { top: string; left: string; right: string; extra?: string } {
  switch (shape as BlockShape) {
    case "arch":
      return {
        top: "M18 22c0-10 8-16 22-16s22 6 22 16v6H18z",
        left: "M18 28v28c0 6 6 10 14 10h8V38H18z",
        right: "M62 28v28c0 6-6 10-14 10h-8V38h22z",
        extra: "M32 38h16v28H32z",
      };
    case "cylinder":
      return {
        top: "M22 24c0-7 8-12 18-12s18 5 18 12-8 12-18 12-18-5-18-12z",
        left: "M22 24v28c0 7 8 12 18 12V36c-10 0-18-5-18-12z",
        right: "M58 24v28c0 7-8 12-18 12V36c10 0 18-5 18-12z",
      };
    case "dome":
      return {
        top: "M16 40c0-16 11-28 24-28s24 12 24 28H16z",
        left: "M16 40v14c0 8 10 14 24 14V40H16z",
        right: "M64 40v14c0 8-10 14-24 14V40h24z",
      };
    case "bridge":
      return {
        top: "M12 30h56v10H12z",
        left: "M12 40h12v22H12zM56 40h12v22H56z",
        right: "M24 40h32v8H24z",
        extra: "M28 48c0 8 5 14 12 14s12-6 12-14",
      };
    case "step":
      return {
        top: "M14 46h24V30h28v16H14z",
        left: "M14 46v16h24V46H14zM38 30v16h28V30H38z",
        right: "M38 46h28v16H38z",
      };
    case "prism":
      return {
        top: "M40 10 66 28 40 40 14 28z",
        left: "M14 28v26l26 14V40L14 28z",
        right: "M66 28v26L40 68V40l26-12z",
      };
    case "capsule":
      return {
        top: "M24 28c0-8 7-14 16-14s16 6 16 14v4H24z",
        left: "M24 32v20c0 8 7 14 16 14V32H24z",
        right: "M56 32v20c0 8-7 14-16 14V32h16z",
      };
    case "l-block":
      return {
        top: "M16 22h22v18h26v16H16z",
        left: "M16 38v24h22V38H16z",
        right: "M38 40h26v22H38z",
      };
    case "wedge":
      return {
        top: "M14 50 40 16l26 18-26 16z",
        left: "M14 50v12l26 12V50L14 50z",
        right: "M66 34v28L40 74V50l26-16z",
      };
    case "monolith":
      return {
        top: "M28 12h24l8 10H20z",
        left: "M20 22h20v46H20z",
        right: "M40 22h20v46H40z",
      };
    case "double-block":
      return {
        top: "M12 28h26v12H12zM42 22h26v12H42z",
        left: "M12 40h26v22H12zM42 34h26v28H42z",
        right: "M38 28h4v34h-4zM68 22h4v40h-4z",
      };
    case "cube":
    default:
      return {
        top: "M40 12 66 26 40 40 14 26z",
        left: "M14 26v28l26 14V40L14 26z",
        right: "M66 26v28L40 68V40l26-14z",
      };
  }
}

export function BlockShape3D({
  shape,
  color,
  size = 48,
  building = false,
}: {
  shape: string;
  color: string;
  size?: number;
  building?: boolean;
}) {
  const paths = shapePaths(shape);
  const top = shadeHex(color, 28);
  const left = shadeHex(color, -8);
  const right = shadeHex(color, -28);
  const cut = shadeHex(color, -42);

  return (
    <svg
      className={`block-shape${building ? " building" : ""}`}
      width={size}
      height={size}
      viewBox="0 0 80 80"
      aria-hidden="true"
    >
      <ellipse cx="40" cy="72" rx="22" ry="4" fill="rgba(28,25,23,0.08)" />
      <g fill={left}>
        <path d={paths.left} />
      </g>
      <g fill={right}>
        <path d={paths.right} />
      </g>
      <g fill={top}>
        <path d={paths.top} />
      </g>
      {paths.extra ? <path d={paths.extra} fill={shape === "arch" || shape === "bridge" ? cut : right} /> : null}
    </svg>
  );
}
