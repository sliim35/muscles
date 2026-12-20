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
  creditsTitle: "Credits and licence of the 3D model",
  creditsIntro:
    "The 3D shapes on this site are modified copies of a model made by others. They are shared under the same licence as the original, so you may copy, change and share them if you keep these credits. The files are plain: nothing in them is locked.",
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
    "We mirrored three attachment areas that the model names left but places on the right, and corrected the kind of one area. We withheld the areas and the muscle head that we could not confirm. Each change is listed in the manifest.",
    "We compressed the files and gave every shape an ID, a TA2 number, its source, its licence and its state.",
  ],
  creditsNotUsed:
    "We did not use the inner ear, the kidney, or the parts named Brainder and white matter, because their licences differ or are missing.",
  creditsAnatomy:
    "The anatomy is as the model has it. We compared the attachment areas with Gray's Anatomy (1918). No anatomist has checked the shapes.",
  creditsDownloadsTitle: "Download the files",
  creditsDownloadsIntro:
    "These are the files the site uses, with the list that describes them.",
  creditsManifest: "List of all shapes and their sources (manifest)",
  creditsSizeUnit: "kB",
};
