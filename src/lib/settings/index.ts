import { invoke } from "@tauri-apps/api/core";
import toast from "react-hot-toast";

import defaults from "./defaults.json";

import type { RendererSettings, Settings, SettingsJson } from "./types";

const POSITIVE_KEYS = [
  "tabWidth",
  "undoDepth",
  "fontWeight",
  "fontSize",
  "lineHeight",
  "paddingLeft",
  "paddingRight",
  "paddingLeftGutter",
  "paddingRightGutter",
] as const satisfies ReadonlyArray<keyof Settings>;

const FINITE_KEYS = ["gutterWidth"] as const satisfies ReadonlyArray<
  keyof Settings
>;

const STRING_KEYS = [
  "foreground",
  "background",
  "foregroundCaret",
  "backgroundCaret",
  "foregroundGutter",
  "backgroundGutter",
  "backgroundSelection",
  "fontFamily",
] as const satisfies ReadonlyArray<keyof Settings>;

const KNOWN_KEYS = new Set<string>([
  ...POSITIVE_KEYS,
  ...FINITE_KEYS,
  ...STRING_KEYS,
]);

export function getDefaultSettings(): Settings {
  return { ...defaults };
}

export function getRendererSettings(
  settings: Settings = getDefaultSettings(),
): RendererSettings {
  const { tabWidth: _tabWidth, undoDepth: _undoDepth, ...renderer } = settings;
  return renderer;
}

export async function loadSettingsJson(): Promise<Settings> {
  const base = getDefaultSettings();

  let raw: string | null;
  try {
    raw = await invoke<string | null>("read_user_settings");
  } catch (error) {
    console.warn("Failed to read user settings:", error);
    toast.error("Failed to read user settings.");
    return base;
  }

  if (raw === null) {
    return base;
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      Array.isArray(parsed)
    ) {
      throw new Error("Expected a JSON object");
    }

    const overlay = parseOverlay(parsed);
    return { ...base, ...overlay };
  } catch (error) {
    console.warn("Invalid user settings JSON:", error);
    toast.error("Invalid user settings JSON.");
    return base;
  }
}

function parseOverlay(parsed: object): SettingsJson {
  const overlay: SettingsJson = {};

  for (const [key, value] of Object.entries(parsed)) {
    if (!KNOWN_KEYS.has(key)) {
      console.warn(`Ignoring unknown settings key "${key}"`);
      continue;
    }

    const k = key as keyof Settings;

    if ((STRING_KEYS as readonly string[]).includes(key)) {
      if (typeof value === "string" && value.length > 0) {
        (overlay as Record<string, unknown>)[key] = value;
      } else {
        console.warn(`Ignoring invalid settings value for "${key}"`);
      }
      continue;
    }

    if (typeof value !== "number" || !Number.isFinite(value)) {
      console.warn(`Ignoring invalid settings value for "${key}"`);
      continue;
    }

    if ((POSITIVE_KEYS as readonly string[]).includes(key) && !(value > 0)) {
      console.warn(`Ignoring invalid settings value for "${key}"`);
      continue;
    }

    (overlay as Record<string, unknown>)[k] = value;
  }

  return overlay;
}

export type { RendererSettings, Settings, SettingsJson } from "./types";
export { RENDERER_SETTING_KEYS } from "./types";
