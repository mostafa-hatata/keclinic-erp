import { ar } from "./ar";
import { en } from "./en";
import type { Locale } from "@/lib/site";

export const dicts = { ar, en } as const;
export const getDict = (l: Locale) => dicts[l];
