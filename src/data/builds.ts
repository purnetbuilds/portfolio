import type { ImageMetadata } from 'astro';
// Stand-in images until Task 7 captures real app screens.
import calora from '../assets/tiles/auto-qa.png';
import pca from '../assets/tiles/employee-experience.png';
import spendsmart from '../assets/tiles/healthcare.png';

export type BuildColor = 'sage' | 'plum' | 'orange' | 'ink';

export interface BuildApp {
  kind: 'app';
  id: string;
  title: string;
  description: string;
  href: string;
  color: BuildColor;
  image: ImageMetadata;
  imageAlt: string;
}

export interface ProcessCard {
  kind: 'process';
  id: 'how-i-build';
  title: string;
  steps: string[];
  color: 'ink';
}

export type Build = BuildApp | ProcessCard;

export const builds: Build[] = [
  {
    kind: 'app',
    id: 'calora',
    title: 'Calora',
    description: 'Dessert shop with AI recommendations and search.',
    href: '/build-lab/calora.html',
    color: 'sage',
    image: calora,
    imageAlt: 'Calora storefront home screen',
  },
  {
    kind: 'app',
    id: 'pca',
    title: 'Post Call Analysis',
    description: 'No-code dashboard builder for call insights.',
    href: '/build-lab/pca.html',
    color: 'plum',
    image: pca,
    imageAlt: 'Post Call Analysis dashboard builder',
  },
  {
    kind: 'app',
    id: 'spendsmart',
    title: 'SpendSmart',
    description: 'Financial advisor powered by Claude.',
    href: '/build-lab/spendsmart.html',
    color: 'orange',
    image: spendsmart,
    imageAlt: 'SpendSmart spending insights screen',
  },
  {
    kind: 'process',
    id: 'how-i-build',
    title: 'How I build',
    steps: ['Claude Code', 'Figma', 'GitHub', 'Vercel'],
    color: 'ink',
  },
];
