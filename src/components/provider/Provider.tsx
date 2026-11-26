import "@radix-ui/themes/styles.css";
import { Theme as RadixTheme } from "@radix-ui/themes";
import { useSystemTheme } from "../hooks/useSystemTheme";

import type { PropsWithChildren } from "react";

export function Provider({ children }: PropsWithChildren) {
  const theme = useSystemTheme();

  return (
    <RadixTheme
      className={theme}
      grayColor="sand"
      accentColor="amber"
      radius="large"
    >
      {children}
    </RadixTheme>
  );
}
