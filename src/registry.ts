import { module11Basics } from './modules/m11Basics';
import { module12InitEscape } from './modules/m12InitEscape';
import { module13String } from './modules/m13String';
import { module14Slice } from './modules/m14Slice';
import { module15Map } from './modules/m15Map';
import { module21Interface } from './modules/m21Interface';
import { module22Reflect } from './modules/m22Reflect';
import { module23Defer } from './modules/m23Defer';
import { module31Concurrency } from './modules/m31Concurrency';
import { module32Channel } from './modules/m32Channel';
import { module33Context } from './modules/m33Context';
import { module34Sync } from './modules/m34Sync';
import { module35SyncMap } from './modules/m35SyncMap';
import { module41Gmp } from './modules/m41Gmp';
import { module42Memory } from './modules/m42Memory';
import { module43Gc } from './modules/m43Gc';
import { module51StyleGuide } from './modules/m51StyleGuide';
import { module52Testing } from './modules/m52Testing';
import { module53DesignPatterns } from './modules/m53DesignPatterns';
import { module54WebStorage } from './modules/m54WebStorage';
import { module55Microservices } from './modules/m55Microservices';
import { module61QuizReview } from './modules/m61QuizReview';
import { module62InterviewQa } from './modules/m62InterviewQa';
import type { ModuleDef } from './types';

export interface ChapterGroup {
  id: string;
  shortLabel: string;
  title: string;
  modules: ModuleDef[];
}

export const CHAPTERS: ChapterGroup[] = [
  {
    id: 'ch1',
    shortLabel: '一、基础容器',
    title: '第一章 · 基础语法与核心容器（1.1 ~ 1.5）',
    modules: [
      module11Basics,
      module12InitEscape,
      module13String,
      module14Slice,
      module15Map,
    ],
  },
  {
    id: 'ch2',
    shortLabel: '二、接口反射',
    title: '第二章 · 接口、反射与控制流底层（2.1 ~ 2.3）',
    modules: [module21Interface, module22Reflect, module23Defer],
  },
  {
    id: 'ch3',
    shortLabel: '三、并发同步',
    title: '第三章 · 并发编程、同步原语与并发容器（3.1 ~ 3.5）',
    modules: [
      module31Concurrency,
      module32Channel,
      module33Context,
      module34Sync,
      module35SyncMap,
    ],
  },
  {
    id: 'ch4',
    shortLabel: '四、运行时支柱',
    title: '第四章 · Go 运行时三大支柱（4.1 ~ 4.3）',
    modules: [module41Gmp, module42Memory, module43Gc],
  },
  {
    id: 'ch5',
    shortLabel: '五、工程生态',
    title: '第五章 · 工程实践、Web 与微服务生态（5.1 ~ 5.5）',
    modules: [
      module51StyleGuide,
      module52Testing,
      module53DesignPatterns,
      module54WebStorage,
      module55Microservices,
    ],
  },
  {
    id: 'ch6',
    shortLabel: '六、实战验收',
    title: '第六章 · 实战调优与高频面试验收（6.1 ~ 6.2）',
    modules: [module61QuizReview, module62InterviewQa],
  },
];

export const MODULES: ModuleDef[] = CHAPTERS.flatMap((c) => c.modules);

export const TOTAL_PRESETS = MODULES.reduce(
  (sum, m) => sum + m.presets.length,
  0
);

export function findModule(id: string | null | undefined): ModuleDef {
  return MODULES.find((m) => m.id === id) ?? MODULES[0];
}

export function findChapterByModuleId(moduleId: string): ChapterGroup {
  return (
    CHAPTERS.find((c) => c.modules.some((m) => m.id === moduleId)) ??
    CHAPTERS[0]
  );
}
