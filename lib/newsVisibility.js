export function isDraftArticle(item) {
  if (!item || typeof item !== "object") return false;
  if (item.status === "draft") return true;
  if (item.status === "published") return false;
  return item.published === false;
}

export function articleHasVisibilityField(item) {
  if (!item || typeof item !== "object") return false;
  if (item.status === "draft" || item.status === "published") return true;
  return typeof item.published === "boolean";
}

export function signalsDraftApi(json) {
  const filter = json?.meta?.statusFilter;
  if (filter === "draft" || filter === "published") return true;
  const items = Array.isArray(json?.data) ? json.data : [];
  return items.some(articleHasVisibilityField);
}

export function withoutDrafts(items) {
  return (Array.isArray(items) ? items : []).filter((item) => !isDraftArticle(item));
}

export function onlyDrafts(items) {
  return (Array.isArray(items) ? items : []).filter((item) => isDraftArticle(item));
}
