import {
  isDraftArticle,
  onlyDrafts,
  signalsDraftApi,
  withoutDrafts,
} from "./newsVisibility.js";
import { filterPublicNews, isScheduled } from "./schedule.js";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
const TOKEN_KEY = "bers_admin_token";
const TOKEN_MAX_AGE = 60 * 60 * 24 * 7;
const DRAFT_UNSUPPORTED_MESSAGE =
  "Сервер ноорог хадгалахгүй байна. Мэдээ нийтлэгдсэнгүй.";

export function getToken() {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

function writeTokenCookie(token) {
  if (typeof document === "undefined") return;
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  if (token) {
    document.cookie = `${TOKEN_KEY}=${encodeURIComponent(token)}; Path=/; Max-Age=${TOKEN_MAX_AGE}; SameSite=Lax${secure}`;
  } else {
    document.cookie = `${TOKEN_KEY}=; Path=/; Max-Age=0; SameSite=Lax${secure}`;
  }
}

export function setToken(token) {
  if (typeof window === "undefined") return;
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
  writeTokenCookie(token);
}

async function request(path, options = {}) {
  const {
    raw = false,
    auth,
    revalidate,
    token: explicitToken,
    headers: extraHeaders,
    ...fetchOptions
  } = options;
  const headers = {
    ...(fetchOptions.body instanceof FormData
      ? {}
      : { "Content-Type": "application/json" }),
    ...(extraHeaders || {}),
  };

  const token =
    typeof explicitToken === "string"
      ? explicitToken
      : auth === false
        ? null
        : getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_URL}${path}`, {
    ...fetchOptions,
    headers,
    ...(typeof revalidate === "number"
      ? { next: { revalidate } }
      : { cache: "no-store" }),
  });

  let json = null;
  try {
    json = await res.json();
  } catch {
    json = null;
  }

  if (!res.ok) {
    const message = json?.error || `${res.status} ${res.statusText}`;
    const error = new Error(message);
    error.status = res.status;
    throw error;
  }

  if (raw) return json;
  return json?.data ?? null;
}

let draftSupportPromise = null;

async function detectDraftSupport() {
  const draftJson = await request("/api/news?status=draft&limit=1", { raw: true });
  if (signalsDraftApi(draftJson)) return true;
  const draftItems = Array.isArray(draftJson?.data) ? draftJson.data : [];
  if (draftItems.length > 0) return false;

  const publishedJson = await request("/api/news?limit=1", {
    raw: true,
    auth: false,
  });
  return signalsDraftApi(publishedJson);
}

export function serverDraftsSupported() {
  if (!draftSupportPromise) {
    draftSupportPromise = detectDraftSupport().catch((err) => {
      draftSupportPromise = null;
      throw err;
    });
  }
  return draftSupportPromise;
}

export async function getNewsList({
  category,
  limit,
  status,
  revalidate,
  includeScheduled = false,
} = {}) {
  const params = new URLSearchParams();
  if (category) params.set("category", category);
  if (limit) params.set("limit", String(limit));
  if (status) params.set("status", status);
  if (includeScheduled) params.set("includeScheduled", "1");
  const qs = params.toString();
  const wantsDrafts = status === "draft";
  const data = await request(`/api/news${qs ? `?${qs}` : ""}`, {
    auth: wantsDrafts || includeScheduled ? undefined : false,
    revalidate,
  });
  const rows = wantsDrafts ? onlyDrafts(data) : withoutDrafts(data);
  if (includeScheduled || wantsDrafts) return rows;
  return filterPublicNews(rows);
}

export async function getNewsBySlug(slug, { includeDrafts = false, token } = {}) {
  const staff = includeDrafts || typeof token === "string";
  let data;
  try {
    data = await request(`/api/news/${encodeURIComponent(slug)}`, {
      auth: staff && typeof token !== "string" ? undefined : false,
      ...(typeof token === "string" ? { token } : {}),
    });
  } catch (err) {
    if (!includeDrafts && typeof token === "string" && (err.status === 401 || err.status === 403)) {
      return getNewsBySlug(slug);
    }
    throw err;
  }
  if (!data) return data;
  if (!includeDrafts && isDraftArticle(data)) return null;
  if (!staff && isScheduled(data)) return null;
  return data;
}

export async function getPopularNews(limit = 5) {
  const data = await request(`/api/news/popular?limit=${limit}`, { auth: false });
  return filterPublicNews(withoutDrafts(data));
}

function assertDraftPayload(values) {
  if (!String(values?.title || "").trim()) {
    throw new Error("Ноорог хадгалахын тулд гарчиг оруулна уу.");
  }
  if (!String(values?.slug || "").trim()) {
    throw new Error("Ноорог хадгалахын тулд slug оруулна уу.");
  }
  if (!String(values?.categorySlug || "").trim()) {
    throw new Error("Ноорог хадгалахын тулд ангилал сонгоно уу.");
  }
}

export async function saveNewsDraft(values, { existingSlug = "", previous = null } = {}) {
  assertDraftPayload(values);
  const supported = await serverDraftsSupported();
  if (!supported) {
    throw new Error(DRAFT_UNSUPPORTED_MESSAGE);
  }

  const body = { ...values, status: "draft", published: false };
  const saved = existingSlug
    ? await updateNews(existingSlug, body)
    : await createNews(body);

  if (isDraftArticle(saved)) return saved;

  draftSupportPromise = Promise.resolve(false);
  let leakedSlug = "";
  if (!existingSlug && saved?.slug) {
    try {
      await deleteNews(saved.slug);
    } catch {
      leakedSlug = saved.slug;
    }
  } else if (existingSlug && previous && !isDraftArticle(previous)) {
    try {
      await updateNews(existingSlug, {
        slug: previous.slug,
        categorySlug: previous.categorySlug,
        title: previous.title,
        summary: previous.summary || "",
        keyPoints: previous.keyPoints || "",
        content: previous.content || "",
        image: previous.image || "",
        date: previous.date,
        publishAt: previous.publishAt ?? null,
        status: "published",
        published: true,
      });
    } catch {
      leakedSlug = existingSlug;
    }
  }

  throw new Error(
    leakedSlug
      ? "Сервер ноорог хадгалсангүй. Нийтлэгдсэн мэдээг шалгаад шаардлагатай бол устгана уу."
      : DRAFT_UNSUPPORTED_MESSAGE
  );
}

export async function createNews(body) {
  return request("/api/news", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function updateNews(slug, body) {
  return request(`/api/news/${encodeURIComponent(slug)}`, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

export async function deleteNews(slug) {
  return request(`/api/news/${encodeURIComponent(slug)}`, {
    method: "DELETE",
  });
}

// Pin window only. Article text, date, and image stay on the content routes.
export async function setNewsFeature(slug, { featuredUntil = null, featuredAt = null } = {}) {
  return request(`/api/news/${encodeURIComponent(slug)}/feature`, {
    method: "PUT",
    body: JSON.stringify({ featuredUntil, featuredAt }),
  });
}

export async function uploadImage(file) {
  const formData = new FormData();
  formData.append("file", file);
  return request("/api/upload", {
    method: "POST",
    body: formData,
  });
}

export async function login(email, password) {
  return request("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
    auth: false,
  });
}

export async function getMe() {
  return request("/api/auth/me");
}

export async function logout() {
  try {
    await request("/api/auth/logout", { method: "POST" });
  } finally {
    setToken(null);
  }
}

export async function getUsers() {
  return request("/api/users");
}

export async function createUser(body) {
  return request("/api/users", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function updateUser(id, body) {
  return request(`/api/users/${id}`, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

export async function deleteUser(id) {
  return request(`/api/users/${id}`, { method: "DELETE" });
}

export async function getAds() {
  return request("/api/ads", { auth: false });
}

export async function getAdsAdmin() {
  return request("/api/ads/admin");
}

export async function updateAd(slot, body) {
  return request(`/api/ads/${encodeURIComponent(slot)}`, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

// One real article-page view. The count is stored for the admin list only.
export async function recordNewsView(slug, visitorId) {
  try {
    const res = await fetch(
      `${API_URL}/api/news/${encodeURIComponent(slug)}/view`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ visitorId }),
        cache: "no-store",
        keepalive: true,
      }
    );
    if (!res.ok) return null;
    const json = await res.json();
    return json?.data ?? null;
  } catch {
    return null;
  }
}

export async function getComments(slug) {
  return request(`/api/news/${encodeURIComponent(slug)}/comments`, {
    auth: false,
  });
}

export async function createComment(slug, body) {
  return request(`/api/news/${encodeURIComponent(slug)}/comments`, {
    method: "POST",
    body: JSON.stringify(body),
    auth: false,
  });
}

export { API_URL };
