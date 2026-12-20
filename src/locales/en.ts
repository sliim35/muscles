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
    "The 3D shapes on this site are modified copies of a model made by others. You can reuse the files under the licence CC BY-SA 4.0. Every reuse has conditions, so read them first. The files are plain: nothing in them is locked.",
  creditsConditions: "Conditions of CC BY-SA 4.0",
  creditsSourcesTitle: "Where the shapes come from",
  creditsZAnatomyLink: "Z-Anatomy",
  creditsBodyPartsLicenceLink: "CC BY 4.0",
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
    "We took only the left shoulder, arm, forearm and hand: their muscles and bones, the areas where the muscles attach, and, for orientation, the sternum, the left ribs and the vertebrae C7 and T1 to T12.",
    "We turned the model to the axes of the web format and fixed the face direction of mirrored objects.",
    "We simplified every shape by at most 0.2 mm (1 mm for the trunk bones), except one muscle head, the oblique head of the adductor pollicis, which we kept as it is. We recomputed the smooth shading. We kept the tendon marking of the muscles and the cartilage marking of the limb bones; the light trunk bones have no cartilage marking.",
    "We mirrored three attachment areas that the model names left but places on the right. We left out the areas and the muscle head that failed our checks or that we could not confirm, and each one is listed in the manifest with its reason.",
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
