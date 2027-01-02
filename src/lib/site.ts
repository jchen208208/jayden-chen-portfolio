/**
 * Site content model for "The Desk" portfolio.
 *
 * Known-real data is filled in. Everything marked `TODO — user` is placeholder
 * shaped like the real thing so the UI renders; swap in real copy before launch.
 */

import type { StaticImageData } from "next/image";
import { C3M_PAPER } from "@/lib/c3m";
import { FINDVER_PAPER } from "@/lib/findver";
import type { ResearchPaper } from "@/lib/research";
import { SPARC_TIMELINE, type TimelineStage } from "@/lib/sparcTimeline";
import c3mOverview from "@/assets/experience/c3m-overview.webp";
import findverPhoto from "@/assets/experience/findver.jpeg";
import hitWithLukeShot from "@/assets/experience/hitwithluke.webp";
import hitWithLukeOutlineShot from "@/assets/experience/hitwithluke-outline.webp";
import hitWithLukeRequestShot from "@/assets/experience/hitwithluke-request.webp";
import itTechnicianPhoto from "@/assets/experience/it-technician.jpeg";
import privateTutorPhoto from "@/assets/experience/private-tutor.jpeg";
import spaisLogo from "@/assets/experience/spais-logo.webp";
import spaisRobotPhoto from "@/assets/experience/spais-robot.webp";
import spaisTeamPhoto from "@/assets/experience/spais-team.webp";
import tracePhoto from "@/assets/experience/trace.jpeg";
import birdbrainedDashboardShot from "@/assets/projects/birdbrained-dashboard.webp";
import birdbrainedFlightShot from "@/assets/projects/birdbrained-flight.webp";
import birdbrainedHeroShot from "@/assets/projects/birdbrained-hero.webp";
import birdbrainedLandingShot from "@/assets/projects/birdbrained-landing.webp";
import birdbrainedTemplatesShot from "@/assets/projects/birdbrained-templates.webp";
import birdbrainedVideoPoster from "@/assets/projects/birdbrained-video.webp";
import blackboxCardShot from "@/assets/projects/blackbox-card.webp";
import blackboxFinalsShot from "@/assets/projects/blackbox-finals.webp";
import blackboxNetworkShot from "@/assets/projects/blackbox-network.webp";
import blackboxResultsSlide from "@/assets/projects/blackbox-results.webp";
import blackboxScoresShot from "@/assets/projects/blackbox-scores.webp";
import blackboxStandingShot from "@/assets/projects/blackbox-standing.webp";
import catapultBounceShot from "@/assets/projects/catapult-bounce.webp";
import catapultHeroShot from "@/assets/projects/catapult-hero.webp";
import catapultPickerShot from "@/assets/projects/catapult-picker.webp";
import catapultPullShot from "@/assets/projects/catapult-pull.webp";
import catapultStoppedShot from "@/assets/projects/catapult-stopped.webp";
import catapultTitleShot from "@/assets/projects/catapult-title.webp";
import cSpaceEmailShot from "@/assets/projects/c-space-email.webp";
import cSpaceExteriorPhoto from "@/assets/projects/c-space-exterior.webp";
import cSpaceFeasibilityShot from "@/assets/projects/c-space-feasibility.webp";
import cSpaceInteriorPhoto from "@/assets/projects/c-space-interior.webp";
import minesweeperBoardShot from "@/assets/projects/minesweeper-board.webp";
import minesweeperFilterShot from "@/assets/projects/minesweeper-filter.webp";
import minesweeperHeroShot from "@/assets/projects/minesweeper-hero.webp";
import minesweeperLossShot from "@/assets/projects/minesweeper-loss.webp";
import minesweeperTrainingShot from "@/assets/projects/minesweeper-training.webp";
import orchestratorCardShot from "@/assets/projects/orchestrator-card.webp";
import orchestratorStartShot from "@/assets/projects/orchestrator-start.webp";
import orchestratorTestsShot from "@/assets/projects/orchestrator-tests.webp";
import orchestratorVideoPoster from "@/assets/projects/orchestrator-video.webp";
import rotomshellFormsShot from "@/assets/projects/rotomshell-forms.webp";
import rotomshellCardShot from "@/assets/projects/rotomshell-card.webp";
import rotomshellHologramShot from "@/assets/projects/rotomshell-hologram.webp";
import rotomshellMoodShot from "@/assets/projects/rotomshell-mood.webp";
import rotomshellScreen from "@/assets/projects/rotomshell-screen.webp";
import rotomshellWindowShot from "@/assets/projects/rotomshell-window.webp";
import sparcBreadboardPhoto from "@/assets/projects/sparc-1.jpeg";
import sparcPcbPhoto from "@/assets/projects/sparc-2.jpeg";
import sparcSchematicShot from "@/assets/projects/sparc-schematic.png";
import sparcLayoutShot from "@/assets/projects/sparc-layout.png";
import sparcEnclosurePhoto from "@/assets/projects/sparc-3.jpeg";
import sparcHeroPhoto from "@/assets/projects/sparc-hero.jpeg";
import suplexCheckShot from "@/assets/projects/suplex-check.webp";
import suplexHeroShot from "@/assets/projects/suplex-hero.webp";
import suplexLandingShot from "@/assets/projects/suplex-landing.webp";
import suplexPermitsShot from "@/assets/projects/suplex-permits.webp";
import suplexTorontoGalleryShot from "@/assets/projects/suplex-toronto-gallery.webp";
import suplexTorontoPageShot from "@/assets/projects/suplex-toronto-page.webp";
import suplexWardShot from "@/assets/projects/suplex-ward.webp";
import tictactoeBoardShot from "@/assets/projects/tictactoe-board.webp";
import tictactoeHeroShot from "@/assets/projects/tictactoe-hero.webp";
import tictactoeHoverShot from "@/assets/projects/tictactoe-hover.webp";
import tictactoeScoresShot from "@/assets/projects/tictactoe-scores.webp";
import tictactoeThinkingShot from "@/assets/projects/tictactoe-thinking.webp";
import breakfastPhoto from "@/assets/about/breakfast!.jpeg";
import canolaFlowersPhoto from "@/assets/about/canola flowers.jpeg";
import championsPhoto from "@/assets/about/champions!.jpeg";
import chongchingPhoto from "@/assets/about/Chongching 26.jpeg";
import floridaPhoto from "@/assets/about/Florida 25.jpeg";
import gymSeshPhoto from "@/assets/about/gym sesh.jpeg";
import htvPhoto from "@/assets/about/HTV 26.jpeg";
import hunaglongPhoto from "@/assets/about/Hunaglong 26.jpeg";
import jcInActionPhoto from "@/assets/about/jc in action.jpeg";
import metaPhoto from "@/assets/about/Meta.jpeg";
import mmaPhoto from "@/assets/about/MMA.jpeg";
import pbCookiesPhoto from "@/assets/about/PB cookies.jpeg";
import pineappleBunsPhoto from "@/assets/about/pineapple buns.jpeg";
import shanghaiPhoto from "@/assets/about/Shanghai 26.jpeg";
import sunsetPhoto from "@/assets/about/sunset.jpeg";
import whatAViewPhoto from "@/assets/about/what a view.jpeg";

