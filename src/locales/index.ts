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
  factsAll: string;
  /** The line for a muscle the model shows only in part, for a reason code it does not know. */
  partialNote: string;
  /** The same line for each reason code of the model manifest; a code that is not here takes `partialNote`. */
  partialReasons: Record<string, string>;
  shapeNote: string;
  noShapeText: string;
  viewLabel: string;
  viewFront: string;
  viewBack: string;
  viewLeft: string;
  viewRight: string;
  reset: string;
  viewsHint: string;
  /** The names and short forms of the two languages, as a learner sees and hears them. */
  langNames: { ru: string; en: string };
  langShort: { ru: string; en: string };
  keyEsc: string;
  zoomIn: string;
  zoomOut: string;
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
  navCredits: string;
  aboutTitle: string;
  aboutIntro: string;
  notFound: string;
  atlas: AtlasMessages;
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
