import type { Messages } from "./index";

export const en: Messages = {
  siteName: "Muscles",
  languageName: "English",
  languageNav: "Language",
  homeTitle: "Human muscles",
  homeIntro: "An interactive 3D atlas for medical students. In development.",
  notice:
    "Content is checked by AI against the cited sources, not by a medical professional.",
  startDescription: "Human muscles in Russian and English.",
  viewerLabel: "3D view",
  viewerNoJs: "The 3D view needs JavaScript.",
  viewerNoWebgl: "This browser cannot show the 3D view.",
  viewerLost: "The 3D view was interrupted. Restoring it.",
  navHome: "Home",
  navAbout: "About",
  navCredits: "Credits",
  aboutTitle: "About",
  aboutIntro: "A test page, so there is somewhere to go from the home page.",
  notFound: "Page not found.",
  atlas: {
    brand: "Muscles",
    skip: "Skip to content",
    navLabel: "Sections",
    navAtlas: "Atlas",
    navAbout: "About",
    langLabel: "Language",
    searchLabel: "Find a muscle",
    searchPlaceholder: "Find one of {n} muscles",
    searchNone: "Nothing found. Check the spelling.",
    searchListLabel: "Muscles of the shoulder and arm",
    searchCount: "Muscles found: {n}",
    noShapeTag: "no 3D shape",
    regionTitle: "Shoulder and arm",
    regionLeadStrong: "Only the shoulder and arm are ready so far.",
    regionLead:
      "The rest of the body comes later. The list has {n} muscles, {m} of them with a 3D shape. Choose a muscle on the model or in the list.",
    startFirst: "Start with the first muscle",
    wholeRegion: "Whole region",
    otherTag: "RU",
    nextMuscle: "Next muscle",
    prevMuscle: "Previous muscle",
    hide: "Hide this muscle",
    unhide: "Show this muscle",
    isolate: "Only this muscle",
    isolateOff: "Show all muscles",
    showAll: "Bring everything back",
    hiddenNote: "Muscles hidden: {n}",
    factsAll:
      "Origin, insertion, action, innervation and blood supply appear after they are checked against sources, each fact with its link.",
    partialNote: "The model has only part of this muscle.",
    partialReasons: {
      "part-withheld":
        "The model has only part of this muscle: one part is withheld until it is checked.",
      "parts-missing-in-model":
        "The model has only part of this muscle: other parts are missing from it.",
      "stops-short-of-insertion":
        "The model has only part of this muscle: its tendon ends before the bone it belongs to.",
    },
    shapeNote:
      "The shape comes from the Z-Anatomy model. An anatomist has not checked it yet.",
    noShapeText: "This muscle has no 3D shape yet.",
    viewLabel: "View",
    viewFront: "Front",
    viewBack: "Back",
    viewLeft: "Left",
    viewRight: "Right",
    reset: "Reset view",
    viewsHint: "Drag to turn. Wheel or pinch to zoom.",
    loadingTitle: "Loading the 3D model",
    loadingText: "{loaded} of {total} MB",
    errorTitle: "The 3D model did not load",
    errorText: "Check the network. The muscle list works without the model.",
    retry: "Try again",
    aiNote: "Checked by AI, not by a medical professional.",
    report: "Report an error",
    credit: "Credits: Z-Anatomy / BodyParts3D, CC BY-SA 4.0, changed",
    announceSelected: "Selected muscle: {name}.",
    announceNoShape: "Selected muscle: {name}. It has no 3D shape.",
    announceRegion: "Showing the whole shoulder and arm.",
    announceView: "View: {view}.",
    announceHidden: "Muscle hidden: {name}.",
    announceShown: "Muscle visible again: {name}.",
    announceIsolated: "The other muscles are hidden.",
    announceAll: "All muscles are visible again.",
    stageStatus: "Left shoulder and arm. View: {view}.",
    stageStatusSelected:
      "Left shoulder and arm. View: {view}. Selected: {name}.",
  },
  creditsTitle: "Credits and licence of the 3D model",
  creditsIntro:
    "The 3D shapes on this site are modified copies of a model made by others. You can reuse the files under the licence CC BY-SA 4.0. Every reuse has conditions, so read them first. The files are plain: nothing in them is locked.",
  creditsConditions: "Conditions of CC BY-SA 4.0",
  creditsSourcesTitle: "Where the shapes come from",
  creditsZAnatomy:
    "Z-Anatomy, the open 3D atlas of anatomy (human model), version of commit 4a317a3b751835be3f4dcbc5550d3b7cd2cb8e97, licensed under CC BY-SA 4.0.",
  creditsAuthors:
    "3D models and anatomy (human): Kousaku Okubo and Gauthier Kervyn.",
  creditsBodyParts:
    "Z-Anatomy's human model is built on BodyParts3D. The licence page of BodyParts3D asks for this notice:",
  creditsNotice:
    "BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International",
  creditsLicenceTitle: "Licence",
  creditsLicence:
    "Our modified files are shared under the Creative Commons Attribution-ShareAlike 4.0 International licence (CC BY-SA 4.0).",
  creditsChangesTitle: "What we changed",
  creditsChanges: [
    "We took only the left shoulder, arm, forearm and hand: their muscles, their bones, a few trunk bones for orientation, and the areas where the muscles attach.",
    "We turned the model to the axes of the web format and fixed the face direction of mirrored objects.",
    "We simplified every shape by at most 0.15 to 0.4 mm (1 mm for the trunk bones), recomputed the smooth shading, and kept the tendon and cartilage marking of the model.",
    "We mirrored three attachment areas that the model names left but places on the right. We left out the areas and the muscle head that failed our checks, and each one is listed in the manifest with its reason.",
    "We compressed the files and gave every shape an ID, a TA2 number, its source, its licence and its state.",
  ],
  creditsNotUsed:
    "We did not use the inner ear, the kidney, or the parts named Brainder and white matter, because their licences differ or are missing.",
  creditsAnatomy:
    "The anatomy is as the model has it. No anatomist has checked the shapes. The attachment areas are marked unreviewed: no area has been checked against a source yet, so none is shown to learners.",
  creditsDownloadsTitle: "Download the files",
  creditsDownloadsIntro:
    "These are the files the site uses, with the list that describes them.",
  creditsManifest: "List of all shapes and their sources (manifest)",
  creditsSizeUnit: "kB",
};
