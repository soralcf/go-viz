import { MONO, SANS, SvgDefs } from '../components/SvgHelpers';
import type { ModuleDef } from '../types';

function CancelTreeStage({ step }: { step: number }) {
  // Tree:
  // Root: Background() (emptyCtx struct{}, 0 alloc)
  //  ├─ cancelCtx A (WithCancelCause, children: {timerB, valueC})
  //  │    ├─ timerCtx B (WithTimeout 2s — if child asks 5s, pruned directly to cancelCtx!)
  //  │    └─ valueCtx C (key="traceID", val="abc") → lookup walks UP!
  // step 0: Derive tree & emptyCtx zero-alloc (Go 1.21+)
  // step 1: timerCtx pruning rule (child deadline > parent deadline -> degenerates to cancelCtx!)
  // step 2: valueCtx immutable upward linked list O(N) lookup
  // step 3: cancel(errCause) -> closes done, recursively cancels children, unbinds from parent!
  const pruned = step === 1;
  const lookup = step === 2;
  const canceled = step === 3;

  return (
    <svg viewBox="0 0 780 390" role="img" aria-label="Go Context 派生树、剪枝与级联取消广播">
      <SvgDefs idPrefix="m33-ctx" />

      {/* Root: Background() */}
      <rect x="270" y="16" width="240" height="54" rx="10" fill="#F0F9FF" stroke="#00ADD8" strokeWidth="1.8" />
      <text x="390" y="38" textAnchor="middle" fontFamily={MONO} fontSize="12" fontWeight="700" fill="#007D9C">
        context.Background()
      </text>
      <text x="390" y="57" textAnchor="middle" fontFamily={SANS} fontSize="10.5" fill="#475569">
        Go 1.21+ emptyCtx struct{`{}`}（零堆分配）
      </text>

      {/* Edge Root -> cancelCtx */}
      <line x1="390" y1="70" x2="390" y2="108" stroke={canceled ? '#E11D48' : '#64748B'} strokeWidth="1.8" markerEnd="url(#m33-ctx-arrow-slate)" />

      {/* Node A: cancelCtx */}
      <rect
        x="182"
        y="112"
        width="416"
        height="72"
        rx="11"
        fill={canceled ? '#FFF1F2' : '#EEF2FF'}
        stroke={canceled ? '#E11D48' : '#4F46E5'}
        strokeWidth={canceled ? 2.4 : 1.8}
        className="viz-anim"
      />
      <text x="390" y="134" textAnchor="middle" fontFamily={MONO} fontSize="12" fontWeight="700" fill={canceled ? '#BE123C' : '#3730A3'}>
        cancelCtx (WithCancelCause · deadline=2s)
      </text>
      <text x="390" y="155" textAnchor="middle" fontFamily={MONO} fontSize="10.8" fill={canceled ? '#E11D48' : '#4338CA'}>
        {canceled ? 'done = closedchan · err = Canceled · cause = ErrTimeout' : 'children: map[canceler]struct{}{ timerB, afterFuncD }'}
      </text>
      <text x="390" y="173" textAnchor="middle" fontFamily={SANS} fontSize="10.2" fill="#475569">
        {canceled ? '① 关 done 广播 ② 递归取消 children ③ 解锁从父节点解绑' : 'done 采用 atomic.Value 惰性分配（未调用 Done() 零 chan 开销）'}
      </text>

      {/* Edges down to 3 children */}
      <line x1="290" y1="184" x2="144" y2="232" stroke={canceled ? '#E11D48' : pruned ? '#D97706' : '#64748B'} strokeWidth="1.8" markerEnd={canceled ? 'url(#m33-ctx-arrow-rose)' : 'url(#m33-ctx-arrow-slate)'} />
      <line x1="390" y1="184" x2="390" y2="232" stroke={lookup ? '#059669' : canceled ? '#E11D48' : '#64748B'} strokeWidth="1.8" markerEnd={lookup ? 'url(#m33-ctx-arrow-emerald)' : 'url(#m33-ctx-arrow-slate)'} />
      <line x1="490" y1="184" x2="636" y2="232" stroke={canceled ? '#E11D48' : '#64748B'} strokeWidth="1.8" markerEnd={canceled ? 'url(#m33-ctx-arrow-rose)' : 'url(#m33-ctx-arrow-slate)'} />

      {/* Upward lookup arrow on valueCtx */}
      {lookup && (
        <path
          d="M 412 234 L 412 188"
          fill="none"
          stroke="#059669"
          strokeWidth="2.4"
          markerEnd="url(#m33-ctx-arrow-emerald)"
        />
      )}

      {/* Child 1: timerCtx pruning */}
      <rect
        x="24"
        y="236"
        width="234"
        height="134"
        rx="11"
        fill={canceled ? '#FFF1F2' : pruned ? '#FFFBEB' : '#FFFFFF'}
        stroke={canceled ? '#E11D48' : pruned ? '#D97706' : '#CBD5E1'}
        strokeWidth={pruned || canceled ? 2.2 : 1.4}
        className="viz-anim"
      />
      <text x="40" y="260" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill={pruned ? '#B45309' : '#0F172A'}>
        WithTimeout(parent, 5s)
      </text>
      <text x="40" y="282" fontFamily={SANS} fontSize="11" fontWeight="700" fill={canceled ? '#E11D48' : '#D97706'}>
        {canceled ? '级联取消 + timer.Stop() 释放!' : '剪枝优化：父 2s 早于子 5s！'}
      </text>
      <text x="40" y="304" fontFamily={SANS} fontSize="10.8" fill="#475569">
        直接退化为普通 cancelCtx，省去
      </text>
      <text x="40" y="322" fontFamily={SANS} fontSize="10.8" fill="#475569">
        time.Timer 分配与定时堆开销！
      </text>
      <text x="40" y="350" fontFamily={MONO} fontSize="10.2" fill="#007D9C">
        必配 defer cancel() 防定时滞留
      </text>

      {/* Child 2: valueCtx */}
      <rect
        x="274"
        y="236"
        width="232"
        height="134"
        rx="11"
        fill={lookup ? '#ECFDF5' : '#FFFFFF'}
        stroke={lookup ? '#059669' : '#CBD5E1'}
        strokeWidth={lookup ? 2.2 : 1.4}
        className="viz-anim"
      />
      <text x="290" y="260" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill="#047857">
        valueCtx（不可变单向链表）
      </text>
      <text x="290" y="282" fontFamily={MONO} fontSize="11" fill="#0F172A">
        key: traceKey{`{}`} → "tr-981"
      </text>
      <text x="290" y="304" fontFamily={SANS} fontSize="10.8" fill="#475569">
        查找沿父指针循环向上回溯 O(N)，
      </text>
      <text x="290" y="322" fontFamily={SANS} fontSize="10.8" fill="#475569">
        天然并发读安全；Key 必用私有类型
      </text>
      <text x="290" y="350" fontFamily={MONO} fontSize="10.2" fill="#059669">
        WithoutCancel(ctx): 留值断取消
      </text>

      {/* Child 3: Go 1.21+ AfterFunc */}
      <rect
        x="522"
        y="236"
        width="234"
        height="134"
        rx="11"
        fill={canceled ? '#FFF1F2' : '#FFFFFF'}
        stroke={canceled ? '#E11D48' : '#CBD5E1'}
        strokeWidth={canceled ? 2 : 1.4}
        className="viz-anim"
      />
      <text x="538" y="260" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill="#3730A3">
        Go 1.21+: context.AfterFunc
      </text>
      <text x="538" y="282" fontFamily={SANS} fontSize="11" fontWeight="700" fill={canceled ? '#E11D48' : '#4F46E5'}>
        {canceled ? '自动在新协程触发清理回调!' : '零常驻监听协程的清理钩子'}
      </text>
      <text x="538" y="304" fontFamily={SANS} fontSize="10.8" fill="#475569">
        直接作为 canceler 挂进父 children，
      </text>
      <text x="538" y="322" fontFamily={SANS} fontSize="10.8" fill="#475569">
        替代老式 go func(){`{<-ctx.Done()}`}
      </text>
      <text x="538" y="350" fontFamily={MONO} fontSize="10.2" fill="#4338CA">
        stop() 成功返回 true 则免触发
      </text>
    </svg>
  );
}

