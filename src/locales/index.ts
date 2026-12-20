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
  navCredits: string;
  aboutTitle: string;
  aboutIntro: string;
  notFound: string;
  creditsTitle: string;
  creditsIntro: string;
  creditsConditions: string;
  creditsSourcesTitle: string;
  creditsZAnatomy: string;
  creditsZAnatomyLink: string;
  creditsBodyPartsLicenceLink: string;
  creditsAuthors: string;
  creditsBodyParts: string;
  creditsNotice: string;
  creditsLicenceTitle: string;
  creditsLicence: string;
  creditsChangesTitle: string;
  creditsChanges: string[];
  creditsNotUsed: string;
  creditsAnatomy: string;
  creditsDownloadsTitle: string;
  creditsDownloadsIntro: string;
  creditsManifest: string;
  creditsSizeUnit: string;
}

export const messages: Record<Locale, Messages> = { ru, en };
