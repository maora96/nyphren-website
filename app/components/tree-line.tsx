const PATHS = {
  a: "M0 120 L0 70 L40 52 L70 74 L110 30 L150 66 L200 44 L240 80 L300 20 L350 72 L400 50 L440 84 L500 36 L560 76 L620 46 L660 88 L720 28 L780 74 L830 52 L880 86 L940 34 L1000 72 L1050 50 L1100 82 L1160 24 L1220 70 L1270 46 L1320 80 L1380 40 L1440 66 L1440 120 Z",
  b: "M0 120 L0 60 L50 80 L90 36 L140 72 L190 28 L240 70 L290 50 L340 86 L400 30 L450 74 L510 44 L560 82 L620 26 L680 70 L730 48 L790 84 L850 32 L900 72 L960 46 L1010 80 L1070 22 L1130 68 L1180 50 L1240 84 L1300 34 L1360 72 L1440 44 L1440 120 Z",
};

/**
 * Jagged tree-line edge between two sections. `fill` is the colour of the
 * section below, `className` sets the background of the section above.
 */
export default function TreeLine({
  fill,
  variant = "a",
  className = "",
}: {
  fill: string;
  variant?: keyof typeof PATHS;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1440 120"
      preserveAspectRatio="none"
      className={`-mb-px block h-16 w-full md:h-[120px] ${className}`}
    >
      <path d={PATHS[variant]} style={{ fill }} />
    </svg>
  );
}
