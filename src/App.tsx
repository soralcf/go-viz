import { useEffect, useMemo, useState } from 'react';
import { PlayerShell } from './components/PlayerShell';
import {
  CHAPTERS,
  findChapterByModuleId,
  findModule,
  MODULES,
  TOTAL_PRESETS,
} from './registry';

interface RouteState {
  moduleId: string;
  presetId: string | null;
  step: number;
  embed: boolean;
  capture: boolean;
  autoplay: boolean;
}

function parseRoute(): RouteState {
  const rawHash = window.location.hash.replace(/^#\/?/, '');
  const [pathPart, hashQuery = ''] = rawHash.split('?');
  const searchParams = new URLSearchParams(
    hashQuery || window.location.search.replace(/^\?/, '')
  );

  const moduleId = pathPart || MODULES[0].id;
  const presetId = searchParams.get('preset');
  const stepNum = Number(searchParams.get('step') ?? '0');

  return {
    moduleId,
    presetId,
    step: Number.isFinite(stepNum) && stepNum >= 0 ? stepNum : 0,
    embed: searchParams.get('embed') === '1',
    capture: searchParams.get('capture') === '1',
    autoplay: searchParams.get('autoplay') === '1',
  };
}

function buildHash(moduleId: string, presetId: string, embed: boolean): string {
  const params = new URLSearchParams();
  params.set('preset', presetId);
  if (embed) params.set('embed', '1');
  return `#/${moduleId}?${params.toString()}`;
}

export function App() {
  const [route, setRoute] = useState<RouteState>(parseRoute);

  useEffect(() => {
    const onHashChange = () => setRoute(parseRoute());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const activeModule = useMemo(
    () => findModule(route.moduleId),
    [route.moduleId]
  );

  const activeChapter = useMemo(
    () => findChapterByModuleId(activeModule.id),
    [activeModule.id]
  );

  const activePreset = useMemo(() => {
    return (
      activeModule.presets.find((p) => p.id === route.presetId) ??
      activeModule.presets[0]
    );
  }, [activeModule, route.presetId]);

  const navigate = (moduleId: string, presetId?: string) => {
    const targetMod = findModule(moduleId);
    const targetPreset = presetId ?? targetMod.presets[0].id;
    window.location.hash = buildHash(targetMod.id, targetPreset, route.embed);
  };

  const shellClass = [
    'app-shell',
    route.embed ? 'mode-embed' : '',
    route.capture ? 'mode-capture' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={shellClass}>
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-badge">Go</div>
            <div>
              <div className="brand-title">Go 底层原理交互动画实验室</div>
              <div className="brand-sub">
                soralcf/go-viz · 全 6 阶段 {MODULES.length} 篇专题 · {TOTAL_PRESETS} 个交互场景
              </div>
            </div>
          </div>

          <nav className="chapter-nav" aria-label="章节切换">
            {CHAPTERS.map((ch) => (
              <button
                key={ch.id}
                type="button"
                className={`chapter-tab ${ch.id === activeChapter.id ? 'active' : ''}`}
                onClick={() => navigate(ch.modules[0].id)}
              >
                {ch.shortLabel}
              </button>
            ))}
          </nav>
        </div>

        <div className="subbar">
          <div className="subbar-inner">
            <span className="subbar-label">{activeChapter.title}</span>
            <nav className="module-nav" aria-label="专题导航">
              {activeChapter.modules.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`module-pill ${m.id === activeModule.id ? 'active' : ''}`}
                  onClick={() => navigate(m.id)}
                >
                  <span className="module-pill-code">{m.code}</span>
                  <span>{m.shortTitle}</span>
                </button>
              ))}
            </nav>
          </div>
        </div>
      </header>

      <main className="main-container">
        <PlayerShell
          module={activeModule}
          preset={activePreset}
          onSelectPreset={(presetId) => navigate(activeModule.id, presetId)}
          initialStep={route.step}
          autoplay={route.autoplay}
          isCapture={route.capture}
        />
      </main>

      {!route.embed && !route.capture && (
        <footer className="site-footer">
          <span>快捷键：← 上一步 · → 下一步 · Space 播放/暂停</span>
          <span>支持 ?embed=1 极简嵌入模式与 ?preset=... 直达任意专题场景</span>
        </footer>
      )}
    </div>
  );
}
