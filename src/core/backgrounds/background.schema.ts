export type BackgroundCategory =
  | 'cinematic-gradients'
  | 'luxury-dark'
  | 'abstract-animated'
  | 'light-glow'
  | 'particles-dust'
  | 'smoke-effects'
  | 'modern-geometric'
  | 'tech-futuristic';

export const BACKGROUND_CATEGORIES: ReadonlyArray<{ id: BackgroundCategory; label: string }> = [
  { id: 'cinematic-gradients', label: 'Cinematic Gradients' },
  { id: 'luxury-dark', label: 'Luxury Dark' },
  { id: 'abstract-animated', label: 'Abstract Animated' },
  { id: 'light-glow', label: 'Light & Glow' },
  { id: 'particles-dust', label: 'Particles & Dust' },
  { id: 'smoke-effects', label: 'Smoke-Inspired' },
  { id: 'modern-geometric', label: 'Modern Geometric' },
  { id: 'tech-futuristic', label: 'Tech & Futuristic' },
];

export interface BackgroundPreset {
  id: string;
  title: string;
  category: BackgroundCategory;
  description: string;
  compName: string;
  nativeAeTechnique: string;
  defaultColors: {
    primary: string;
    secondary: string;
    accent: string;
  };
  defaultDurationSeconds: number;
  defaultSpeed: number;
  defaultIntensity: number;
  tags: string[];
}