/** the tagline's parts — the hero highlights the school on its own */
const STUDY = {
  program: "Computer Engineering",
  school: "University of Waterloo",
  schoolUrl: "https://uwaterloo.ca/",
  classOf: "'31",
} as const;

export const PROFILE = {
  name: "Jayden Chen",
  ...STUDY,
  /** the study line, on the résumé page */
  tagline: `${STUDY.program} · ${STUDY.school} ${STUDY.classOf}`,
  /** the same, shorter, under the hero name */
  studyShort: `${STUDY.program} @ Waterloo`,
  /** the hero's subtitle, under that */
  focus: "AI Research × Embedded Systems",
  email: "jaydenccan11@gmail.com",
  githubUser: "jchen208208",
  github: "https://github.com/jchen208208",
  // TODO — user: confirm this LinkedIn slug is current
  linkedin: "https://www.linkedin.com/in/jayden-chen-81b50a39b",
  resume: "/resume",
} as const;

/**
 * The résumé PDF, served straight out of `public/`. The file on disk is named
 * as it should appear in a visitor's Downloads folder and in the browser tab —
 * the URL's last segment is the only thing that controls that when the PDF is
 * opened rather than downloaded.
 */
export const RESUME_PDF = {
  href: "/jayden_chen_resume.pdf",
  /** filename for the download; matches the file so both paths agree */
  filename: "jayden_chen_resume.pdf",
  /** shown under the heading — bump when the PDF is replaced */
  updated: "December 2026",
  pageAspect: "8.5 / 11",
} as const;

/* ── sections → screens ─────────────────────────────────────────────────────── */

export type SectionId = "projects" | "experience" | "skills" | "about";

export type SectionMeta = {
  id: SectionId;
  route: `/${SectionId}`;
  /** short label: the footer's link, the desk screen's accessible name */
  deskLabel: string;
  /** the header the opened section grows into. Uppercase. (On the desk its
   *  screen shows `route` instead — see `ScreenLabel`.) */
  screenLabel: string;
  /** one-line description under the narrow-window card (`DeskCardList`) */
  blurb: string;
};

export const SECTIONS: Record<SectionId, SectionMeta> = {
  projects: {
    id: "projects",
    route: "/projects",
    deskLabel: "Projects",
    screenLabel: "PROJECTS",
    blurb: "Things I've built, software and otherwise.",
  },
  experience: {
    id: "experience",
    route: "/experience",
    deskLabel: "Experience",
    screenLabel: "EXPERIENCE",
    blurb: "Roles and teams along the way.",
  },
  skills: {
    id: "skills",
    route: "/skills",
    deskLabel: "Skills",
    screenLabel: "SKILLS",
    blurb: "Languages, tools, and the hardware bench.",
  },
  about: {
    id: "about",
    route: "/about",
    deskLabel: "About",
    screenLabel: "ABOUT",
    blurb: "Who's behind the desk, on and off the court.",
  },
};

export const SECTION_ORDER: SectionId[] = [
  "projects",
  "experience",
  "skills",
  "about",
];

/* ── projects ───────────────────────────────────────────────────────────────── */

/** a picture on a project's own page, with the line under it. Until there's
 *  an `image`, `pending` names the file it's waiting for, and a placeholder
 *  stands in with that name on it. */
export type Figure = { caption: string } & (
  | { image: StaticImageData; pending?: undefined }
  | { image?: undefined; pending: string }
);

/** a demo video on YouTube, and the picture that stands in until it's played */
export type Video = {
  /** the `v=` in its address */
  youtubeId: string;
  poster: StaticImageData;
};

/** a titled set of pictures on a project's own page */
export type Gallery = {
  title: string;
  /** a line or two over the pictures */
  intro?: string;
  link?: { href: string; label: string };
  figures: Figure[];
};

export type Project = {
  slug: string;
  name: string;
  /** display dates, as the résumé writes them */
  period: string;
  /** languages and tools, in résumé order */
  tags: string[];
  /** a short paragraph at the top of the project's own page, in the user's
   *  own words. Without it the page skips its abstract. */
  abstract?: string;
  /** the résumé's bullets, in its own words */
  highlights: string[];
  repo?: string;
  demo?: string;
  /** the picture in the project's window, imported from `src/assets/projects`
   *  — a placeholder stands in until there is one.
   *  TODO — user: a screenshot or photo for each project */
  image?: StaticImageData;
  /** the window its picture is in on its own page: the program window
   *  (`ProjectWindow`) unless it has its own. `rotom` is RotomShell's app's
   *  window, the Rotom Dex (`RotomWindow`). Its card keeps the program window */
  frame?: "rotom";
  /** the picture on its own page, when it isn't the card's (for RotomShell,
   *  what fits the Dex's screen is just the app's screen) */
  pageImage?: StaticImageData;
  /** what a click on that picture opens, when it doesn't work on its own
   *  (RotomShell's is cut to go under the Dex's art) */
  openImage?: StaticImageData;
  /** the demo video, under the abstract on the project's own page */
  video?: Video;
  /** the pictures on the project's own page (`/projects/{slug}`), a section
   *  for each set */
  galleries?: Gallery[];
  /** how the project got here, stage by stage — on its own page it stands in
   *  for the bullets */
  timeline?: TimelineStage[];
};

