export const author = {
  name: "Э.Үүрийнцолмон (Rey)",
  avatar: "/authors/rey.jpg",
  path: "/authors/rey",
  facebook: "https://www.facebook.com/aawdaa.xairtai.oxin",
  instagram: "https://www.instagram.com/jomo_rey/",
  bio: "Э.Үүрийнцолмон нь Bers.mn сайтын үүсгэн байгуулагч. Сэтгүүлч мэргэжилтэй, салбартаа 5 дахь жилдээ ажиллаж байна. iToim.mn, Eguur.mn сайтуудад нийгэм, эдийн засгийн сэтгүүлчээр ажиллаж байсан. Мөн Evendow Consulting LLC-д цагаачлалын сэтгүүлчээр ажилладаг. АНУ-ын Денвер хотод амьдардаг.",
};

export function formatPublishedLabel(dateStr) {
  if (!dateStr) return "";

  const day = String(dateStr).slice(0, 10);
  const dotted = day.includes("-") ? day.replaceAll("-", ".") : day;
  const published = new Date(`${day}T12:00:00`);
  if (Number.isNaN(published.getTime())) return `Нийтэлсэн ${dotted}`;

  const diffMs = Date.now() - published.getTime();
  if (diffMs < 0) return `Нийтэлсэн ${dotted}`;

  const minutes = Math.floor(diffMs / 60000);
  const hours = Math.floor(diffMs / 3600000);
  const days = Math.floor(hours / 24);

  if (days > 30) return `Нийтэлсэн ${dotted}`;
  if (days >= 1) return `Нийтэлсэн ${days} өдрийн өмнө`;
  if (hours >= 1) return `Нийтэлсэн ${hours} цагийн өмнө`;
  return `Нийтэлсэн ${Math.max(1, minutes)} минутын өмнө`;
}
