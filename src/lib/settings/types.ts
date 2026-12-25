export type Settings = {
  tabWidth: number;
  undoDepth: number;

  foreground: string;
  background: string;
  foregroundCaret: string;
  backgroundCaret: string;
  foregroundGutter: string;
  backgroundGutter: string;
  backgroundSelection: string;

  fontFamily: string;
  fontWeight: number;
  fontSize: number;
  lineHeight: number;

  paddingLeft: number;
  paddingRight: number;
  paddingLeftGutter: number;
  paddingRightGutter: number;
  /**
   * Line-number gutter width.
   * `-1` = no gutter; `0` = auto width; `>0` = minimum width (grows with line count).
   */
  gutterWidth: number;
};

export type SettingsJson = Partial<Settings>;

export type RendererSettings = Omit<Settings, "tabWidth" | "undoDepth">;

export const RENDERER_SETTING_KEYS = [
  "foreground",
  "background",
  "foregroundCaret",
  "backgroundCaret",
  "foregroundGutter",
  "backgroundGutter",
  "backgroundSelection",
  "fontFamily",
  "fontWeight",
  "fontSize",
  "lineHeight",
  "paddingLeft",
  "paddingRight",
  "paddingLeftGutter",
  "paddingRightGutter",
  "gutterWidth",
] as const satisfies ReadonlyArray<keyof RendererSettings>;