export const PROJECTS: Project[] = [
  {
    slug: "sparc",
    name: "Gesture-Controlled Audio Device (SPARC)",
    period: "May 2026 – Present",
    tags: ["Embedded C++", "Python", "PCB Design", "CAD Modelling", "Soldering"],
    repo: "https://github.com/jchen208208/SPARC",
    image: sparcHeroPhoto,
    abstract:
      "I'm building SPARC, a gesture-controlled audio device that lets drivers skip, pause, and control music with a wave of the hand, so they don’t have to look down at their phones. It reads gestures across calibrated sensing zones and plays a custom LED-strip animation for each gesture. I took it from an Arduino Uno jumpered on a breadboard to a working MVP with a custom PCB and a 3D-modeled enclosure, and I'm actively trying to improve and scale it right now.",
    timeline: SPARC_TIMELINE,
    // TODO — user: confirm the captions
    galleries: [
      {
        title: "The build",
        figures: [
          { image: sparcBreadboardPhoto, caption: "Breadboard prototype on an Arduino" },
          { image: sparcPcbPhoto, caption: "Laying out the 2-layer PCB in KiCad" },
          { image: sparcSchematicShot, caption: "The v2 schematic in KiCad" },
          { image: sparcLayoutShot, caption: "The v2 PCB layout in KiCad" },
          { image: sparcEnclosurePhoto, caption: "The enclosure, modelled in Fusion 360" },
        ],
      },
    ],
    highlights: [
      "Developing an embedded-system device mapping hand gestures to audio playback controls using a light sensor with an ESP32 MCU.",
      "Designed a custom 2-layer PCB in KiCad and a 3D-printed enclosure in Fusion 360, advancing the project through many stages from breadboard components to now a working and tested MVP ready for production and scaling.",
    ],
  },
  {
    // TODO — user: placeholder page. Confirm the abstract (written from the
    // repo's workflow.md and commits), and add the pictures. In the repo, the
    // user built the staff app, the API and the station simulator; teammates
    // built the station hardware and the first database models. The team's
    // size and names aren't known, so the page names no teammates.
    slug: "c-space",
    name: "C-Space: RFID Exercise Tracker",
    period: "Sept 2026 – Present",
    tags: ["Python", "Flask", "SQLite", "RFID"],
    // the résumé's link (the local clone's remote is still ECE198-project)
    repo: "https://github.com/jchen208208/C-Space",
    // the station's face, cut to the window's 344:238 from the user's photo
    image: cSpaceExteriorPhoto,
    abstract:
      "C-Space replaces the paper exercise logs at CCCARE, which runs supervised exercise programs for older adults, including people with cancer. Each participant taps an RFID card at a station, sees their next exercise with the sets, reps and load their plan calls for, and logs what they actually did, one set at a time. Staff use a web app to see each participant's history, edit their plans, and get flags when it's time to raise a load or bring in new exercises. We built it as a team for ECE 198 at Waterloo. Out of the whole first-year ECE class of 2031, about 360 students, four teams were picked to demo to two of CCCARE's directors, and ours was the only one they selected. Next term we're testing it at CCCARE and pitching it at Velocity. I built the staff app and the REST API the station talks to.",
    galleries: [
      {
        title: "The demo",
        intro:
          "Four teams out of the whole first-year ECE class of 2031, about 360 students, were picked to demo to two of CCCARE's directors. Ours was the only one they selected. They told us they liked our project the most, and that it was the most realistic and the most practical of the four.",
        figures: [
          {
            // the names before "@uwaterloo.ca" are blurred dummy text, so no
            // one's address is on the page
            image: cSpaceEmailShot,
            caption: "The email picking us for the demo",
          },
        ],
      },
      {
        title: "What's next",
        intro:
          "Next term we're running a feasibility day at CCCARE, where some of their clients will try the station. We were also recommended to pitch at Velocity, Waterloo's startup incubator, and we'll do that next term too.",
        figures: [
          {
            // the addresses and the teammates' names are blurred,
            // as in the email above
            image: cSpaceFeasibilityShot,
            caption: "The follow-up from Steve, a director at CCCARE, after the demo",
          },
        ],
      },
      {
        // the outside is the window up top
        title: "The station",
        figures: [
          {
            image: cSpaceInteriorPhoto,
            caption: "Inside the station: the wiring from the Arduino UNO Q and breadboard up to the screens on the lid",
          },
        ],
      },
      {
        // TODO — user: add each screenshot to src/assets/projects, import it
        // above, and swap `pending` for `image`
        title: "The staff app",
        figures: [
          { pending: "c-space-patients", caption: "The list of participants" },
          {
            pending: "c-space-patient",
            caption: "A participant's page, with their plan, their flags and the sessions they've logged",
          },
        ],
      },
    ],
    highlights: [
      "Co-designed an RFID tap-in station and staff app to replace paper exercise logs for CCCARE's older adult and cancer patients.",
      "Wired the station's circuit on an Arduino UNO Q, connecting an RC522 RFID reader over SPI, a 16×2 LCD in 4-bit parallel mode, two OLED displays on separate hardware and software I2C buses, a potentiometer to dial in reps, and two control buttons.",
      "Built the Flask staff app and REST API; an RFID tap loads each participant's next exercise and logs every set to the database.",
    ],
  },
  {
    // TODO — user: confirm the abstract, captions and bullets (written from
    // the repo's commits and README)
    slug: "birdbrained",
    name: "BirdBrained",
    period: "November 2026",
    tags: ["React", "TypeScript", "Three.js", "Python", "FastAPI", "OpenAI API"],
    repo: "https://github.com/Lermonade/birdbrained",
    demo: "https://birdbrained.vercel.app/",
    image: birdbrainedHeroShot,
    abstract:
      "BirdBrained puts bird population trends on a 3D globe, covering 160 species in 600 states and provinces across 84 countries from 2010 to 2025. Far more people report birds now than in 2010, so sightings can go up even when the birds don't. BirdBrained corrects for that by looking at each bird's share of all sightings. An AI analyst then checks the data, including surveys and weather where they're available, and suggests why a bird might be rising or falling. I built it with a team at HackPrinceton. I made the data pipeline, the backend, the AI analyst, the landing page and the globe's two illustrated looks, as well as most of the dashboard.",
    video: { youtubeId: "54XAlTV10xc", poster: birdbrainedVideoPoster },
    galleries: [
      {
        title: "The site",
        figures: [
          {
            image: birdbrainedLandingShot,
            caption: "The landing page, in the park poster look",
          },
          {
            image: birdbrainedFlightShot,
            caption: "Scrolling flies the bird into the globe, here in the block print look",
          },
          {
            image: birdbrainedDashboardShot,
            caption:
              "Great Horned Owls in 2025, with a stamp for each state or province, sized by sightings corrected for the number of birders",
          },
          {
            // the photos' licences ask for these credits, and they're too
            // small to read in the picture
            image: birdbrainedTemplatesShot,
            caption:
              "Templates to start from. Photos: Great Sand Dunes National Park and Preserve (public domain), K Hari Krishnan (CC BY-SA 3.0) and Charles J. Sharp (CC BY-SA 4.0)",
          },
          // TODO — user: the analyst with an answer showing (the live site's
          // couldn't answer when these were taken)
          {
            pending: "birdbrained-analyst",
            caption: "The AI analyst's answer, with its evidence and how confident it is",
          },
        ],
      },
      {
        // TODO — user: add the photo to src/assets/projects, import it above,
        // and swap `pending` for `image`
        title: "At HackPrinceton",
        figures: [{ pending: "birdbrained-team", caption: "The team at HackPrinceton" }],
      },
    ],
    highlights: [
      "Built the data pipeline for 160 bird species in 600 states and provinces across 84 countries, combining 2010–2025 eBird and iNaturalist sightings (through GBIF) with the USGS Breeding Bird Survey and NOAA climate data.",
      "Corrected the trends for the roughly 10× growth in birding records, used each place's own breeding season, and flagged trends that aren't statistically clear.",
      "Built the FastAPI backend and an AI analyst that checks the data with 8 tools. It gives possible causes with evidence and a confidence level, and any evidence citing a tool it never ran is removed.",
      "Built the landing page, where scrolling flies a bird from the title into the globe, and the globe's two illustrated looks, painted from coastline data.",
    ],
  },
  {
    // TODO — user: confirm the abstract, captions and bullets (written from
    // the repo's commits and its Devpost draft)
    slug: "suplex",
    name: "Suplex",
    period: "October 2026",
    tags: ["Python", "Shapely", "GeoPandas", "FastAPI", "React", "TypeScript", "Three.js", "MapLibre GL", "Gemini", "TimescaleDB"],
    repo: "https://github.com/andrewl746/suplex",
    demo: "https://suplex.andrewli.app/",
    image: suplexHeroShot,
    abstract:
      "Suplex checks any Toronto address against the City's four free pre-approved multiplex designs and shows the result on the lot in 3D. Each result gives the zoning by-law section behind it, and a ward map compares the lots where a design may fit with the multiplex permits the City has issued. Four of us built it in 36 hours at Hack the Valley 11. I led the web app: the address search, the map of Toronto that flies down to your lot, the first version of the 3D scene, the results panel, the move from a lot to its ward, and the blueprint look. It's now live and in the City of Toronto's Open Data Project Gallery.",
    // No one's home address in these: the check's is hidden, and the ward map
    // was opened without one (from an address, it circles that home).
    galleries: [
      {
        title: "The site",
        figures: [
          {
            image: suplexLandingShot,
            caption: "The landing page: a drafting-sheet search card over a 3D map of Toronto",
          },
          {
            image: suplexCheckShot,
            caption:
              "An address check, with the Fourplex Narrow on the lot and the by-law section for each rule (address hidden)",
          },
          {
            image: suplexWardShot,
            caption:
              "Parkdale–High Park: 3,992 lots where a design may fit, and 83 multiplex permits since May 2023",
          },
          { image: suplexPermitsShot, caption: "Searching Toronto's multiplex permits" },
        ],
      },
      {
        // "accepted", not "approved": the gallery says the City doesn't
        // approve or endorse the projects it lists
        title: "On Toronto Open Data",
        intro:
          "Suplex was accepted into the City of Toronto's Open Data Project Gallery, a list of projects that use the City's open data.",
        link: { href: "https://open.toronto.ca/gallery-item/suplex/", label: "View the listing ↗" },
        figures: [
          { image: suplexTorontoPageShot, caption: "Suplex's page in the Project Gallery" },
          { image: suplexTorontoGalleryShot, caption: "Suplex in the gallery's search results" },
        ],
      },
      {
        // TODO — user: add the photo to src/assets/projects, import it above,
        // and swap `pending` for `image`
        title: "At Hack the Valley 11",
        figures: [
          {
            pending: "suplex-team",
            caption: "The team: Andrew Li, Yuvi Jain, Jayden Chen and Simone Tam",
          },
        ],
      },
    ],
    highlights: [
      "Built at Hack the Valley 11: type any Toronto address and watch the City's four free pre-approved multiplex designs tested against the lot in 3D, by a rules engine citing Zoning By-law 569-2013 section by section.",
      "Made the landing page a 3D map of Toronto that flies down to the lot and into the 3D scene in one camera move, and removed a 2.6-second freeze between the two by compiling the shaders while the page is idle.",
      "Built the results panel, the move from a lot out to its ward, and a demo mode where any request that fails or takes over 3 seconds falls back to saved results.",
    ],
  },
  {
    // TODO — user: confirm the abstract, captions and bullets (written from
    // the repo, the slides and the presentation script). The deck calls it
    // "Ground Truth", so its footer is cropped off the slides. Its repo is
    // private, so there's no Source link. No timeline: it's a hackathon.
    slug: "time-series-forecasting",
    name: "Time-Series Forecasting Models",
    period: "September – October 2026",
    tags: ["Python", "NumPy", "SciPy", "scikit-learn", "Matplotlib"],
    // Pixel art, painted by the local, gitignored scripts/forecast-hero.py.
    // The card: Google DeepMind × InstaLILY (redrawn from their official
    // logos, DeepMind on top) centred, Toronto's skyline at night behind it.
    // Its page: a
    // neural network taking a measured stretch of the epidemic run and
    // forecasting what came next (the real curves, from forecast-curve.py).
    image: blackboxCardShot,
    pageImage: blackboxNetworkShot,
    abstract:
      "At the InstaLILY × Google DeepMind hackathon in Toronto, the challenge was to predict how ten simulated systems would change over time, from an epidemic and a power grid to an ad auction and a hospital queue. We couldn't see how they worked inside, only run experiments on them, with 2,000 steps for each system. Working on my own, I wrote a model for each from its written description, with rules like “hospital beds have a limit and extra patients wait”, and used SciPy to tune the unknown numbers until the model's runs matched the experiments. The mean score went from 0.34 for a day-one baseline to 0.78, in the top 5 of over 110 entrants, and I presented the models in the finals to 9 judges, including InstaLILY's co-founder.",
    galleries: [
      {
        // the user's screenshots of the hackathon's site
        title: "On the leaderboard",
        figures: [
          {
            image: blackboxStandingShot,
            caption: "My published standing on October 1: 5th overall, with a score of 0.7794",
          },
          {
            image: blackboxScoresShot,
            caption:
              "My latest model for each system and its score, from 0.6605 for social contagion to 0.9099 for the ad auction",
          },
        ],
      },
      {
        // Taken off for now at the user's request (2026-12-16), files kept:
        // blackbox-turning-point.webp ("The turning point: matching my local
        // scoring to the leaderboard and testing the way the real test does
        // took the mean score from 0.60 to 0.71 in about a day") and
        // blackbox-market.webp ("Breaking my own market assumption. Past the
        // dashed line the model hadn't seen the data: it predicted the price
        // would fall to 68.4, and it fell to 67.4").
        title: "From my finalist presentation",
        figures: [
          {
            image: blackboxResultsSlide,
            caption:
              "Every system's score, from the day-one baseline to the final model: 0.34 to 0.78 on average",
          },
        ],
      },
      {
        // the user's screenshot of the call; the other two tiles' names (the
        // room's account and a notetaker) are blurred
        title: "At the finals",
        figures: [
          {
            image: blackboxFinalsShot,
            caption: "The end of my finalist presentation, with the judges in the room on the call",
          },
        ],
      },
    ],
    highlights: [
      "Built time-series models of 10 simulated systems whose inner workings were hidden, fitting their unknown parameters with SciPy from only 2,000 experiment steps each.",
      "Models scored top 5 of 110+ at the Google DeepMind × InstaLILY hackathon; demoed to 9 judges including InstaLILY's co-founder.",
      "Calibrated my local scoring against the public leaderboard and kept a model only if it scored better there, reverting 6 that looked better locally.",
    ],
  },
  {
    // TODO — user: confirm the abstract, captions and bullets (written from
    // the repo, DESIGN.md and STATE.md). InstaLILY wrote the mock server and
    // its 191 tools; the router, the loop and the tests are the user's.
    slug: "agentic-tool-orchestrator",
    name: "Agentic Tool Orchestrator",
    period: "November 2026",
    tags: ["Python", "FastAPI", "OpenAI API"],
    repo: "https://github.com/jchen208208/agent-tool-orchestrator",
    // the user's walkthrough on YouTube, also played on the page (`video`);
    // the Loom recorded for InstaLILY (linked in DESIGN.md) is no longer linked
    demo: "https://www.youtube.com/watch?v=hivIRQx_s7E",
    // Pixel art, painted by the local, gitignored scripts/orchestrator-hero.py:
    // an octopus with a tool in each of its 8 arms (the loop's 8 rounds),
    // most of them lit as picked, the rest of the 191 drifting dim behind.
    // The services are plain pictograms, not their logos.
    image: orchestratorCardShot,
    // its poster is the video's own YouTube thumbnail
    video: { youtubeId: "hivIRQx_s7E", poster: orchestratorVideoPoster },
    abstract:
      "For InstaLILY's four-hour software engineering case study, I got a server with 191 mock tools across seven services, including Gmail, Google Calendar, Slack, Linear and GitHub, and built the chat endpoint that answers requests by calling them. Sending all 191 tool schemas with every model call would take about 44K tokens, so a cheap first LLM call reads the conversation and a one-line description of each tool and picks up to 12, and the code adds each chosen service's main search tool, for at most 17. A loop then lets the model call those tools until it can answer. Errors go back to it to fix, it can search for a tool the router missed, and after 8 rounds it has to answer. It passed 16 of my 17 live scenarios, run the way the grader runs them, at about 5 seconds per request.",
    galleries: [
      {
        // the user's screenshot of InstaLILY's start page
        title: "The case study",
        figures: [
          {
            image: orchestratorStartShot,
            caption: "InstaLILY's case study page: four hours to build it, from pressing start",
          },
        ],
      },
      {
        title: "Testing it",
        figures: [
          {
            image: orchestratorTestsShot,
            caption:
              "The 12 unit tests, run against a fake model so they need no API key. In the log the router picks tools, and search_tools finds one it missed",
          },
          // TODO — user: needs a working OpenAI key in the case study's .env
          // (the one there has expired), then a screenshot of one request
          {
            pending: "orchestrator-live",
            caption: "A live request: the router's picks, then each round and tool call",
          },
        ],
      },
    ],
    highlights: [
      "Built an LLM router narrowing 191 tool schemas to at most 17 per request; it can only pick names from the real list, so it can't invent a tool.",
      "Wrote the orchestration loop on OpenAI's Responses API: errors go back to the model to fix, a search_tools call recovers tools the router missed, repeated calls are skipped, and the last of 8 rounds forces an answer that says what wasn't finished.",
      "Tested it with 12 unit tests against a fake model and 17 live scenarios run like the grader's; 16 of 17 passed, at a median of about 5 seconds per request.",
    ],
  },
  {
    // TODO — user: confirm the abstract and bullets (written from the repo's
    // commits, README and ROADMAP)
    slug: "rotomshell",
    name: "RotomShell",
    // its page shows it in the app's own window, the Rotom Dex (`RotomWindow`)
    frame: "rotom",
    // The pictures are screenshots of the app itself, run on Windows (MSYS2,
    // with SIGWINCH ignored so a resize doesn't end the shell's read), so the
    // text is in Windows' monospace font, not Menlo. The card has the Dex
    // floating over an original pixel-art route (painted by the local, gitignored
    // scripts/rotom-route.py: the frame from the repo's gui/rotom.png, the screen
    // from the app's capture); the page's Dex has just the app's screen, cut
    // out by its layout.js.
    image: rotomshellCardShot,
    pageImage: rotomshellScreen,
    openImage: rotomshellWindowShot,
    period: "June – Sept 2026",
    tags: ["C", "CMake", "POSIX", "termios", "Valgrind", "Electron", "xterm.js", "node-pty", "Ollama"],
    repo: "https://github.com/jchen208208/Rotom_Shell",
    abstract:
      "RotomShell is a Unix shell I wrote in C, with no shell libraries, running inside a terminal app shaped like a Rotom Dex. The first version came from working through CodeCrafters' “Build your own Shell” challenge. After that I kept building on my own, adding command chaining with ;, && and ||, exit codes through $?, and a desktop app for the shell to run in. Rotom lives in the app too: you can chat with it through a local AI model, ask it to explain any built-in command, have it flash green or red after each command, or switch it between its six forms.",
    highlights: [
      "Wrote a Unix shell in C with no shell libraries: built-in commands, PATH lookup with fork and execv, pipelines of any length, output redirection, background jobs, variables, and ;, && and ||, with manual memory management checked leak-free with Valgrind.",
      "Hand-wrote the line editor on raw-mode termios, with tab completion for commands, files and custom completion scripts, arrow-key history and cursor movement, and history saved to a file.",
      "Built the terminal app in Electron and xterm.js, connected to the shell over a pseudo-terminal (node-pty). The window is shaped like a Rotom Dex, opens up into a full-screen hologram, and is controlled by the shell through its own escape codes.",
      "Added rotom commands: a chat that remembers the conversation, using a local model through Ollama, an explanation of each built-in command, a green or red flash for each command's result, and a switch between Rotom's six forms.",
    ],
    galleries: [
      {
        title: "The app",
        figures: [
          { image: rotomshellWindowShot, caption: "The terminal window, shaped like a Rotom Dex" },
          {
            image: rotomshellHologramShot,
            caption: "Full screen, as a hologram with Rotom floating over the terminal (rotom dex cd)",
          },
          {
            image: rotomshellMoodShot,
            caption: "rotom mood: a red flash after a command fails, and green after one works",
          },
          { image: rotomshellFormsShot, caption: "rotom transform wash: Rotom in its Wash form, one of six" },
        ],
      },
    ],
  },
  {
    // TODO — user: confirm the abstract, captions and bullets (written from
    // the repo's code). The numbers were measured on 2026-12-31, on the user's
    // laptop (Ryzen 7 8840HX): `evaluate.py` and `play_all.py` as they are, the
    // C++ engine built with -O2, and the network timed through `net_move`.
    slug: "tictactoe",
    name: "Tic-Tac-Toe Engine → Neural Network",
    period: "March – May 2026",
    tags: ["C++", "Python", "PyTorch", "PySide6"],
    // Screenshots of the game itself (game.py), run from its source with
    // scripted clicks, at twice its size. All five are from one game. The hero
    // has more of the game's flat background above and below, to fit the
    // window's 344:238; the board and the thinking network are cut out of it.
    image: tictactoeHeroShot,
    abstract:
      "I wrote a C++ engine that never loses at tic-tac-toe, then trained a small neural network to play just as well without searching ahead. The engine uses minimax with alpha-beta pruning to work out how each move ends. I ported it to Python and used it to label every position that has a move left to make, 4,520 in all, with its best moves, then trained a PyTorch network with 5,961 parameters on them. The network picks a best move in every one of those positions and doesn't lose any of the 637 games that can be played against it. To see how it decides, I built a desktop game where you play against it and watch the signals run from the board, through its two hidden layers, to a score for each square.",
    highlights: [
      "Wrote the engine in C++ with depth-weighted minimax and alpha-beta pruning, so it takes the quickest win and holds off a loss as long as it can. It loses none of the 16,752 games possible against it, counting every choice it has between equally good moves.",
      "Generated the 4,520 training positions from the engine's search, each labelled with all of its best moves, and trained the network on them in about 3 seconds on a laptop CPU.",
      "Timed the network against the search: it picks a move in about 50 µs in any position. For an opening move, the search takes about 30 ms in Python (around 550× longer) and 0.5 ms in C++ (10×), but the search is the faster one once the board is about half full.",
      "Built the game in PySide6, drawing the network's real activations and strongest signals for each move. Hovering over a score shows what pushed it up or down.",
    ],
    galleries: [
      {
        title: "The game",
        figures: [
          {
            image: tictactoeBoardShot,
            caption:
              "The board, shaded by how strongly the network prefers each square. Its top three, 4, 7 and 9, are the three best moves the engine finds here",
          },
          {
            image: tictactoeThinkingShot,
            caption:
              "The network deciding its next move: signals from the pieces on the board have crossed both hidden layers and are on their way to the scores",
          },
          {
            image: tictactoeScoresShot,
            caption:
              "Its answer, at 98%: the centre blocks O's diagonal and sets up two ways to win at once",
          },
          {
            image: tictactoeHoverShot,
            caption:
              "Hovering over a score, here square 9, shows the signals that pushed it up (blue) or down (orange)",
          },
        ],
      },
    ],
  },
  {
    // TODO — user: confirm the abstract, captions and bullets (written from the
    // repo's code), and the dates. The numbers were measured on 2027-01-02 on
    // the user's laptop (Ryzen 7 8840HX) with the repo's own `model.pt`: 33,424
    // wins in 36,000 new games under `evaluate.py`'s rules, and the time of a
    // `net_move`. Kept short on purpose: nobody reads two paragraphs here.
    slug: "minesweeper",
    name: "Minesweeper Neural Network",
    period: "August 2026 – January 2027",
    tags: ["Python", "PyTorch", "PySide6"],
    // Screenshots of the game itself (game.py), run from its source with
    // scripted clicks, at twice its size, all three at the same point of one
    // game. The hero has more of the game's flat background above and below, to
    // fit the window's 344:238; the board is cut out of it. The two of the
    // training are the user's own, with their background carried out to the
    // same 768px, so the text is the same size in both.
    image: minesweeperHeroShot,
    abstract:
      "A neural network that plays Minesweeper and wins about 93% of its games. It reads the board like an image, works out the chance that each square is a mine, and opens the safest one.",
    highlights: [
      "Built a convolutional neural network in PyTorch: four layers of 64 filters, each reading a square and its 8 neighbours.",
      "Trained it on about 318,000 positions from 20,000 random games.",
      "Tested it on 36,000 new games: 92.8% won, at about 0.4 ms a move.",
      "Built a desktop game in PySide6 that shows its mine chances and all 256 filters as you play.",
    ],
    galleries: [
      {
        title: "The game",
        figures: [
          { image: minesweeperBoardShot, caption: "The chance of a mine under each hidden square" },
          { image: minesweeperFilterShot, caption: "A filter in layer 3 that learned to light up on mines" },
        ],
      },
      {
        title: "Training it",
        figures: [
          { image: minesweeperTrainingShot, caption: "Backpropagation on a batch of 256 positions at a time" },
          { image: minesweeperLossShot, caption: "Loss on the test positions (right) falling as it trains" },
        ],
      },
    ],
  },
  {
    // TODO — user: confirm the abstract and captions (written from the repo's
    // README and code)
    slug: "catapult",
    name: "Catapult Physics Simulator",
    period: "August – September 2026",
    tags: ["Python", "Pygame", "Pygbag"],
    demo: "https://sandmanfan.itch.io/catapult-simulation",
    // Screenshots of the game itself, run from its source with scripted input,
    // each pixel doubled (it draws at 1100×620). The hero stops above the
    // controls box, whose → arrows the default font can't draw.
    image: catapultHeroShot,
    abstract:
      "I wrote this catapult simulation by hand in Python with Pygame, physics engine included, and did all the drafting and calculations for it myself. You pull the arm back and let go. The arm swings forward like a damped spring, and the launch speed comes from the energy of the falling counterweight. Once the load leaves the basket it flies under gravity and air drag, then bounces and rolls to a stop. There are six things to throw, from a soccer ball to an anvil, each with its own mass, drag and bounce. It runs in the browser on itch.io.",
    highlights: [
      "Hand-wrote the simulation and its physics engine in Python with Pygame, doing all the drafting and calculations myself: the counterweight launch, the arm's swing as a damped oscillator, and flight with gravity, air drag, bounces and rolling friction.",
      "Adopted by 2 of my high school physics teachers who use it in their classes to demonstrate projectile motion.",
    ],
    galleries: [
      {
        title: "The simulation",
        link: { href: "https://sandmanfan.itch.io/catapult-simulation", label: "Play it on itch.io ↗" },
        figures: [
          { image: catapultTitleShot, caption: "The title screen: projectile-motion equations chalked on graph paper" },
          {
            image: catapultPickerShot,
            caption: "Six things to throw, each with its own mass, drag and bounce",
          },
          {
            image: catapultPullShot,
            caption: "Pulling the arm back, with the launch speed worked out live from the counterweight's drop",
          },
          { image: catapultBounceShot, caption: "A soccer ball bouncing along, its path traced behind it" },
          {
            image: catapultStoppedShot,
            caption: "Where the watermelon stopped, with the throw's distance, height, time and impact speed",
          },
        ],
      },
    ],
  },
];

