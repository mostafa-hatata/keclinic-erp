import { ar } from "./ar";
import { en } from "./en";
import { ru } from "./ru";
import { de } from "./de";
import type { Locale } from "@/lib/site";

export const dicts = { ar, en, ru, de } as const;
export const getDict = (l: Locale) => dicts[l];
