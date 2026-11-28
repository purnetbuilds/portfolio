import type { ImageMetadata } from 'astro';
import calora from '../assets/builds/calora.png';
import pca from '../assets/builds/pca.png';
import spendsmart from '../assets/builds/spendsmart.png';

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
  description: string;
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
    imageAlt: 'Calora home screen with the headline Where every bite is a choice and cupcake cards',
  },
  {
    kind: 'app',
    id: 'pca',
    title: 'Post Call Analysis',
    description: 'No-code dashboard builder for call insights.',
    href: '/build-lab/pca.html',
    color: 'plum',
    image: pca,
    imageAlt: 'Post Call Analysis assistant screen asking how it can help, with a sidebar and prompt box',
  },
  {
    kind: 'app',
    id: 'spendsmart',
    title: 'SpendSmart',
    description: 'Financial advisor powered by Claude.',
    href: '/build-lab/spendsmart.html',
    color: 'orange',
    image: spendsmart,
    imageAlt: 'SpendSmart welcome screen reading Money that makes sense, with Create Account and Sign In buttons',
  },
  {
    kind: 'process',
    id: 'how-i-build',
    title: 'How I build',
    description: 'From first prompt to production, in one loop.',
    steps: ['Claude Code', 'Figma', 'GitHub', 'Vercel'],
    color: 'ink',
  },
];