/** every project has a page of its own, in the grid's order */
export const PROJECT_PAGES = PROJECTS;

/* ── experience ─────────────────────────────────────────────────────────────── */

export type Role = {
  slug: string;
  /** the title held, exactly as the résumé has it */
  role: string;
  /** what it was about, beside the dates — two research roles share a
   *  title, so this is what tells them apart */
  project?: string;
  /** the one line the role's page leads with */
  blurb: string;
  /** the role's page, in depth — paragraphs between the lead and the
   *  bullets. TODO — user: write these; the page reads fine without */
  story?: string[];
  /** where, and under whom */
  place?: string;
  /** display dates, as the résumé writes them */
  start: string;
  end: string;
  stack?: string[];
  bullets: string[];
  /** the work itself, when it's out in the world */
  link?: string;
  /** the role's picture, imported from `src/assets/experience`, shown 16:10
   *  (a 4:3 photo loses a little off its top and bottom) — a placeholder
   *  stands in until there is one */
  image?: StaticImageData;
  /** the pictures on the role's own page, a section for each set, as on a
   *  project's page */
  galleries?: Gallery[];
  /** the paper behind a research role: its page shows it in full
   *  (`sections/research/`) between the lead and the bullets */
  paper?: ResearchPaper;
};

/** In résumé order, lead role first. Bullets are the résumé's own words.
 *  Each `slug` is its page's address: `/experience/{slug}`. */
