import { en } from "./en";
import { ru } from "./ru";

export const locales = ["ru", "en"] as const;
export type Locale = (typeof locales)[number];

/** Everything the atlas screen says or announces. {name}, {view}, {n}, {loaded}, {total} are filled in by the screen. */
export interface AtlasMessages {
  brand: string;
  skip: string;
  navLabel: string;
  navAtlas: string;
  navAbout: string;
  langLabel: string;
  searchLabel: string;
  searchPlaceholder: string;
  searchNone: string;
  searchListLabel: string;
  searchCount: string;
  noShapeTag: string;
  regionTitle: string;
  regionLeadStrong: string;
  regionLead: string;
  startFirst: string;
  wholeRegion: string;
  otherTag: string;
  nextMuscle: string;
  prevMuscle: string;
  hide: string;
  unhide: string;
  isolate: string;
  isolateOff: string;
  showAll: string;
  hiddenNote: string;
  facts: {
    origin: string;
    insertion: string;
    action: string;
    nerve: string;
    blood: string;
  };
  factsPending: string;
  factsNote: string;
  shapeNote: string;
  noShapeText: string;
  viewLabel: string;
  viewFront: string;
  viewBack: string;
  viewLeft: string;
  viewRight: string;
  reset: string;
  viewsHint: string;
  loadingTitle: string;
  loadingText: string;
  errorTitle: string;
  errorText: string;
  retry: string;
  aiNote: string;
  report: string;
  credit: string;
  announceSelected: string;
  announceNoShape: string;
  announceRegion: string;
  announceView: string;
  announceHidden: string;
  announceShown: string;
  announceIsolated: string;
  announceAll: string;
  stageStatus: string;
  stageStatusSelected: string;
}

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
  atlas: AtlasMessages;
}

export const messages: Record<Locale, Messages> = { ru, en };
