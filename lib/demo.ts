import { redirect } from "next/navigation";

export const isDemoMode = () => process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export const DEMO_MSG = "Demo mode: Changes are disabled in the live demo. Purchase the source code for full control.";

export function blockInDemo(fallbackPath: string) {
  if (isDemoMode()) {
    const sep = fallbackPath.includes("?") ? "&" : "?";
    redirect(`${fallbackPath}${sep}error=${encodeURIComponent(DEMO_MSG)}`);
  }
}