export const EXPERIENCE: Role[] = [
  {
    slug: "findver",
    project: "FinDVer",
    image: findverPhoto,
    paper: FINDVER_PAPER,
    blurb: "Financial claim verification: a multi-agent pipeline that matches cloud-only accuracy at about half the cost",
    role: "Lead Student Researcher/First Author",
    place: "Supervised by Prof. Zhen Bi, Huzhou Normal University",
    start: "June 2026",
    end: "Present",
    stack: ["Python", "Ollama", "DeepSeek API", "NumPy", "LaTeX"],
    bullets: [
      "Designed and built a multi-agent pipeline for automated financial claim verification on the FinDVer benchmark, matching cloud-only accuracy at ~50% of inference cost across 1,700 held-out claims.",
      "Architected the routing system and run loop that decide whether each claim goes to a local 3B/7B model or a cloud API call.",
      "Created two custom verification skills for the pipeline that further cut cloud calls by 20% while continuing to tie cloud-only accuracy.",
      "Built a BM25 retriever that retrieves 75.2% of gold evidence, 5.4 points above the best published retrieval model on FinDVer.",
    ],
  },
  {
    slug: "trace",
    project: "TRACE",
    image: tracePhoto,
    blurb: "TRACE: text-to-image steering that cuts attack success by nearly half at about 1% latency",
    role: "Research Assistant/Co-author",
    place: "Under Prof. Zhen Bi, Huzhou Normal University",
    start: "May 2026",
    end: "Present",
    stack: ["PyTorch", "scikit-learn", "NumPy", "LlamaGuard/XGuard", "Hugging Face Diffusers"],
    bullets: [
      "Co-developed TRACE, a text-to-image steering framework triggering sparse-autoencoder steering only at high-risk denoising steps.",
      "Cut attack success rate by nearly 50% on two test models at ~1% latency overhead, using only 48 MB of added weights.",
      "Trained 50+ per-layer linear risk probes and selected the most predictable layer by AUPRC score and SAE reconstruction error (FVU).",
      "Built the projection and mean-pooling, compressing activations 256× (512 KB → 2 KB), enabling a single-pass sweep across all layers.",
    ],
  },
  {
    slug: "c3m",
    project: "C3M",
    // the paper's Fig. 2, its overview of C3M (see `c3m.ts`)
    image: c3mOverview,
    paper: C3M_PAPER,
    blurb: "C3M: a multimodal memory framework for long-horizon AI agents",
    role: "Research Assistant/Co-author",
    place: "Under Prof. Zhen Bi, Huzhou Normal University",
    start: "August 2026",
    end: "Present",
    // the released code's own (github.com/HuzhouNLP/C3M), which has no PyTorch
    // or Transformers in it
    stack: ["Python", "FAISS", "NumPy", "Pillow", "OpenAI SDK"],
    bullets: [
      "Co-developed C3M, a multimodal memory framework maintaining a 36-entry, 6,144-token active index for long-horizon AI agents.",
      "Achieved 73%/68% accuracy on the MemLens benchmark at 32K/64K token histories, beating the next best baseline by 9/3%.",
      "Built the evaluation pipeline that feeds MemLens' 789 questions in session order, testing 5 task types across 3 context lengths.",
      "Implemented the confidence-thresholded rule deciding if new memories merge, update, or stay separate from existing entries.",
    ],
  },
  {
    slug: "uw-spais",
    project: "UW SPAIS",
    // the team's logo, centred on a white 16:10 card
    image: spaisLogo,
    // TODO — user: confirm the title and captions
    galleries: [
      {
        title: "With the team",
        figures: [
          { image: spaisRobotPhoto, caption: "Testing control algorithms" },
          { image: spaisTeamPhoto, caption: "The SPAIS team" },
        ],
      },
    ],
    blurb: "Computer vision for a precision-spraying farm robot",
    // the team's goal (the bullets say what the user did). The tagline is the
    // one on the team's own slides. TODO — user: finish the farmers sentence
    story: [
      "SPAIS, the Sustainable Physical AI Society, is a University of Waterloo design team bringing AI into the real world for a sustainable future. Right now we're building a precision-spraying robot for crops like strawberries: it sprays pesticide only on the plants that need it, rather than over the whole field. We work closely with local farmers.",
    ],
    role: "Software Engineer",
    // "a University of Waterloo design team" is in the story, just under it
    place: "Perception and Vision team, Sustainable Physical AI Society",
    // TODO — user: confirm the start date
    start: "Sept 2026",
    end: "Present",
    stack: ["OpenCV", "PyTorch"],
    bullets: [
      "Developing the vision pipeline for a precision-spraying farm robot, using OpenCV to detect crops, flag outliers, and guide its steering.",
      "Training PyTorch models to detect weeds and diseased crops like strawberries, so the robot’s arm can remove or spray the right plants.",
    ],
  },
  {
    slug: "it-technician",
    image: itTechnicianPhoto,
    blurb: "Hardware and software support for a ~2,000-student school",
    role: "IT Technician",
    place: "Burnaby South Secondary, BC",
    start: "Sept 2025",
    end: "June 2026",
    bullets: [
      "Resolved 100+ hardware and software issues at a ~2,000-student school over 9 months; issues ranged from printer connectivity problems, login and authentication failures, corrupted file recovery, and physical repairs including broken monitor arms.",
    ],
  },
  {
    slug: "web-developer",
    project: "Hit with Luke",
    image: hitWithLukeShot,
    // Luke's address and the client's name, phone and address are blurred
    // in the pictures, so no one's details are on the page
    galleries: [
      {
        title: "From outline to bookings",
        figures: [
          { image: hitWithLukeOutlineShot, caption: "Luke's outline for the website" },
          { image: hitWithLukeRequestShot, caption: "A hit request from a client, sent through the site's booking form" },
        ],
      },
    ],
    blurb: "Websites for a tennis coach and an MMA gym",
    role: "Freelance Web Developer",
    place: "Clients: Hit with Luke and Team RUFF Training Center",
    start: "Oct 2026",
    end: "Present",
    stack: ["Next.js", "React", "TypeScript", "Tailwind CSS", "Resend"],
    // the first is the user's own line. TODO — user: confirm the second,
    // drafted from the client-website-1 repo
    bullets: [
      "Built sites for a tennis coach (hitwithluke.com) and an MMA gym (teamrufftrainingcenter.com), landing the coach 3 clients in 2 months.",
      "Built the coach's site in Next.js and Tailwind CSS, with a booking form that emails him through Resend, so every request reaches his phone with the visitor's details and preferred time.",
    ],
    link: "https://hitwithluke.com",
  },
  {
    slug: "private-tutor",
    image: privateTutorPhoto,
    blurb: "Python, C++, math and science for 6+ students in Grades 5 to 12",
    role: "Private Tutor",
    start: "Oct 2024",
    end: "Present",
    bullets: [
      "Taught Python and C++ fundamentals alongside math and science to 6+ students in Grades 5–12, breaking down technical concepts for students with no prior programming background.",
    ],
  },
];

