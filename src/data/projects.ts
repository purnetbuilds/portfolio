import type { ImageMetadata } from 'astro';
import autoQa from '../assets/tiles/auto-qa.png';
import employeeExperience from '../assets/tiles/employee-experience.png';
import wiseway from '../assets/tiles/wiseway.png';
import hospitalBooking from '../assets/tiles/hospital-booking.png';

export type TileColor = 'butter' | 'peach' | 'blush' | 'sand';

export interface Metric {
  prefix?: string;
  value?: number;
  suffix?: string;
  label: string;
}

export interface Project {
  id: string;
  index: string;
  title: string;
  /** Omit for no chip. */
  metric?: Metric;
  tags: string[];
  /** Omit for a non-link "coming soon" tile. */
  href?: string;
  note?: string;
  image: ImageMetadata;
  imageAlt: string;
  tile: TileColor;
  media: 'screen' | 'phone';
}

export function metricText(m: Metric): string {
  if (m.value === undefined) return m.label;
  return `${m.prefix ?? ''}${m.value}${m.suffix ?? ''} ${m.label}`;
}

export const projects: Project[] = [
  {
    id: 'auto-qa',
    index: '01',
    title: 'Auto QA',
    metric: { value: 100, suffix: '%', label: 'WORKFLOW ADOPTION' },
    tags: ['Enterprise SaaS', 'Human-in-the-loop'],
    href: '/work/auto-qa',
    image: autoQa,
    imageAlt: 'Auto QA dashboard showing conversation quality scores and agent trends',
    tile: 'butter',
    media: 'screen',
  },
  {
    id: 'employee-experience',
    index: '02',
    title: 'Employee Experience',
    metric: { prefix: '~', value: 25, suffix: '%', label: 'EMPLOYEE ADOPTION' },
    tags: ['Autonomous Workflows', 'LLM Architecture', 'Multi-persona'],
    href: '/work/employee-experience',
    image: employeeExperience,
    imageAlt: 'Employee Experience workspace with AI assistant, tasks and threads',
    tile: 'peach',
    media: 'screen',
  },
  {
    id: 'wiseway',
    index: '03',
    title: 'WiseWay',
    metric: { label: 'ACADEMIC CASE STUDY' },
    tags: ['Mobile UX', 'Senior-focused', 'Cognitive ease'],
    href: '/work/wiseway',
    image: wiseway,
    imageAlt: 'WiseWay cab booking app screen designed for senior riders',
    tile: 'blush',
    media: 'phone',
  },
  {
    id: 'hospital-booking',
    index: '04',
    title: 'Hospital Booking',
    metric: { label: 'SELF-INITIATED CONCEPT' },
    tags: ['Healthcare', 'Accessibility', 'Working prototype'],
    href: '/work/hospital-booking',
    image: hospitalBooking,
    imageAlt: 'Hospital homepage with appointment booking on a desktop, an iPad and a phone',
    tile: 'sand',
    media: 'screen',
  },
];
