// Inline mirror of src/content/work/*.md for the e2e tests. Playwright's loader cannot import the
// content collection (astro:content) or modules that import .png files, so these values are copied.
// tests/unit/content.test.ts checks the real content files against the copy doc.

export interface CaseFixture {
  slug: string;
  title: string;
  answer: string;
  chips: string[];
  /** Index labels in page order: Summary, Problem, each decision label, Outcome. */
  index: string[];
  /** The large text on each outcome card; `value` is set on numeric (count-up) cards. */
  outcomes: { big: string; value?: number }[];
  next: { href: string; title: string };
  /** Callout legend text on decision 1 (empty when it has none). */
  callouts: string[];
  /** x/y (% of the screenshot) of each callout, same order as `callouts`. */
  calloutPos: { x: number; y: number }[];
  /** Decision visuals are portrait phone screens. */
  portrait: boolean;
  /** Decisions, counted from 1, that show a video instead of a screenshot. */
  videos?: number[];
  /** Number of "Read the reasoning" folds. */
  folds: number;
  /** The hero is a video (with a poster) instead of a panning screenshot. */
  heroVideo?: boolean;
  /** The link to a live build at the end of the outcome, if the case has one. */
  tryIt?: { href: string; label: string };
}

export const CASES: CaseFixture[] = [
  {
    slug: 'auto-qa',
    title: 'Auto QA',
    answer: 'Replaced manual, inconsistent conversation audits with a transparent, human-in-the-loop AI quality platform built for both evaluators and support agents.',
    chips: ['UX Designer', 'Kapture CX', '2025'],
    index: [
      'Summary',
      'Problem',
      'Legible AI & Evidence-Linked Scoring',
      'No-Code Rubric Builder & Calibration',
      'Agent Agency & Growth Loops',
      'Enterprise Batch Scale',
      'Outcome',
    ],
    outcomes: [{ big: '100%', value: 100 }, { big: 'Trusted human-in-the-loop AI' }, { big: 'Multi-unit enterprise scalability' }],
    next: { href: '/work/employee-experience', title: 'Employee Experience Platform' },
    callouts: ['Conversation Transcript', 'Score', 'Evaluation Report'],
    calloutPos: [{ x: 25, y: 40 }, { x: 55, y: 16 }, { x: 70, y: 62 }],
    portrait: false,
    folds: 0,
  },
  {
    slug: 'employee-experience',
    title: 'Employee Experience Platform',
    answer: 'Unified fragmented HR, messaging, and workflow tools into a single role-adaptive AI workspace built for four distinct employee personas.',
    chips: ['UX Designer', 'Kapture CX', '2025'],
    index: [
      'Summary',
      'Problem',
      'Role-Adaptive IA & Progressive Disclosure',
      'Four Core Product Surfaces',
      'Design-Layer Permissions & 60+ Component System',
      'Outcome',
    ],
    outcomes: [{ big: '~25%', value: 25 }, { big: '~30%', value: 30 }, { big: 'Scalable multi-persona foundation' }],
    next: { href: '/work/wiseway', title: 'WiseWay' },
    callouts: [],
    calloutPos: [],
    portrait: false,
    folds: 0,
  },
  {
    slug: 'wiseway',
    title: 'WiseWay',
    answer: 'Redesigned ride-hailing from the ground up for older adults—prioritizing cognitive ease, human fallback, and caregiver visibility over speed.',
    chips: ['UX Designer', '2024'],
    index: [
      'Summary',
      'Problem',
      'WCAG AA Visual System & 3-Step Booking Flow',
      'Voice-Assisted Input & Health Shortcuts',
      'Caregiver Mode & Human Trust Signals',
      'Outcome',
    ],
    outcomes: [{ big: 'Validated 3-step booking flow in usability testing' }, { big: '100%', value: 100 }, { big: 'End-to-end dual-sided prototype' }],
    next: { href: '/work/hospital-booking', title: 'Hospital Booking' },
    callouts: [],
    calloutPos: [],
    portrait: true,
    folds: 0,
  },
  {
    slug: 'hospital-booking',
    title: 'Hospital Booking',
    answer: 'Redesigned how patients book a hospital appointment: three short steps, two details to fill in, and a pass that tells them when to arrive.',
    chips: ['UX Designer', 'Self-initiated concept'],
    index: [
      'Summary',
      'Problem',
      'Start with the doctor, not the form',
      'Give an arrival time, not a vague slot',
      'Turn the confirmation into a pass',
      'Let people choose their text size',
      'Outcome',
    ],
    outcomes: [{ big: '2', value: 2 }, { big: '3', value: 3 }, { big: 'A working prototype' }],
    next: { href: '/work/auto-qa', title: 'Auto QA' },
    callouts: [],
    calloutPos: [],
    portrait: true,
    videos: [1],
    folds: 0,
    tryIt: { href: 'https://shija-booking-prototype.vercel.app', label: 'Try the live prototype' },
    heroVideo: true,
  },
];
