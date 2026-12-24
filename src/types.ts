import type { ReactNode } from 'react';

export interface StepFrame {
  id: string;
  title: string;
  badge?: string;
  badgeTone?: 'cyan' | 'emerald' | 'amber' | 'rose' | 'indigo';
  description: string;
  highlightLines: number[];
  keyInsight?: string;
}

export interface PresetDef {
  id: string;
  label: string;
  shortLabel: string;
  subtitle: string;
  codeTitle: string;
  code: string[];
  steps: StepFrame[];
  renderStage: (stepIndex: number) => ReactNode;
  renderInteractiveFooter?: () => ReactNode;
}

export interface ModuleDef {
  id: string;
  chapter: string;
  code: string;
  title: string;
  shortTitle: string;
  summary: string;
  googleDocUrl: string;
  presets: PresetDef[];
}
