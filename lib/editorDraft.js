"use client";

import { useSyncExternalStore } from "react";

const STORAGE_PREFIX = "bers_editor_draft:v1:";

export const EDITOR_FIELDS = [
  "title",
  "slug",
  "categorySlug",
  "summary",
  "content",
  "image",
  "date",
  "publishTime",
];

const listeners = new Set();
const snapshots = new Map();

function storageKey(key) {
  return `${STORAGE_PREFIX}${key}`;
}

function asFields(value) {
  if (!value || typeof value !== "object") return null;
  const fields = {};
  for (const name of EDITOR_FIELDS) {
    const field = value[name];
    if (typeof field === "string") {
      fields[name] = field;
      continue;
    }
    if (name === "publishTime" && (field == null)) {
      fields[name] = "";
      continue;
    }
    return null;
  }
  return fields;
}

function emit() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function readEditorDraftSnapshot(key) {
  if (typeof window === "undefined" || !key) return null;
  let raw = "";
  try {
    raw = window.localStorage.getItem(storageKey(key)) || "";
  } catch {
    raw = "";
  }
  const prev = snapshots.get(key);
  if (prev && prev.raw === raw) return prev.value;

  let value = null;
  if (raw) {
    try {
      value = asFields(JSON.parse(raw)?.fields);
    } catch {
      value = null;
    }
  }
  snapshots.set(key, { raw, value });
  return value;
}

function serverSnapshot() {
  return null;
}

export function useEditorDraft(key) {
  return useSyncExternalStore(
    subscribe,
    () => readEditorDraftSnapshot(key),
    serverSnapshot
  );
}

export function writeEditorDraft(key, fields) {
  if (typeof window === "undefined" || !key) return false;
  const safe = asFields(fields);
  if (!safe) return false;
  try {
    window.localStorage.setItem(
      storageKey(key),
      JSON.stringify({ savedAt: new Date().toISOString(), fields: safe })
    );
    snapshots.delete(key);
    emit();
    return true;
  } catch {
    return false;
  }
}

export function clearEditorDraft(key) {
  if (typeof window === "undefined" || !key) return;
  try {
    window.localStorage.removeItem(storageKey(key));
  } catch {
    // Private mode or a full quota should not block publishing.
  }
  snapshots.delete(key);
  emit();
}

export function editorFieldsEqual(a, b) {
  return EDITOR_FIELDS.every((name) => (a?.[name] || "") === (b?.[name] || ""));
}
