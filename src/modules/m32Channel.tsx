import { useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { MONO, SANS, SvgDefs } from '../components/SvgHelpers';
import type { ModuleDef } from '../types';

function ChannelLiveSandbox() {
  const CAP = 4;
  const [buf, setBuf] = useState<(string | null)[]>(['A', 'B', null, null]);
  const [sendx, setSendx] = useState(2);
  const [recvx, setRecvx] = useState(0);
  const [qcount, setQcount] = useState(2);
  const [closed, setClosed] = useState(false);
  const [sendq, setSendq] = useState<string[]>([]);
  const [seq, setSeq] = useState(2);
  const [log, setLog] = useState('点击 Send / Recv / Close，实时操作 make(chan string, 4) 的环形队列与 sendq');

  const nextChar = () => String.fromCharCode(65 + (seq % 26));

  const doSend = () => {
    const val = nextChar();
    if (closed) {
      setLog(`PANIC: send on closed channel! 向已关闭的 Channel 发送 "${val}" 直接触发 panic`);
      return;
    }
    setSeq((n) => n + 1);
    if (qcount < CAP) {
      const nextBuf = [...buf];
      nextBuf[sendx] = val;
      setBuf(nextBuf);
      setSendx((sendx + 1) % CAP);
      setQcount(qcount + 1);
      setLog(`ch <- "${val}"：写入 buf[${sendx}]，sendx → ${(sendx + 1) % CAP}，qcount = ${qcount + 1}`);
    } else {
      setSendq((q) => [...q, val]);
      setLog(`缓冲已满 (qcount=4)！新协程携带 "${val}" 封装为 sudog 挂入 sendq 并 gopark 阻塞`);
    }
  };

  const doRecv = () => {
    if (qcount > 0) {
      const val = buf[recvx];
      const nextBuf = [...buf];
      if (sendq.length > 0) {
        const [headVal, ...rest] = sendq;
        nextBuf[recvx] = headVal;
        setBuf(nextBuf);
        setSendq(rest);
        const nr = (recvx + 1) % CAP;
        setRecvx(nr);
        setSendx(nr);
        setLog(`<-ch 读走 "${val}" (ok=true)，并顺手将 sendq 队首 "${headVal}" 拷入 buf[${recvx}] 后 goready 唤醒，严守 FIFO!`);
      } else {
        nextBuf[recvx] = null;
        setBuf(nextBuf);
        setRecvx((recvx + 1) % CAP);
        setQcount(qcount - 1);
        setLog(`<-ch 读走 buf[${recvx}]="${val}" (ok=true)，recvx → ${(recvx + 1) % CAP}，qcount = ${qcount - 1}`);
      }
    } else if (closed) {
      setLog('<-ch：缓冲区已读尽且 closed=1 → 立即返回零值 "" 与 ok=false（永不阻塞）');
    } else {
      setLog('<-ch：缓冲为空且未关闭 → 当前协程将封装 sudog 挂入 recvq 并 gopark 阻塞');
    }
  };

  const doClose = () => {
    if (closed) {
      setLog('PANIC: close of closed channel! 重复 close 直接触发 panic');
      return;
    }
    setClosed(true);
    const woken = sendq.length;
    setSendq([]);
    setLog(
      woken > 0
        ? `close(ch)：置 closed=1，解锁后唤醒 sendq 中 ${woken} 个写协程（全部立即触发 panic!）`
        : 'close(ch)：置 closed=1，后续读完残留数据后将持续返回零值 (ok=false)'
    );
  };

  const doReset = () => {
    setBuf(['A', 'B', null, null]);
    setSendx(2);
    setRecvx(0);
    setQcount(2);
    setClosed(false);
    setSendq([]);
    setSeq(2);
    setLog('已重置为 make(chan string, 4) 初始态（含 A, B）');
  };

  return (
    <div>
      <div className="sandbox-title">
        <SlidersHorizontal size={15} color="#007D9C" />
        <span>交互实验室：hchan 环形缓冲 (cap=4) + sendq 实时操作台</span>
      </div>
      <div className="sandbox-row" style={{ marginBottom: 10 }}>
        <div className="sandbox-btn-group">
          <button type="button" className="mini-btn primary" onClick={doSend}>Send("{nextChar()}")</button>
          <button type="button" className="mini-btn" onClick={doRecv}>Recv()</button>
          <button type="button" className="mini-btn danger" onClick={doClose}>Close()</button>
          <button type="button" className="mini-btn" onClick={doReset}>重置</button>
        </div>
        <span className="sandbox-pill">
          qcount={qcount}/4 · sendx={sendx} · recvx={recvx} · closed={closed ? 1 : 0}
        </span>
        {sendq.length > 0 && (
          <span className="sandbox-pill warn">sendq 挂起: [{sendq.join(', ')}]</span>
        )}
      </div>
      <div className="chan-ring-strip">
        {buf.map((v, i) => (
          <div key={i} className={`chan-slot-cell ${v ? 'filled' : ''}`}>
            <span className="chan-slot-idx">buf[{i}]</span>
            <span className="chan-slot-val">{v ?? '_'}</span>
            <span className="chan-slot-ptr">
              {i === recvx && i === sendx ? 'R/S' : i === recvx ? 'recvx' : i === sendx ? 'sendx' : ''}
            </span>
          </div>
        ))}
      </div>
      <div className="sandbox-log">{log}</div>
    </div>
  );
}

function HchanRingStage({ step }: { step: number }) {
  // step 0: hchan layout (buf ring [4], sendx=0, recvx=0, qcount=0, recvq, sendq, lock)
  // step 1: buffered sends A, B, C, D -> sendx wraps to 0, qcount=4 (FULL!)
  // step 2: G5 sends E on full chan -> packaged as sudog in sendq + gopark()!
  // step 3: G6 recvs -> reads buf[0](A), copies G5's E directly into buf[0], advances BOTH recvx & sendx, goready(G5)! (FIFO!)
  const ring =
    step === 0
      ? ['_', '_', '_', '_']
      : step === 1 || step === 2
        ? ['A', 'B', 'C', 'D']
        : ['E', 'B', 'C', 'D'];
  const sendx = step === 3 ? 1 : 0;
  const recvx = step === 3 ? 1 : 0;
  const qcount = step === 0 ? 0 : 4;
  const hasParkedSender = step === 2;
  const fifoDirect = step === 3;

  return (
    <svg viewBox="0 0 780 390" role="img" aria-label="Go Channel hchan 环形队列与 sudog 阻塞唤醒">
      <SvgDefs idPrefix="m32-ch" />

      {/* Main hchan container */}
      <rect x="20" y="16" width="740" height="248" rx="12" fill="#F8FAFC" stroke="#00ADD8" strokeWidth="1.8" />
      <text x="36" y="40" fontFamily={MONO} fontSize="12.5" fontWeight="700" fill="#007D9C">
        runtime.hchan（堆分配 · runtime.mutex 保护）
      </text>
      <rect x="524" y="23" width="220" height="24" rx="6" fill="#E0F7FC" />
      <text x="634" y="39" textAnchor="middle" fontFamily={MONO} fontSize="11" fontWeight="700" fill="#007D9C">
        qcount={qcount}  dataqsiz=4  closed=0
      </text>

      {/* Ring Buffer (4 slots) */}
      <text x="36" y="72" fontFamily={SANS} fontSize="12" fontWeight="700" fill="#334155">
        环形缓冲区 buf [4]string（sendx={sendx}, recvx={recvx}）
      </text>
      {ring.map((val, idx) => {
        const x = 36 + idx * 110;
        const isNewE = fifoDirect && idx === 0;
        const filled = val !== '_';
        return (
          <g key={idx}>
            <rect
              x={x}
              y="84"
              width="98"
              height="70"
              rx="9"
              fill={isNewE ? '#D1FAE5' : filled ? '#E0F7FC' : '#FFFFFF'}
              stroke={isNewE ? '#059669' : filled ? '#00ADD8' : '#CBD5E1'}
              strokeWidth={isNewE ? 2.4 : 1.5}
              className="viz-anim"
            />
            <text x={x + 49} y="102" textAnchor="middle" fontFamily={MONO} fontSize="10" fill="#64748B">buf[{idx}]</text>
            <text x={x + 49} y="130" textAnchor="middle" fontFamily={MONO} fontSize="18" fontWeight="800" fill={isNewE ? '#047857' : filled ? '#0F172A' : '#CBD5E1'}>
              {val}
            </text>
            <text x={x + 49} y="147" textAnchor="middle" fontFamily={MONO} fontSize="9.5" fontWeight="700" fill={idx === recvx ? '#4F46E5' : '#64748B'}>
              {idx === sendx && idx === recvx ? 'sendx / recvx' : ''}
            </text>
          </g>
        );
      })}

      {/* Right side inside hchan: sendq & recvq */}
      <rect
        x="492"
        y="74"
        width="252"
        height="82"
        rx="10"
        fill={hasParkedSender ? '#FFF1F2' : '#FFFFFF'}
        stroke={hasParkedSender ? '#E11D48' : '#CBD5E1'}
        strokeWidth={hasParkedSender ? 2.2 : 1.3}
        className="viz-anim"
      />
      <text x="506" y="96" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill={hasParkedSender ? '#BE123C' : '#334155'}>
        sendq (waitq 发送等待队列)
      </text>
      <text x="506" y="118" fontFamily={MONO} fontSize="11" fill={hasParkedSender ? '#E11D48' : '#64748B'}>
        {hasParkedSender
          ? 'sudog{ g: G5, elem: &"E" }'
          : fifoDirect
            ? 'G5 已出队 → goready(G5) 唤醒!'
            : '(空)'}
      </text>
      <text x="506" y="140" fontFamily={SANS} fontSize="10.5" fill="#475569">
        {hasParkedSender ? '缓冲区满 → gopark() 挂起 G5' : '封装 G 与元素指针的双向链表'}
      </text>

      <rect x="492" y="168" width="252" height="78" rx="10" fill="#FFFFFF" stroke="#CBD5E1" />
      <text x="506" y="190" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill="#3730A3">
        recvq (waitq 接收等待队列)
      </text>
      <text x="506" y="212" fontFamily={SANS} fontSize="10.8" fill="#475569">
        若 recvq 非空，chansend 直接走
      </text>
      <text x="506" y="230" fontFamily={MONO} fontSize="10.8" fontWeight="700" fill="#4F46E5">
        sendDirect() 跨栈拷贝绕过 buf!
      </text>

      {/* Bottom inside hchan: FIFO direct copy note */}
      <rect
        x="36"
        y="170"
        width="438"
        height="76"
        rx="10"
        fill={fifoDirect ? '#ECFDF5' : '#FFFFFF'}
        stroke={fifoDirect ? '#059669' : '#E2E8F0'}
        strokeWidth={fifoDirect ? 2 : 1.2}
        className="viz-anim"
      />
      <text x="50" y="194" fontFamily={SANS} fontSize="11.3" fontWeight="700" fill={fifoDirect ? '#047857' : '#334155'}>
        {fifoDirect
          ? '精妙设计：G6 读走 "A" 后，直接把 sendq 队首 G5 的 "E" 填入 buf[0]！'
          : 'makechan 三分支分配优化（含指针 vs noscan）'}
      </text>
      <text x="50" y="216" fontFamily={SANS} fontSize="11" fill="#475569">
        {fifoDirect
          ? '同时推进 recvx=1 与 sendx=1，随后 goready(G5) — 既免去 G5 醒来再次争锁，'
          : '无缓冲/struct{} 只分 hchan；无指针类型一次性连续分配 hchan+buf (noscan 免 GC 扫)；'}
      </text>
      <text x="50" y="234" fontFamily={SANS} fontSize="11" fill={fifoDirect ? '#059669' : '#475569'} fontWeight={fifoDirect ? '700' : '400'}>
        {fifoDirect
          ? '又严格保证了 A → B → C → D → E 的 FIFO 顺序！'
          : '含指针元素分开分配，配合 GC 写屏障精准扫描 buf。'}
      </text>

      {/* Bottom 3x3 Behavior Matrix Summary */}
      <rect x="20" y="280" width="740" height="92" rx="12" fill="#EEF2FF" stroke="#C7D2FE" />
      <text x="38" y="304" fontFamily={SANS} fontSize="12.5" fontWeight="700" fill="#3730A3">
        Channel 3×3 行为铁律速记（nil / 活跃 / 已关闭）
      </text>
      {[
        { x: 38, t: '写 (ch <- x)', v: 'nil: 永久阻塞 | closed: PANIC', col: '#E11D48' },
        { x: 282, t: '读 (<-ch)', v: 'nil: 永久阻塞 | closed: 读尽返零值', col: '#059669' },
        { x: 526, t: '关 (close)', v: 'nil: PANIC | closed: PANIC', col: '#D97706' },
      ].map((m) => (
        <g key={m.t}>
          <rect x={m.x} y="316" width="218" height="44" rx="7" fill="#FFFFFF" stroke={m.col} />
          <text x={m.x + 10} y="334" fontFamily={MONO} fontSize="11" fontWeight="700" fill={m.col}>{m.t}</text>
          <text x={m.x + 10} y="352" fontFamily={SANS} fontSize="10.2" fill="#334155">{m.v}</text>
        </g>
      ))}
    </svg>
  );
}

function CloseSelectStage({ step }: { step: number }) {
  // step 0: closechan — lock -> closed=1 -> drain recvq & sendq into local glist -> UNLOCK -> goready all!
  // step 1: selectgo — pollorder (fastrand shuffle for fairness) + lockorder (sort by hchan addr -> no AB-BA deadlock!)
  const isSelect = step === 1;
  return (
    <svg viewBox="0 0 780 390" role="img" aria-label="closechan 防死锁唤醒与 selectgo 排序加锁">
      <SvgDefs idPrefix="m32-cs" />

      {/* Top: closechan */}
      <rect x="22" y="18" width="736" height="168" rx="12" fill={!isSelect ? '#ECFDF5' : '#F8FAFC'} stroke={!isSelect ? '#059669' : '#CBD5E1'} strokeWidth={!isSelect ? 2 : 1.3} className="viz-anim" />
      <text x="38" y="44" fontFamily={SANS} fontSize="13" fontWeight="700" fill="#065F46">
        closechan(c) 四步安全广播：为什么必须「先解锁 c.lock，再批量 goready」？
      </text>
      {[
        { x: 38, n: '① 置 closed=1', s: '持锁禁止新写入', col: '#00ADD8' },
        { x: 214, n: '② 摘空队列', s: 'recvq/sendq 链入 glist', col: '#4F46E5' },
        { x: 390, n: '③ unlock(&c.lock)', s: '释放通道锁防死锁!', col: '#D97706' },
        { x: 566, n: '④ 批量 goready', s: '读者返零值 · 写者 panic', col: '#059669' },
      ].map((b, i) => (
        <g key={b.n}>
          <rect x={b.x} y="62" width="160" height="62" rx="9" fill="#FFFFFF" stroke={b.col} strokeWidth="1.6" />
          <text x={b.x + 80} y="87" textAnchor="middle" fontFamily={MONO} fontSize="11.5" fontWeight="700" fill={b.col}>{b.n}</text>
          <text x={b.x + 80} y="109" textAnchor="middle" fontFamily={SANS} fontSize="10.5" fill="#475569">{b.s}</text>
          {i < 3 && <line x1={b.x + 162} y1="93" x2={b.x + 172} y2="93" stroke="#64748B" strokeWidth="1.8" markerEnd="url(#m32-cs-arrow-slate)" />}
        </g>
      ))}
      <text x="38" y="152" fontFamily={SANS} fontSize="11.5" fill="#065F46">
        核心原因：goready 涉及改写 G 状态与调度器操作（甚至可能触发栈缩容/回调），若在持有 c.lock 时执行极易引发锁顺序死锁。
      </text>

      {/* Bottom: selectgo */}
      <rect x="22" y="204" width="736" height="168" rx="12" fill={isSelect ? '#EEF2FF' : '#F8FAFC'} stroke={isSelect ? '#4F46E5' : '#CBD5E1'} strokeWidth={isSelect ? 2 : 1.3} className="viz-anim" />
      <text x="38" y="230" fontFamily={SANS} fontSize="13" fontWeight="700" fill="#3730A3">
        selectgo 多路复用双序列：随机公平 + 杜绝 AB-BA 死锁
      </text>

      <rect x="38" y="246" width="338" height="106" rx="9" fill="#FFFFFF" stroke="#00ADD8" strokeWidth="1.5" />
      <text x="54" y="270" fontFamily={MONO} fontSize="12" fontWeight="700" fill="#007D9C">1. pollorder（轮询序：洗牌随机）</text>
      <text x="54" y="294" fontFamily={SANS} fontSize="11.5" fill="#334155">用 fastrandn 随机打乱所有 case 下标，</text>
      <text x="54" y="314" fontFamily={SANS} fontSize="11.5" fill="#334155">多路同时就绪时按伪随机选中一个执行，</text>
      <text x="54" y="334" fontFamily={SANS} fontSize="11.5" fontWeight="700" fill="#007D9C">避免固定靠前的分支永远饿死后方分支！</text>

      <rect x="398" y="246" width="342" height="106" rx="9" fill="#FFFFFF" stroke="#4F46E5" strokeWidth="1.5" />
      <text x="414" y="270" fontFamily={MONO} fontSize="12" fontWeight="700" fill="#3730A3">2. lockorder（加锁序：按 hchan 地址排序）</text>
      <text x="414" y="294" fontFamily={SANS} fontSize="11.5" fill="#334155">堆排序统一按 hchan 内存地址升序加锁、</text>
      <text x="414" y="314" fontFamily={SANS} fontSize="11.5" fill="#334155">逆序解锁并自动去重同一 Channel，</text>
      <text x="414" y="334" fontFamily={SANS} fontSize="11.5" fontWeight="700" fill="#4F46E5">彻底消灭两协程同时 select(chA,chB) 的 AB-BA 死锁！</text>
    </svg>
  );
}

export const module32Channel: ModuleDef = {
  id: '3.2-channel',
  chapter: '第三章 · 并发编程、同步原语与并发容器',
  code: '3.2',
  title: 'Go Channel 底层原理',
  shortTitle: 'Channel 底层',
  summary: '深度演示 hchan 环形队列、sendDirect 跨栈直拷、sudog 阻塞 FIFO 唤醒、closechan 防死锁与 selectgo 排序加锁。',
  googleDocUrl:
    'https://docs.google.com/document/d/1N32r-pv8YTcAEkqv-MMQnXSdGdYL0Ff5LUCajtC6N2c/edit',
  presets: [
    {
      id: 'hchan-ring',
      label: 'hchan 环形缓冲、sendDirect 与 sudog 阻塞唤醒',
      shortLabel: 'hchan 环形队列',
      subtitle: '缓冲区满时如何挂起发送者，以及接收时如何兼顾零重锁与严格 FIFO',
      codeTitle: 'runtime/chan.go',
      code: [
        'ch := make(chan string, 4) // 堆分配 hchan + [4]string',
        '// 1. 连续写入 A, B, C, D 填满环形缓冲 (qcount=4)',
        'ch <- "A"; ch <- "B"; ch <- "C"; ch <- "D"',
        '// 2. G5 再次写入 "E"：缓冲满 → 封装 sudog 入 sendq + gopark',
        'go func() { ch <- "E" }()',
        '// 3. G6 读取：拿走 buf[0]="A"，顺手把 G5 的 "E" 拷入 buf[0]!',
        'v := <-ch // v == "A", sendx=recvx=1, goready(G5)',
      ],
      steps: [
        {
          id: 'init',
          title: 'makechan 初始化堆上 hchan 与环形数组',
          badge: 'hchan + waitq',
          badgeTone: 'cyan',
          description:
            'hchan 由环形缓冲区（buf/qcount/dataqsiz/sendx/recvx）、双向等待队列（recvq/sendq）与内部互斥锁组成。',
          highlightLines: [1],
          keyInsight: '无指针元素连续一次性分配 hchan+buf（noscan 免 GC 扫）；Go 1.23+ hchan 内嵌 timer 字段支持同步定时器。',
        },
        {
          id: 'fill',
          title: '连续写入 A/B/C/D 填满环形缓冲，sendx 回绕至 0',
          badge: 'qcount == 4',
          badgeTone: 'indigo',
          description:
            '若此时有等待的接收者（recvq 非空），chansend 会走 sendDirect 跨栈直拷绕过 buf；无接收者则依次拷入 buf[sendx] 并回绕。',
          highlightLines: [2, 3],
          keyInsight: '非阻塞路径（select + default）进入 chansend/chanrecv 会先做无锁原子快路径判定，失败直接返回。',
        },
        {
          id: 'park',
          title: 'G5 写入 "E"：缓冲已满，封装 sudog 入 sendq 并 gopark',
          badge: '用户态挂起',
          badgeTone: 'rose',
          description:
            '此时无法写入 buf，运行时将 G5 和 &"E" 封装为 sudog 挂入 sendq 尾端，释放 c.lock 后调用 gopark 切换至 g0 让出当前 M。',
          highlightLines: [4, 5],
          keyInsight: 'Channel 阻塞发生在用户态调度器，不会阻塞 OS 内核线程 M，M 立刻继续运行 P 上的其他就绪协程。',
        },
        {
          id: 'fifo',
          title: 'G6 读取 "A"：顺手把 G5 的 "E" 写入 buf[0] 并唤醒 G5',
          badge: '严格 FIFO 零重锁',
          badgeTone: 'emerald',
          description:
            'chanrecv 取出 buf[0]="A" 后发现 sendq 非空，直接把队首 G5 的 "E" 拷入刚腾空的 buf[0]，同步前移 recvx/sendx 并 goready(G5)。',
          highlightLines: [6, 7],
          keyInsight: '这样 G5 醒来无需重新争锁，且保证了 A→B→C→D→E 严格先进先出，绝不会让后来的协程插队！',
        },
      ],
      renderStage: (step) => <HchanRingStage step={step} />,
      renderInteractiveFooter: () => <ChannelLiveSandbox />,
    },
    {
      id: 'close-select',
      label: 'closechan 广播解锁 & selectgo 排序防死锁',
      shortLabel: 'close & selectgo',
      subtitle: '为什么关闭通道要先解锁再唤醒，以及 select 如何用双序列兼顾公平与无死锁',
      codeTitle: 'close_and_select.go',
      code: [
        '// closechan: 持锁摘空 recvq/sendq → unlock → 批量 goready',
        'close(ch)',
        '',
        '// selectgo 同时监听多路 Channel：',
        'select {',
        'case v := <-chA: // pollorder 洗牌随机轮询防饥饿',
        'case chB <- x:   // lockorder 按 hchan 地址升序加锁防死锁',
        '}',
      ],
      steps: [
        {
          id: 'closechan',
          title: 'closechan：先摘空队列、释放 c.lock，再批量唤醒',
          badge: '防锁顺序死锁',
          badgeTone: 'emerald',
          description:
            '关闭通道时先在锁内设 closed=1 并将 recvq/sendq 全部转移到本地链表 glist，随后先解锁 c.lock，再循环调用 goready 唤醒全部等待协程。',
          highlightLines: [1, 2],
          keyInsight: '唤醒后：所有阻塞在 recvq 的协程立即拿到零值与 ok=false；阻塞在 sendq 的协程立刻触发 panic。',
        },
        {
          id: 'selectgo',
          title: 'selectgo：pollorder 随机防饥饿 + lockorder 地址序防死锁',
          badge: '双序列核心',
          badgeTone: 'indigo',
          description:
            'selectgo 维护两张索引表：pollorder 通过洗牌保证多路就绪时随机公平；lockorder 按 hchan 地址升序统一加锁，彻底杜绝 AB-BA 死锁。',
          highlightLines: [4, 5, 6, 7, 8],
          keyInsight: '传递所有权与事件编排优先用 Channel；高频短临界区共享状态保护优先用 Mutex / atomic。',
        },
      ],
      renderStage: (step) => <CloseSelectStage step={step} />,
    },
  ],
};
