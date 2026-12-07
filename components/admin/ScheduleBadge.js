import { formatScheduleLabel, isScheduled } from "@/lib/schedule";

export default function ScheduleBadge({ item, className = "" }) {
  if (!isScheduled(item)) return null;
  const label = formatScheduleLabel(item.publishAt);
  return (
    <span
      className={`inline-block max-w-full bg-accent-soft px-2 py-1 text-xs font-semibold break-words text-accent-deep ${className}`}
    >
      Товлогдсон · {label}
    </span>
  );
}
