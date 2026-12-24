type FireflyPosition = { top: string; left: string; delay?: string };

const DEFAULT_POSITIONS: FireflyPosition[] = [
  { top: "30%", left: "14%" },
  { top: "46%", left: "24%", delay: "-2s" },
  { top: "22%", left: "70%", delay: "-4s" },
  { top: "52%", left: "82%", delay: "-1s" },
  { top: "62%", left: "58%", delay: "-5s" },
  { top: "38%", left: "44%", delay: "-3s" },
];

export default function Fireflies({
  positions = DEFAULT_POSITIONS,
}: {
  positions?: FireflyPosition[];
}) {
  return (
    <>
      {positions.map((p, i) => (
        <span
          key={i}
          aria-hidden="true"
          className="firefly"
          style={{ top: p.top, left: p.left, animationDelay: p.delay }}
        />
      ))}
    </>
  );
}
