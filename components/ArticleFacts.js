import { formatReadTime, formatRelativeTime } from "@/lib/articleMeta";

export default function ArticleFacts({ news, lead = false }) {
  const time = formatRelativeTime(news);
  const read = formatReadTime(news);
  const items = [];

  if (time) items.push({ key: "time", text: time });
  if (read) items.push({ key: "read", text: read });
  if (items.length === 0) return null;

  return (
    <span className="inline-flex max-w-full flex-wrap items-center gap-x-1.5 gap-y-0.5">
      {items.map((item, index) => (
        <span
          key={item.key}
          className="inline-flex items-center gap-1.5 whitespace-nowrap"
        >
          {(lead || index > 0) && <span aria-hidden="true">·</span>}
          <span>{item.text}</span>
        </span>
      ))}
    </span>
  );
}