/* ── about: the roll ─────────────────────────────────────────────────────────── */

/** A frame on the About page's roll of film — and the print it lifts out as
 *  when it's clicked. Stills are imported from `src/assets/about`; clips and
 *  voice notes are served from `public/about`. Until a frame has its picture
 *  it shows as an unexposed one. */
export type Shot = {
  slug: string;
  /** the photo's caption: printed on the film's edge under the frame, and
   *  over the print */
  label: string;
  /** what the voice note says, word for word — shown under the print, and
   *  followed along as it plays */
  caption?: string;
  /** the frame's picture, 4:3 — and the clip's first frame, if it has one */
  image?: StaticImageData;
  /** `/about/{slug}.mp4`: a few seconds that loop silently in the print */
  clip?: string;
  /** `/about/{slug}.m4a` — or `"clip"` when the clip's own sound is the voice
   *  note (the intro, talking to camera) */
  voice?: string;
  /** each word's start, in seconds, for when following at an even pace drifts */
  cues?: number[];
};

/** In the roll's order. Each label is the photo's file name. */
export const ROLL: Shot[] = [
  { slug: "breakfast", label: "breakfast!", image: breakfastPhoto },
  { slug: "canola-flowers", label: "canola flowers", image: canolaFlowersPhoto },
  { slug: "champions", label: "champions!", image: championsPhoto },
  { slug: "chongching-26", label: "Chongching 26", image: chongchingPhoto },
  { slug: "florida-25", label: "Florida 25", image: floridaPhoto },
  { slug: "gym-sesh", label: "gym sesh", image: gymSeshPhoto },
  { slug: "htv-26", label: "HTV 26", image: htvPhoto },
  { slug: "hunaglong-26", label: "Hunaglong 26", image: hunaglongPhoto },
  { slug: "jc-in-action", label: "jc in action", image: jcInActionPhoto },
  { slug: "meta", label: "Meta", image: metaPhoto },
  { slug: "mma", label: "MMA", image: mmaPhoto },
  { slug: "pb-cookies", label: "PB cookies", image: pbCookiesPhoto },
  { slug: "pineapple-buns", label: "pineapple buns", image: pineappleBunsPhoto },
  { slug: "shanghai-26", label: "Shanghai 26", image: shanghaiPhoto },
  { slug: "sunset", label: "sunset", image: sunsetPhoto },
  { slug: "what-a-view", label: "what a view", image: whatAViewPhoto },
];

