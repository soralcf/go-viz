import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Copy,
  ExternalLink,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import type { ModuleDef, PresetDef } from '../types';

interface PlayerShellProps {
  module: ModuleDef;
  preset: PresetDef;
  onSelectPreset: (presetId: string) => void;
  initialStep?: number;
  autoplay?: boolean;
  isCapture?: boolean;
  isMastered?: boolean;
  onToggleMastered?: () => void;
}

const GO_KEYWORDS = new Set([
  'func', 'for', 'range', 'var', 'const', 'type', 'struct', 'import',
  'return', 'if', 'else', 'map', 'chan', 'go', 'defer', 'package',
]);

const GO_BUILTINS = new Set([
  'make', 'new', 'len', 'cap', 'append', 'copy', 'delete', 'clear',
  'string', 'int', 'int8', 'int32', 'int64', 'uint8', 'uint64', 'byte',
  'rune', 'any', 'nil', 'true', 'false', 'unsafe', 'strings', 'slices',
]);

function highlightGoLine(line: string): ReactNode {
  if (!line) return ' ';
  // Separate trailing comment first (respecting string quotes)
  let inStr = false;
  let commentIdx = -1;
  for (let i = 0; i < line.length - 1; i++) {
    const ch = line[i];
    if (ch === '"' && line[i - 1] !== '\\') inStr = !inStr;
    if (!inStr && ch === '/' && line[i + 1] === '/') {
      commentIdx = i;
      break;
    }
  }
  const codePart = commentIdx >= 0 ? line.slice(0, commentIdx) : line;
  const commentPart = commentIdx >= 0 ? line.slice(commentIdx) : '';

  const tokens: ReactNode[] = [];
  const regex = /"(?:[^"\\]|\\.)*"|\b0x[0-9a-fA-F_]+\b|\b\d+\b|\b[A-Za-z_][A-Za-z0-9_]*\b/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;

  while ((m = regex.exec(codePart)) !== null) {
    if (m.index > last) {
      tokens.push(codePart.slice(last, m.index));
    }
    const word = m[0];
    if (word.startsWith('"')) {
      tokens.push(<span key={k++} className="tok-str">{word}</span>);
    } else if (/^(0x|\d)/.test(word)) {
      tokens.push(<span key={k++} className="tok-num">{word}</span>);
    } else if (GO_KEYWORDS.has(word)) {
      tokens.push(<span key={k++} className="tok-kw">{word}</span>);
    } else if (GO_BUILTINS.has(word)) {
      tokens.push(<span key={k++} className="tok-bi">{word}</span>);
    } else {
      tokens.push(word);
    }
    last = regex.lastIndex;
  }
  if (last < codePart.length) {
    tokens.push(codePart.slice(last));
  }
  if (commentPart) {
    tokens.push(<span key="cmt" className="tok-cmt">{commentPart}</span>);
  }
  return tokens;
}

