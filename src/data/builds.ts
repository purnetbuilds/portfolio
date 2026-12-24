import type { ImageMetadata } from 'astro';
import calora from '../assets/builds/calora.png';
import pca from '../assets/builds/pca.png';
import spendsmart from '../assets/builds/spendsmart-home.png';

/** Colour of the stage behind the device: contrasts with the product, never matches it. */
export type BuildStage = 'powder' | 'apricot' | 'lemongrass' | 'lilac';

export interface BuildApp {
  kind: 'app';
  id: string;
  title: string;
  description: string;
  href: string;
  image: ImageMetadata;
  imageAlt: string;
  /** A few seconds of the live app in use (public/, VP9 WebM). Plays over the screenshot on hover, or in view on touch. */
  video: string;
  stage: BuildStage;
  /** Colour of the light ray that runs round the card border on hover. */
  ray: string;
  /** window = desktop app in a macOS-style browser window; phone = mobile app in a Pixel 10 frame. */
  device: { kind: 'window'; url: string } | { kind: 'phone'; insight: { label: string; payoff: string; action: string } };
}

export interface ProcessCard {
  kind: 'process';
  id: 'how-i-build';
  title: string;
  description: string;
  steps: string[];
  /** Lands on the About page top, then glides to Tools (see motion/about-arrive.ts). */
  href: string;
  cta: string;
  stage: BuildStage;
  ray: string;
}

export type Build = BuildApp | ProcessCard;

export const builds: Build[] = [
  {
    kind: 'app',
    id: 'calora',
    title: 'Calora',
    description: 'Cookie brand designed with fun micro interactions.',
    href: 'https://calora-ten.vercel.app/',
    image: calora,
    video: '/video/builds/calora.webm',
    imageAlt: 'Calora home screen: an open tin of raspberry heart cookies, with more cookies flying out',
    stage: 'powder',
    ray: '#E0447A',
    device: { kind: 'window', url: 'calora-ten.vercel.app' },
  },
  {
    kind: 'app',
    id: 'pca',
    title: 'Post Call Analysis',
    description: 'No-code dashboard builder for call insights.',
    href: 'https://pca-phi.vercel.app/',
    image: pca,
    video: '/video/builds/pca.webm',
    imageAlt: 'Post Call Analysis assistant screen asking how it can help, with a sidebar and prompt box',
    stage: 'apricot',
    ray: '#E0965C',
    device: { kind: 'window', url: 'pca-phi.vercel.app' },
  },
  {
    kind: 'app',
    id: 'spendsmart',
    title: 'SpendSmart',
    description: 'Financial advisor powered by Claude.',
    href: 'https://spendsmart-pink.vercel.app/',
    image: spendsmart,
    video: '/video/builds/spendsmart.webm',
    imageAlt: 'SpendSmart home dashboard showing ₹75.2K spent and ₹42K in EMIs, a monthly budget bar and spending insights',
    stage: 'lemongrass',
    ray: '#9DBB3A',
    device: { kind: 'phone', insight: {
      label: 'AI suggests',
      // From the app's data: 4 low-use subscriptions, ₹3,096 a month (src/lib/data/subscriptions.ts in SpendSmart).
      payoff: 'Save ₹3.1K a month',
      action: 'Cancel 4 subscriptions you barely use',
    } },
  },
  {
    kind: 'process',
    id: 'how-i-build',
    title: 'How I build',
    description: 'From first prompt to production, in one loop.',
    steps: ['Claude Code', 'Figma', 'GitHub', 'Vercel'],
    href: '/about?to=tools',
    cta: 'See my tools',
    stage: 'lilac',
    ray: '#8E7CC3',
  },
];