/* ── awards ──────────────────────────────────────────────────────────────────── */

/** what stands on the About page's trophy shelves for an award */
export type AwardObject =
  | "cup"
  | "medal"
  | "plaque"
  | "certificate"
  | "rosette"
  | "cups"
  | "glass"
  | "plate"
  | "podium"
  | "globe"
  | "haul";

export type Award = {
  /** ISO date (YYYY-MM-DD), or just the year — sorts the list; its year is
   *  shown */
  date?: string;
  /** competition / organiser, or which of its events */
  org?: string;
  title: string;
  /** the placing, short — the big line on the award's label */
  rank: string;
  summary?: string;
  object: AwardObject;
};

// TODO — user: confirm each rank and which object stands for it
export const AWARDS: Award[] = [
  {
    date: "2025-04-01",
    org: "AAPT",
    title: "PhysicsBowl",
    rank: "1st",
    summary: "1st regionally, top 80 worldwide.",
    object: "cup",
  },
  {
    date: "2025-05-01",
    org: "Waterloo CEMC",
    title: "Canadian Computing Competition",
    rank: "Top 20",
    summary: "Nationally, Junior division.",
    object: "medal",
  },
  {
    date: "2025-02-01",
    org: "Waterloo CEMC",
    title: "Fermat Mathematics Contest",
    rank: "Top 10",
    summary: "Regionally.",
    object: "plaque",
  },
  {
    date: "2026-04-01",
    org: "Waterloo CEMC",
    title: "Euclid Mathematics Contest",
    rank: "Top 25%",
    object: "certificate",
  },
  {
    date: "2025-06-01",
    org: "Academic",
    title: "AP Scholar",
    rank: "Distinction",
    summary: "Also on the Principal's List.",
    object: "rosette",
  },
];