export function PlayerShell({
  module,
  preset,
  onSelectPreset,
  initialStep = 0,
  autoplay = false,
  isCapture = false,
  isMastered = false,
  onToggleMastered,
}: PlayerShellProps) {
  const maxStep = preset.steps.length - 1;
  const clampedInitial = Math.max(0, Math.min(initialStep, maxStep));
  const [step, setStep] = useState(clampedInitial);
  const [playing, setPlaying] = useState(autoplay && !isCapture);
  const [speed, setSpeed] = useState<number>(1);
  const [toast, setToast] = useState<string | null>(null);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    setStep(Math.max(0, Math.min(initialStep, preset.steps.length - 1)));
    setPlaying(autoplay && !isCapture);
  }, [preset.id, initialStep, autoplay, isCapture, preset.steps.length]);

  useEffect(() => {
    if (!playing || isCapture) return;
    const ms = Math.round(2400 / speed);
    const timer = window.setInterval(() => {
      setStep((prev) => (prev >= maxStep ? 0 : prev + 1));
    }, ms);
    return () => window.clearInterval(timer);
  }, [playing, speed, maxStep, isCapture]);

  useEffect(() => {
    if (isCapture) return;
    const onKey = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setPlaying(false);
        setStep((s) => Math.min(maxStep, s + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setPlaying(false);
        setStep((s) => Math.max(0, s - 1));
      } else if (e.key === ' ') {
        e.preventDefault();
        setPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [maxStep, isCapture]);

  const safeStep = Math.max(0, Math.min(step, maxStep));
  const currentFrame = preset.steps[safeStep] ?? preset.steps[0];
  const toneClass = `tone-${currentFrame.badgeTone ?? 'cyan'}`;
  const progressPct = ((safeStep + 1) / preset.steps.length) * 100;

  const copyShareUrl = () => {
    const url = `${window.location.origin}${window.location.pathname}#/${module.id}?preset=${preset.id}`;
    navigator.clipboard?.writeText(url).then(() => {
      setToast('已复制该场景直达链接（可粘贴到 Google Doc）');
      window.setTimeout(() => setToast(null), 2200);
    });
  };

  return (
    <>
      <div className="module-header">
        <div>
          <div className="module-kicker">
            <span>{module.chapter}</span>
            <span>·</span>
            <span>{module.code}</span>
          </div>
          <h1 className="module-title">{module.title}</h1>
          <p className="module-summary">{module.summary}</p>
        </div>
        <div className="header-actions">
          {onToggleMastered && (
            <button
              type="button"
              className={`action-btn mastered-btn ${isMastered ? 'done' : ''}`}
              onClick={onToggleMastered}
            >
              {isMastered ? <CheckCircle2 size={14} /> : <Circle size={14} />}
              {isMastered ? '已掌握' : '标记掌握'}
            </button>
          )}
          <button type="button" className="action-btn" onClick={copyShareUrl}>
            <Copy size={14} />
            复制场景链接
          </button>
          <a
            className="action-btn primary"
            href={module.googleDocUrl}
            target="_blank"
            rel="noreferrer"
          >
            <ExternalLink size={14} />
            打开 Google Doc 精读
          </a>
        </div>
      </div>

      <div className="preset-bar" role="tablist" aria-label="动画场景切换">
        {module.presets.map((p) => (
          <button
            key={p.id}
            type="button"
            role="tab"
            aria-selected={p.id === preset.id}
            className={`preset-tab ${p.id === preset.id ? 'active' : ''}`}
            onClick={() => onSelectPreset(p.id)}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="player-card">
        <div className="player-grid">
          <div className="stage-pane">
            <div className="stage-header">
              <div className="stage-step-title">
                <span className="step-counter">
                  Step {safeStep + 1}/{preset.steps.length}
                </span>
                <span className="stage-step-heading" title={currentFrame.title}>
                  {currentFrame.title}
                </span>
              </div>
              {currentFrame.badge && (
                <span className={`tone-badge ${toneClass}`}>
                  {currentFrame.badge}
                </span>
              )}
            </div>

            <div
              className="svg-viewport"
              onTouchStart={(e) => {
                touchStartX.current = e.touches[0]?.clientX ?? null;
              }}
              onTouchEnd={(e) => {
                if (touchStartX.current === null) return;
                const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
                touchStartX.current = null;
                if (Math.abs(dx) < 42) return;
                setPlaying(false);
                if (dx < 0) setStep((s) => Math.min(maxStep, s + 1));
                else setStep((s) => Math.max(0, s - 1));
              }}
            >
              {preset.renderStage(safeStep)}
            </div>

            <div className="narration-box">
              <div className="narration-desc">{currentFrame.description}</div>
              <div className="key-insight">
                <Sparkles size={13} style={{ flexShrink: 0 }} />
                <span>
                  {currentFrame.keyInsight || preset.subtitle}
                </span>
              </div>
            </div>
          </div>

          <div className="code-pane">
            <div className="code-header">
              <span>{preset.codeTitle}</span>
              <div className="code-dots">
                <span className="code-dot" style={{ background: '#fb7185' }} />
                <span className="code-dot" style={{ background: '#fbbf24' }} />
                <span className="code-dot" style={{ background: '#34d399' }} />
              </div>
            </div>
            <div className="code-body">
              {preset.code.map((line, idx) => {
                const lineNo = idx + 1;
                const isActive = currentFrame.highlightLines.includes(lineNo);
                return (
                  <div
                    key={lineNo}
                    className={`code-line ${isActive ? 'active' : ''}`}
                  >
                    <span className="code-ln">{lineNo}</span>
                    <span>{highlightGoLine(line)}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="progress-track">
          <div
            className="progress-fill"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="controls-bar">
          <div className="playback-btns">
            <button
              type="button"
              className="ctrl-btn"
              disabled={step === 0}
              onClick={() => {
                setPlaying(false);
                setStep((s) => Math.max(0, s - 1));
              }}
            >
              <ChevronLeft size={15} />
              上一步
            </button>
            <button
              type="button"
              className="ctrl-btn play-btn"
              onClick={() => setPlaying((p) => !p)}
            >
              {playing ? <Pause size={15} /> : <Play size={15} />}
              {playing ? '暂停' : '自动播放'}
            </button>
            <button
              type="button"
              className="ctrl-btn"
              disabled={step === maxStep}
              onClick={() => {
                setPlaying(false);
                setStep((s) => Math.min(maxStep, s + 1));
              }}
            >
              下一步
              <ChevronRight size={15} />
            </button>
            <button
              type="button"
              className="ctrl-btn"
              title="重置到第一步"
              onClick={() => {
                setPlaying(false);
                setStep(0);
              }}
            >
              <RotateCcw size={14} />
            </button>
          </div>

          <div className="step-dots" aria-label="步骤进度条">
            {preset.steps.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                title={`Step ${idx + 1}: ${s.title}`}
                className={`step-dot ${idx === step ? 'active' : idx < step ? 'done' : ''}`}
                onClick={() => {
                  setPlaying(false);
                  setStep(idx);
                }}
              />
            ))}
          </div>

          <div className="speed-group" aria-label="播放速度">
            {[0.75, 1, 1.5].map((sp) => (
              <button
                key={sp}
                type="button"
                className={`speed-btn ${speed === sp ? 'active' : ''}`}
                onClick={() => setSpeed(sp)}
              >
                {sp}x
              </button>
            ))}
          </div>
        </div>

        {preset.renderInteractiveFooter && (
          <div className="sandbox-footer">
            {preset.renderInteractiveFooter()}
          </div>
        )}
      </div>

      {toast && <div className="toast">{toast}</div>}
    </>
  );
}
