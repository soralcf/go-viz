import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Search, X } from 'lucide-react';
import { MODULES } from '../registry';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onSelect: (moduleId: string, presetId: string) => void;
  mastered: Set<string>;
}

interface SearchItem {
  key: string;
  moduleId: string;
  moduleCode: string;
  moduleTitle: string;
  chapter: string;
  presetId: string;
  presetLabel: string;
  subtitle: string;
  searchable: string;
}

const ALL_ITEMS: SearchItem[] = MODULES.flatMap((m) =>
  m.presets.map((p) => ({
    key: `${m.id}__${p.id}`,
    moduleId: m.id,
    moduleCode: m.code,
    moduleTitle: m.shortTitle,
    chapter: m.chapter,
    presetId: p.id,
    presetLabel: p.label,
    subtitle: p.subtitle,
    searchable: [
      m.code,
      m.title,
      m.shortTitle,
      m.summary,
      p.label,
      p.subtitle,
      ...p.steps.map((s) => `${s.title} ${s.badge ?? ''}`),
    ]
      .join(' ')
      .toLowerCase(),
  }))
);

export function CommandPalette({
  open,
  onClose,
  onSelect,
  mastered,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ALL_ITEMS;
    const parts = q.split(/\s+/);
    return ALL_ITEMS.filter((item) =>
      parts.every((part) => item.searchable.includes(part))
    );
  }, [query]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIdx(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIdx((i) => Math.min(Math.max(0, results.length - 1), i + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx((i) => Math.max(0, i - 1));
      } else if (e.key === 'Enter' && results[activeIdx]) {
        e.preventDefault();
        const item = results[activeIdx];
        onSelect(item.moduleId, item.presetId);
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, results, activeIdx, onSelect, onClose]);

  if (!open) return null;

  return (
    <div className="cmdk-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="cmdk-modal" onClick={(e) => e.stopPropagation()}>
        <div className="cmdk-input-row">
          <Search size={16} color="#64748B" />
          <input
            ref={inputRef}
            type="text"
            className="cmdk-input"
            placeholder="搜索专题或考点关键词（如 swiss、runnext、写屏障、synctest、三索引）..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button type="button" className="cmdk-close" onClick={onClose} aria-label="关闭搜索">
            <X size={16} />
          </button>
        </div>

        <div className="cmdk-list">
          {results.length === 0 ? (
            <div className="cmdk-empty">未找到匹配场景，试试输入 gmp / gc / slice / map / defer / mutex</div>
          ) : (
            results.map((item, idx) => {
              const isDone = mastered.has(item.key);
              return (
                <button
                  key={item.key}
                  type="button"
                  className={`cmdk-item ${idx === activeIdx ? 'active' : ''}`}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => {
                    onSelect(item.moduleId, item.presetId);
                    onClose();
                  }}
                >
                  <div className="cmdk-item-main">
                    <span className="cmdk-code">{item.moduleCode}</span>
                    <div className="cmdk-texts">
                      <div className="cmdk-title">
                        <span>{item.moduleTitle}</span>
                        <span className="cmdk-sep">·</span>
                        <span>{item.presetLabel}</span>
                      </div>
                      <div className="cmdk-sub">{item.subtitle}</div>
                    </div>
                  </div>
                  {isDone && <CheckCircle2 size={15} color="#059669" style={{ flexShrink: 0 }} />}
                </button>
              );
            })
          )}
        </div>

        <div className="cmdk-footer">
          <span>↑↓ 选择 · Enter 跳转 · Esc 关闭</span>
          <span>共匹配 {results.length} / {ALL_ITEMS.length} 个场景</span>
        </div>
      </div>
    </div>
  );
}