/** tennis's awards, and how that came about, with the parts of it to stress
 *  (word for word as they are in it) */
// TODO — user: the story in your own words
export const TENNIS: { story: readonly string[]; stressed: readonly string[]; awards: Award[] } = {
  story: [
    "I only picked up tennis when COVID shut basketball down, so everyone I played had years on me.",
    "Just practising more wasn't going to close that gap.",
    "So I worked out exactly what was costing me matches, fixed it, and went looking for the next thing, all while keeping up with school.",
    "A few years later I was top 3 in the province, and it's still how I learn everything.",
  ],
  stressed: ["COVID shut basketball down", "top 3 in the province"],
  awards: [
    { rank: "Champion", title: "BC Junior Provincials", org: "U16 & U18", date: "2025", object: "cups" },
    { rank: "Champion", title: "Junior Stanley Park Open", org: "Doubles", date: "2025", object: "glass" },
    { rank: "Runner-up", title: "BC Junior Provincials", org: "Doubles", date: "2025", object: "plate" },
    { rank: "Top 3", title: "Provincial ranking", date: "2024", summary: "And top 30 in Canada.", object: "podium" },
    { rank: "World-ranked", title: "ITF Juniors", summary: "Competed internationally.", object: "globe" },
    { rank: "30+", title: "Tournament wins", object: "haul" },
  ],
};

/* ── about: something else about me, after the tennis ────────────────────────── */

/** one of the roll's photos */
export const photoOf = (slug: string) => {
  const shot = ROLL.find((one) => one.slug === slug);
  if (!shot?.image) throw new Error(`no photo called ${slug}`);
  return { slug, label: shot.label, image: shot.image };
};

export const KITCHEN = {
  // TODO — user: made up. What's really on the list
  list: { title: "To buy", items: ["flour", "butter", "eggs", "peanut butter"] },
  // TODO — user: made up, all three of them. How you really make each
  recipes: [
    { photo: "pb-cookies", needs: "peanut butter, butter, sugar, flour, an egg", steps: ["Stir it all together.", "Roll into balls and press them flat.", "Bake till the edges brown."] },
    { photo: "pineapple-buns", needs: "flour, milk, yeast, butter, sugar, an egg", steps: ["Make the dough and let it rise.", "Lay the sweet crust on top and score it.", "Bake till golden."] },
    { photo: "breakfast", needs: "a flatbread, eggs, peppers", steps: ["Fry the peppers.", "Scramble in the eggs.", "Pile it all on, and fold."] },
  ],
};

export const PLACES = {
  title: "PLACES",
  // TODO — user: the order they come in is a guess. `at`: longitude, latitude
  // ("what a view" is from Brunswick Mountain, north of Vancouver)
  stops: [
    { photo: "florida-25", at: [-81.5, 27.2] },
    { photo: "what-a-view", at: [-123.2, 49.49] },
    { photo: "shanghai-26", at: [121.5, 31.2] },
    { photo: "hunaglong-26", at: [103.8, 32.7] },
    { photo: "chongching-26", at: [106.5, 29.6] },
  ],
};

/** the songs are the speaker's (`lib/playlist.ts`) */
export const MUSIC = {
  title: "MUSIC",
};

/** a stretch of my week: which day (Monday's 0), its hours, and what it is */
export type Slot = { day: number; from: number; to: number; what: string; tennis?: boolean };

// TODO — user: these are made up, to see how the week looks. The real days,
// hours and what each one is are still to come
export const SCHEDULE: readonly Slot[] = [
  ...[0, 1, 2, 3, 4].flatMap((day): Slot[] => [{ day, from: 9, to: 12, what: "Class" }, { day, from: 13, to: 15.5, what: "Class" }]),
  ...[0, 2, 4].map((day): Slot => ({ day, from: 17, to: 19.5, what: "Tennis", tennis: true })),
  ...[1, 3].map((day): Slot => ({ day, from: 16.5, to: 18, what: "Gym" })),
  ...[0, 1, 2, 3].map((day): Slot => ({ day, from: 20.5, to: 22, what: "Study" })),
  { day: 5, from: 9, to: 13, what: "Tennis", tennis: true },
  { day: 5, from: 15, to: 18, what: "Study" },
  { day: 6, from: 10, to: 12.5, what: "Tennis", tennis: true },
  { day: 6, from: 14, to: 19, what: "Study" },
];

export const SOCIALS = [
  { label: "GitHub", href: PROFILE.github },
  { label: "LinkedIn", href: PROFILE.linkedin },
  { label: "Email", href: `mailto:${PROFILE.email}` },
] as const;
