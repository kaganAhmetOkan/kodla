import { platform } from "@tauri-apps/plugin-os";
import { invoke } from "@tauri-apps/api/core";
import toast from "react-hot-toast";

import common from "./common.json";
import windows from "./windows.json";
import macos from "./macos.json";
import linux from "./linux.json";

import type { KeymapJson, KeymapPlatform } from "./types";

const osDefaults: Record<KeymapPlatform, KeymapJson> = {
  windows,
  macos,
  linux,
};

export function getKeymapPlatform(): KeymapPlatform {
  switch (platform()) {
    case "macos":
      return "macos";
    case "linux":
      return "linux";
    case "windows":
      return "windows";
    default:
      return "windows";
  }
}

export function getDefaultKeymapJson(
  keymapPlatform: KeymapPlatform = getKeymapPlatform(),
): KeymapJson {
  return { ...common, ...osDefaults[keymapPlatform] };
}

export async function loadKeymapJson(
  keymapPlatform: KeymapPlatform = getKeymapPlatform(),
): Promise<KeymapJson> {
  const defaults = getDefaultKeymapJson(keymapPlatform);

  let raw: string | null;
  try {
    raw = await invoke<string | null>("read_user_keymap");
  } catch (error) {
    console.warn("Failed to read user keymap:", error);
    toast.error("Failed to read user keymap.");
    return defaults;
  }

  if (raw === null) {
    return defaults;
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

    const overlay: KeymapJson = {};
    for (const [chord, name] of Object.entries(parsed)) {
      if (typeof name === "string") {
        overlay[chord] = name;
      } else {
        console.warn(`Ignoring non-string keymap command for "${chord}"`);
      }
    }

    return { ...defaults, ...overlay };
  } catch (error) {
    console.warn("Invalid user keymap JSON:", error);
    toast.error("Invalid user keymap JSON.");
    return defaults;
  }
}

export type { CommandName, KeymapJson, KeymapPlatform } from "./types";
