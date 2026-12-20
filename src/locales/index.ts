import { en } from "./en";
import { ru } from "./ru";

export const locales = ["ru", "en"] as const;
export type Locale = (typeof locales)[number];

export interface Messages {
  siteName: string;
  languageName: string;
  languageNav: string;
  homeTitle: string;
  homeIntro: string;
  notice: string;
  startDescription: string;
  viewerLabel: string;
  viewerNoJs: string;
  viewerNoWebgl: string;
  viewerLost: string;
  navHome: string;
  navAbout: string;
  aboutTitle: string;
  aboutIntro: string;
  notFound: string;
}

export const messages: Record<Locale, Messages> = { ru, en };
