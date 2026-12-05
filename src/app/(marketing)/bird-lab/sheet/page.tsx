import { Bird, type BirdMood } from "@/components/bird/bird";
import { OriginalLogo, RavenMark } from "@/components/brand/raven-mark";

const MOODS: [BirdMood, string][] = [
  ["idle", "Idle"],
  ["listening", "Listening"],
  ["planning", "Planning"],
  ["negotiating", "Negotiating"],
  ["perched", "Passed"],
  ["spread", "Take-off"],
  ["flying", "Flying"],
  ["alert", "Caught a bug"],
];

/** Compact contact sheet of the poses that matter most for review. */
export default function BirdSheet() {
  return (
    <ul className="mx-auto grid max-w-3xl grid-cols-2 gap-3 px-4 py-6">
      <li className="glass col-span-2 flex items-center justify-center gap-10 rounded-2xl p-6">
        <OriginalLogo size={120} />
        <span className="text-2xl text-muted-foreground">→</span>
        <RavenMark size={200} />
        <RavenMark size={56} />
        <RavenMark size={28} />
      </li>
      {MOODS.map(([m, label]) => (
        <li key={m} className="glass flex flex-col items-center rounded-2xl p-3">
          <Bird mood={m} size={300} perch={m !== "flying" && m !== "spread"} track={false} />
          <p className="text-sm">{label}</p>
        </li>
      ))}
    </ul>
  );
}