export const module33Context: ModuleDef = {
  id: '3.3-context',
  chapter: '第三章 · 并发编程、同步原语与并发容器',
  code: '3.3',
  title: 'Go Context 底层原理',
  shortTitle: 'Context 底层',
  summary: '直观展示 Context 派生树结构、timerCtx 剪枝退化、valueCtx 向上回溯与 Go 1.21+ Cause / AfterFunc / WithoutCancel。',
  googleDocUrl:
    'https://docs.google.com/document/d/1JjVrTMY16LS0YmhW_SpDb_ZtsawM3FSuhXArBbF9laI/edit',
  presets: [
    {
      id: 'cancel-tree',
      label: '派生树、timerCtx 剪枝与级联取消广播',
      shortLabel: '派生树与取消',
      subtitle: '向下 children 级联广播、向上链表查值解绑与 Go 1.21+ AfterFunc',
      codeTitle: 'context_tree.go',
      code: [
        'root := context.Background() // Go 1.21+ 零大小 emptyCtx',
        'ctxA, cancel := context.WithTimeoutCause(root, 2*time.Second, ErrBiz)',
        'defer cancel()',
        '// 父截止 2s 早于子 5s → 自动剪枝退化为 cancelCtx!',
        'ctxB, cancelB := context.WithTimeout(ctxA, 5*time.Second)',
        'defer cancelB()',
        'ctxC := context.WithValue(ctxA, traceKey{}, "tr-981")',
        'stop := context.AfterFunc(ctxA, cleanup) // 零常驻监听协程',
        '_ = stop; _ = ctxC',
      ],
      steps: [
        {
          id: 'tree',
          title: '构建派生树：向上查值解绑，向下 children 广播',
          badge: '建议性取消',
          badgeTone: 'cyan',
          description:
            'Context 接口仅暴露 Deadline/Done/Err/Value 四个只读幂等方法；Go 1.21 起 Background()/TODO() 重构为零大小 struct{} 实现零堆分配。',
          highlightLines: [1, 2, 3],
          keyInsight: 'propagateCancel 通过 parentCancelCtx 穿透中间 valueCtx，直接挂到最近的标准 cancelCtx 父节点。',
        },
        {
          id: 'prune',
          title: 'timerCtx 剪枝优化：父截止更早时免建定时器',
          badge: 'timerCtx 剪枝',
          badgeTone: 'amber',
          description:
            '当子 WithTimeout(5s) 的截止时间晚于父节点（2s）时，源码直接剪枝退化为普通 cancelCtx，避免创建多余的底层 time.Timer。',
          highlightLines: [4, 5, 6],
          keyInsight: '无论是否剪枝，调用 WithCancel/WithTimeout 后都务必配 defer cancel() 防止父树引用滞留。',
        },
        {
          id: 'value',
          title: 'valueCtx 不可变链表：沿父链迭代 O(N) 查找',
          badge: '私有 Key 防碰撞',
          badgeTone: 'emerald',
          description:
            '每个 valueCtx 仅存一对可比较键值，天然并发读安全；现代标准库用循环迭代替代递归查找。异步审计任务可用 WithoutCancel 保留元数据同时剥离取消。',
          highlightLines: [7],
          keyInsight: '永远用包内非导出自定义类型（如 type traceKey struct{}）作 Key，严禁直接用裸 string。',
        },
        {
          id: 'broadcast',
          title: '触发 cancel()：关闭 done 广播、递归取消并解绑',
          badge: '级联广播',
          badgeTone: 'rose',
          description:
            'cancel() 持锁关闭 done（或复用全局 closedchan），递归取消全部子节点与 AfterFunc 回调，解锁后从父节点 children 中移除自己防内存泄漏。',
          highlightLines: [2, 8],
          keyInsight: 'Go 1.24+ 单测直接用 t.Context()；Go 1.26 起 signal.NotifyContext 支持通过 context.Cause 获取触发信号。',
        },
      ],
      renderStage: (step) => <CancelTreeStage step={step} />,
    },
  ],
};
