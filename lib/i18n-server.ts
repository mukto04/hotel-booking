import { cookies } from "next/headers";
import { getDict, isLang, type Lang } from "./i18n";

export async function getLang(): Promise<Lang> {
  const c = (await cookies()).get("lang")?.value;
  return isLang(c) ? c : "en";
}

export async function getT() {
  const lang = await getLang();
  return { lang, t: getDict(lang) };
}
