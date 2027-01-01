import { useMemo, useState } from "preact/hooks";
import { WidgetFrame } from "@/components/widgets/WidgetFrame";
import "./CrashTimeline.css";

type PhaseId = "all" | "baseline" | "stock-ram" | "stabilized";
type CategoryId = "all" | "crash" | "whea" | "bitflip" | "change" | "test";

interface BitFlipSpec {
  corruptedHex: string;
  validHex: string;
  bitIndex: number; // 0-indexed from LSB (e.g. 28, 30, 31)
  deltaHex: string;
  ramOffsetNote: string;
}

interface TimelineEvent {
  id: string;
  date: string;
  time?: string;
  isOvernight?: boolean;
  phase: Exclude<PhaseId, "all">;
  kind: "crash" | "whea" | "change" | "test-fail" | "test-pass" | "historical";
  title: string;
  badge: string;
  stateLabel: string;
  summary: string;
  details: {
    bugcheck?: string;
    process?: string;
    uptime?: string;
    evidence: string;
    takeaway: string;
  };
  isApic9Arc?: boolean;
  quietGapBefore?: {
    label: string;
    tone: "muted" | "warn" | "live";
  };
  bitFlip?: BitFlipSpec;
}

const PHASES: {
  id: Exclude<PhaseId, "all">;
  label: string;
  sub: string;
  metric: string;
  tone: "danger" | "warn" | "live";
  readout: string;
}[] = [
  {
    id: "baseline",
    label: "Phase 1 · 3600 MT/s",
    sub: "Baseline config",
    metric: "6 crashes · max quiet gap 11d",
    tone: "danger",
    readout: "PHASE 1 · 6 CRASHES · MAX QUIET GAP 11d",
  },
  {
    id: "stock-ram",
    label: "Phase 2 · 2667 MT/s",
    sub: "RAM stock · PBO Auto",
    metric: "4 crashes + mdsched fail · max gap 7d",
    tone: "warn",
    readout: "PHASE 2 · 4 CRASHES · MAX QUIET GAP 7d",
  },
  {
    id: "stabilized",
    label: "Phase 3 · Core 4 Fix",
    sub: "CO +10/+15 · C-states off",
    metric: "0 crashes · 8h 54m stress PASS · 5d+ clean",
    tone: "live",
    readout: "PHASE 3 · 0 CRASHES · 8h 54m PASS + 5d SOAK",
  },
];

const EVENTS: TimelineEvent[] = [
  {
    id: "e-2024-03-09",
    date: "9 Mar 2024",
    time: "23:20",
    phase: "baseline",
    kind: "historical",
    title: "Historical crash (0x50)",
    badge: "0x50",
    stateLabel: "3600 MT/s",
    summary: "Leftover full dump in dxgkrnl!DXGADAPTER::DestroyHandle during process exit.",
    details: {
      bugcheck: "0x50 PAGE_FAULT_IN_NONPAGED_AREA",
      uptime: "3d 22h",
      evidence: "Invalid memory write in dxgkrnl!DXGADAPTER::DestroyHandle+0x120 on Windows 11 build 22621.",
      takeaway: "Older isolated dump found while auditing crash history; 2.5 years before the Nov–Dec 2026 cluster.",
    },
  },
  {
    id: "e-2026-11-13",
    date: "13 Nov 2026",
    time: "15:39",
    phase: "baseline",
    kind: "crash",
    title: "Crash #1 · Filter Manager fault",
    badge: "0x139 / 0xA",
    stateLabel: "3600 MT/s",
    summary: "FLTMGR!DoReleaseContext called an invalid callback pointer (minidump).",
    details: {
      bugcheck: "0x139 KERNEL_SECURITY_CHECK_FAILURE (Arg1: 0xA)",
      uptime: "1d 15h 19m",
      evidence: "Indirect call guard failure in FLTMGR!DoReleaseContext during NTFS file close. fltmc confirmed all 14 active filters were Microsoft-only.",
      takeaway: "Looked like a file-system driver bug because minidumps lack full kernel memory context.",
    },
  },
  {
    id: "e-2026-11-15",
    date: "15 Nov 2026",
    phase: "baseline",
    kind: "change",
    title: "Config change · Full kernel dumps",
    badge: "CONFIG",
    stateLabel: "3600 MT/s",
    summary: "Switched CrashDumpEnabled from 3 (minidump) to 2 (kernel memory dump).",
    details: {
      evidence: "Updated HKLM\\SYSTEM\\CurrentControlSet\\Control\\CrashControl\\CrashDumpEnabled = 2 with system-managed page file.",
      takeaway: "Critical turning point for forensics: unlocked trap frames and PTE inspection on subsequent crashes.",
    },
  },
  {
    id: "e-2026-11-24",
    date: "24 Nov 2026",
    time: "18:29",
    phase: "baseline",
    kind: "crash",
    title: "Crash #2 · Kernel heap corruption",
    badge: "0x13A / 0x17",
    stateLabel: "3600 MT/s",
    summary: "Corrupted nonpaged-pool block (IoSB) in delay-free list.",
    quietGapBefore: { label: "11d quiet since Crash #1", tone: "muted" },
    details: {
      bugcheck: "0x13A KERNEL_MODE_HEAP_CORRUPTION (Arg1: 0x17)",
      process: "System (nt!RtlpHpLfhSubsegmentDelayFreeListProcess)",
      uptime: "5d 18h",
      evidence: "Full dump showed corrupted nonpaged pool block containing marker IoSB and UTF-16 \\Device\\HarddiskVolume2.",
      takeaway: "Still looked like random kernel memory corruption; 11 days between crashes made pattern-spotting slow.",
    },
  },
  {
    id: "e-2026-11-29",
    date: "29 Nov 2026",
    time: "22:20",
    phase: "baseline",
    kind: "crash",
    title: "Crash #3 · Corrupted page table page",
    badge: "0x1A / 0x41790",
    stateLabel: "3600 MT/s",
    summary: "Secondary nvlddmkm → HalpApic1WriteIcr fault aborted full dump capture.",
    quietGapBefore: { label: "5d quiet", tone: "muted" },
    details: {
      bugcheck: "0x1A MEMORY_MANAGEMENT (Arg1: 0x41790)",
      process: "MicrosoftSecur... (incidental)",
      uptime: "5d 3h",
      evidence: "Corrupted page table page (Arg2: 0xffff9d802d2128e0). Secondary fault in nvlddmkm+0xda5e39 → HalpApic1WriteIcr during bugcheck capture truncated MEMORY.DMP to a minidump.",
      takeaway: "Classic red herring: nvlddmkm appeared on the stack only because it faulted while Windows tried to write the dump.",
    },
  },
  {
    id: "e-2026-12-03",
    date: "3 Dec 2026",
    time: "07:56",
    phase: "baseline",
    kind: "whea",
    title: "Hard reset #1 · WHEA-Logger Event 18",
    badge: "WHEA 18 · APIC 9",
    stateLabel: "3600 MT/s",
    summary: "Instant black-screen reset; fatal Cache Hierarchy Error on Processor APIC ID: 9.",
    isApic9Arc: true,
    quietGapBefore: { label: "4d quiet", tone: "muted" },
    details: {
      bugcheck: "BugcheckCode = 0 (Instant Reset · No Dump)",
      evidence: "WHEA-Logger Event 18 (07:57:41): Fatal hardware error · Processor Core · Machine Check Exception · Cache Hierarchy Error · Processor APIC ID: 9.",
      takeaway: "First direct CPU cache signal—but as a single event alongside memory BSODs, it wasn't yet conclusive on its own.",
    },
  },
  {
    id: "e-2026-12-05",
    date: "5 Dec 2026",
    time: "01:16",
    isOvernight: true,
    phase: "baseline",
    kind: "crash",
    title: "Crash #4 · Single-bit flip (Bit 28)",
    badge: "0xBE · BIT 28",
    stateLabel: "3600 MT/s",
    summary: "Code.exe exit hit a corrupted PFN with bit 28 flipped (+0x10000000).",
    details: {
      bugcheck: "0xBE ATTEMPTED_WRITE_TO_READONLY_MEMORY",
      process: "Code.exe (nt!MiTerminateWsle+0x1a8)",
      uptime: "1d 17h 19m",
      evidence: "Full dump trap frame showed rdx = 0x1028ded6 instead of valid PFN 0x0028ded6 (~10.2 GB physical RAM). Zero third-party drivers on stack.",
      takeaway: "First smoking-gun single-bit flip in WinDbg—at this point, DDR4-3600 looked like the prime suspect.",
    },
    bitFlip: {
      corruptedHex: "1028DED6",
      validHex: "0028DED6",
      bitIndex: 28,
      deltaHex: "+0x10000000",
      ramOffsetNote: "~10.2 GB physical RAM",
    },
  },
  {
    id: "e-2026-12-08-crash",
    date: "8 Dec 2026",
    time: "03:05",
    isOvernight: true,
    phase: "baseline",
    kind: "crash",
    title: "Crash #5 · Single-bit flip (Bit 30)",
    badge: "0xBE · BIT 30",
    stateLabel: "3600 MT/s",
    summary: "msedge.exe freeing GPU memory hit a PFN with bit 30 flipped (+0x40000000).",
    quietGapBefore: { label: "3d quiet", tone: "muted" },
    details: {
      bugcheck: "0xBE ATTEMPTED_WRITE_TO_READONLY_MEMORY",
      process: "msedge.exe (dxgmms2 → nt!MiTerminateWsle+0x1a8)",
      evidence: "Full dump trap frame showed rdx = 0x40f0d536 instead of valid PFN 0x00f0d536 (~60.2 GB physical RAM).",
      takeaway: "Second overnight single-bit flip in 3 days—strong motivation to drop RAM to stock JEDEC speeds.",
    },
    bitFlip: {
      corruptedHex: "40F0D536",
      validHex: "00F0D536",
      bitIndex: 30,
      deltaHex: "+0x40000000",
      ramOffsetNote: "~60.2 GB physical RAM",
    },
  },
  {
    id: "e-2026-12-08-bios",
    date: "8 Dec 2026",
    time: "21:58",
    phase: "stock-ram",
    kind: "change",
    title: "BIOS change #1 · RAM dropped to stock",
    badge: "BIOS #1",
    stateLabel: "2667 MT/s · PBO Auto",
    summary: "Dropped RAM from 3600 MT/s to 2667 MT/s (1.20 V JEDEC) and set PBO → Auto.",
    isApic9Arc: true,
    details: {
      evidence: "Removed manual 3600 MT/s memory override; kept all 16 cores / 32 threads and SVM enabled.",
      takeaway: "Controlled experiment: if RAM overclocking was the culprit, crashes should stop at conservative 2667 MT/s.",
    },
  },
  {
    id: "e-2026-12-13-0411",
    date: "13 Dec 2026",
    time: "04:11",
    isOvernight: true,
    phase: "stock-ram",
    kind: "crash",
    title: "Crash #6 · MEMORY_CORRUPTION_ONE_BIT",
    badge: "0x1A · BIT 31",
    stateLabel: "2667 MT/s · PBO Auto",
    summary: "Single-bit flip (bit 31) in a zeroed PTE despite stock 2667 MT/s RAM.",
    quietGapBefore: { label: "4.3d quiet · looked fixed", tone: "warn" },
    details: {
      bugcheck: "0x1A MEMORY_MANAGEMENT (Arg1: 0x41792)",
      process: "svchost.exe",
      uptime: "4d 6h 13m",
      evidence: "PTE 0x0000080000000000 (PFN 0x80000000 vs 0x00000000). WinDbg verdict: MEMORY_CORRUPTOR: ONE_BIT / FAILURE_BUCKET_ID: MEMORY_CORRUPTION_ONE_BIT.",
      takeaway: "Proved 3600 MT/s wasn't the cause—and showed how 4+ clean days create a false sense of security.",
    },
    bitFlip: {
      corruptedHex: "80000000",
      validHex: "00000000",
      bitIndex: 31,
      deltaHex: "+0x80000000",
      ramOffsetNote: "Zeroed PTE (bit 43 set)",
    },
  },
  {
    id: "e-2026-12-13-0827",
    date: "13 Dec 2026",
    time: "08:27",
    phase: "stock-ram",
    kind: "crash",
    title: "Crash #7 · Working set corruption",
    badge: "0x1A / 0x3453",
    stateLabel: "2667 MT/s · PBO Auto",
    summary: "Second crash in 4 h 16 m: private page count / working set corruption.",
    details: {
      bugcheck: "0x1A MEMORY_MANAGEMENT (Arg1: 0x3453)",
      process: "logioptionsplu (incidental)",
      uptime: "4h 16m",
      evidence: "Args: 0xffff93852e86f080, 0xc5e68f, 0x3. Secondary nvlddmkm fault again truncated dump to minidump.",
      takeaway: "Two memory BSODs in one morning at stock RAM speeds made a dying DIMM look nearly certain.",
    },
  },
  {
    id: "e-2026-12-13-mdsched",
    date: "13 Dec 2026",
    phase: "stock-ram",
    kind: "test-fail",
    title: "Memory test · mdsched hardware error",
    badge: "FAIL · HUNG 10%",
    stateLabel: "2667 MT/s · PBO Auto",
    summary: "Windows Memory Diagnostic flagged a hardware error and hung at 10% for ~12 hours.",
    details: {
      evidence: "Ran Extended test at stock 2667 MT/s @ 1.20 V + PBO Auto. Reported hardware problems detected and froze at 10%.",
      takeaway: "The ultimate red herring: an unstable CPU cache corrupts data moving through it, making RAM diagnostics fail too.",
    },
  },
  {
    id: "e-2026-12-19",
    date: "19 Dec 2026",
    time: "08:37",
    phase: "stock-ram",
    kind: "crash",
    title: "Hard reset #2 · Silent zero-trace reset",
    badge: "BUGCHECK 0",
    stateLabel: "2667 MT/s · PBO Auto",
    summary: "Instant reboot after ~4.4 days clean—no BSOD, no dump, no WHEA.",
    quietGapBefore: { label: "4.4d quiet", tone: "warn" },
    details: {
      bugcheck: "Kernel-Power Event 41 (BugcheckCode = 0, WHEABootErrorCount = 0)",
      uptime: "4d 9h",
      evidence: "Unexpected shutdown at 08:37:49, clean reboot at 08:40:47 with zero diagnostic artifacts.",
      takeaway: "Shows why these faults drag on for weeks: sometimes the machine resets without leaving a single clue.",
    },
  },
  {
    id: "e-2026-12-26-whea",
    date: "26 Dec 2026",
    time: "03:20",
    isOvernight: true,
    phase: "stock-ram",
    kind: "whea",
    title: "Hard reset #3 · Second WHEA 18 on APIC ID 9",
    badge: "WHEA 18 · APIC 9",
    stateLabel: "2667 MT/s · PBO Auto",
    summary: "Exact same logical core (APIC ID 9 = Core 4) failed with Cache Hierarchy Error again.",
    isApic9Arc: true,
    quietGapBefore: { label: "7d quiet since last reset", tone: "warn" },
    details: {
      bugcheck: "BugcheckCode = 0 (Instant Reset · No Dump)",
      uptime: "6d 18h",
      evidence: "WHEA-Logger Event 18 (03:21:56): Fatal hardware error · Processor Core · Machine Check Exception · Cache Hierarchy Error · Processor APIC ID: 9.",
      takeaway: "Smoking gun: two fatal cache errors 23 days apart on the exact same thread out of 32—first at 3600 MT/s, again at 2667 MT/s.",
    },
  },
  {
    id: "e-2026-12-26-fix",
    date: "26 Dec 2026",
    time: "18:48",
    phase: "stabilized",
    kind: "change",
    title: "BIOS change #2 · Stabilize Core 4",
    badge: "BIOS FIX",
    stateLabel: "2667 MT/s · Core 4 Fixed",
    summary: "Core 4 CO Positive (+10/+15), Global C-state Control → Disabled, Typical Current Idle.",
    isApic9Arc: true,
    details: {
      evidence: "Applied under MSI OC → Advanced CPU Configuration while keeping PBO limits/scalar/boost override at stock and RAM untouched.",
      takeaway: "Gives aging B0 Core 4 voltage headroom on 4.95 GHz wakes and eliminates deep C-state voltage cliffs.",
    },
  },
  {
    id: "e-2026-12-27-cc",
    date: "27 Dec 2026",
    time: "02:23–09:07",
    phase: "stabilized",
    kind: "test-pass",
    title: "Stress test · CoreCycler PASS",
    badge: "PASS · 6h 44m",
    stateLabel: "2667 MT/s · Core 4 Fixed",
    summary: "Prime95 SSE Huge FFT across all 16 cores (67 tests; Core 4: 4×, Core 0: 5×): 0 errors.",
    isApic9Arc: true,
    details: {
      evidence: "4 full iterations completed (8960K–32768K Huge FFT), isolating single-core boost transitions across all 16 physical cores. 0 core errors, 0 WHEA.",
      takeaway: "Directly targets the single-core boost transition that all-core benchmarks miss.",
    },
  },
  {
    id: "e-2026-12-27-tm5",
    date: "27 Dec 2026",
    time: "10:12–12:22",
    phase: "stabilized",
    kind: "test-pass",
    title: "Stress test · TestMem5 Absolut PASS",
    badge: "PASS · 2h 10m",
    stateLabel: "2667 MT/s · Core 4 Fixed",
    summary: "55.3 GB (84% of 64 GB) locked via AWE across 32 threads, 3 cycles: 0 errors, 0 WHEA.",
    details: {
      evidence: "TestMem5 0.13.1 running Absolut @ anta777 with Lock Pages in Memory (SeLockMemoryPrivilege) enabled. RAM sticks were never removed or reseated.",
      takeaway: "Clears both G.Skill SK Hynix DIMMs at 2667 MT/s and confirms Core 4's cache was poisoning earlier memory reads/writes.",
    },
  },
  {
    id: "e-2027-01-01",
    date: "1 Jan 2027",
    time: "11:34",
    phase: "stabilized",
    kind: "test-pass",
    title: "Soak test check-in · Clean daily use",
    badge: "5d 1h CLEAN",
    stateLabel: "2667 MT/s · Core 4 Fixed",
    summary: "5 d 1 h 25 m continuous uptime (~5 d 17 h since BIOS fix), 0 crashes, 0 WHEA.",
    isApic9Arc: true,
    quietGapBefore: { label: "5d 1h clean + 8h 54m stress PASS", tone: "live" },
    details: {
      uptime: "5d 1h 25m continuous",
      evidence: "Zero abrupt restarts, zero bugchecks, zero WHEA-Logger events across daily workloads and overnight idle periods.",
      takeaway: "Continuing soak to 10–14 days before optional BIOS update or A-XMP 3600 re-test.",
    },
  },
];

const CATEGORIES: { id: CategoryId; label: string }[] = [
  { id: "all", label: "All (18)" },
  { id: "crash", label: "Crashes (10)" },
  { id: "whea", label: "WHEA-18 (2)" },
  { id: "bitflip", label: "Bit Flips (3)" },
  { id: "change", label: "BIOS & Config (3)" },
  { id: "test", label: "Tests & Soak (4)" },
];

function hexTo32Bits(hex: string): string[] {
  const value = parseInt(hex, 16) >>> 0;
  return value.toString(2).padStart(32, "0").split("");
}

function BitFlipInspector({ spec }: { spec: BitFlipSpec }) {
  const [showValid, setShowValid] = useState(false);
  const activeHex = showValid ? spec.validHex : spec.corruptedHex;
  const bits = hexTo32Bits(activeHex);
  const flipPosFromLeft = 31 - spec.bitIndex;

  return (
    <div class="ct-bitbox">
      <div class="ct-bitbox-head">
        <div>
          <span class="ct-bitbox-kicker">32-BIT PFN INSPECTOR</span>
          <span class="ct-bitbox-vals">
            <code>0x{activeHex}</code>{" "}
            <span class="ct-bitbox-meta">
              ({showValid ? `valid · ${spec.ramOffsetNote}` : `corrupted · Bit ${spec.bitIndex} flipped ${spec.deltaHex}`})
            </span>
          </span>
        </div>
        <button
          type="button"
          class="ct-bitbox-toggle"
          onClick={(e) => {
            e.stopPropagation();
            setShowValid((v) => !v);
          }}
        >
          {showValid ? "Show corrupted PFN" : "Compare valid PFN"}
        </button>
      </div>
      <div class="ct-bits-grid" aria-label={`32-bit binary representation of 0x${activeHex}`}>
        {[0, 1, 2, 3, 4, 5, 6, 7].map((nibble) => {
          const start = nibble * 4;
          const highBit = 31 - start;
          return (
            <div key={nibble} class="ct-nibble">
              <div class="ct-nibble-bits">
                {bits.slice(start, start + 4).map((b, offset) => {
                  const idx = start + offset;
                  const isFlipped = idx === flipPosFromLeft;
                  return (
                    <span
                      key={idx}
                      class={`ct-bit ${isFlipped ? (showValid ? "ct-bit-valid" : "ct-bit-flipped") : ""}`}
                      title={`Bit ${31 - idx}: ${b}`}
                    >
                      {b}
                    </span>
                  );
                })}
              </div>
              <span class="ct-nibble-idx">b{highBit}..{highBit - 3}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function CrashTimeline() {
  const [phase, setPhase] = useState<PhaseId>("all");
  const [category, setCategory] = useState<CategoryId>("all");
  const [traceApic9, setTraceApic9] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>("e-2026-12-26-whea");

  const visibleEvents = useMemo(() => {
    return EVENTS.filter((ev) => {
      if (phase !== "all" && ev.phase !== phase) return false;
      if (category === "crash") return ev.kind === "crash" || ev.kind === "whea";
      if (category === "whea") return ev.kind === "whea";
      if (category === "bitflip") return Boolean(ev.bitFlip);
      if (category === "change") return ev.kind === "change";
      if (category === "test") return ev.kind === "test-fail" || ev.kind === "test-pass";
      return true;
    });
  }, [phase, category]);

  const readout = useMemo(() => {
    if (traceApic9) return "TRACING APIC ID 9 · CORE 4 ARC";
    if (category === "whea") return "2 WHEA-18 RESETS · BOTH ON APIC ID 9";
    if (category === "bitflip") return "3 SINGLE-BIT PFN FLIPS · BITS 28, 30, 31";
    if (phase !== "all") {
      const found = PHASES.find((p) => p.id === phase);
      if (found) return found.readout;
    }
    return `${visibleEvents.length} OF ${EVENTS.length} EVENTS · MAX QUIET GAP 11d`;
  }, [phase, category, traceApic9, visibleEvents.length]);

  const handleReset = () => {
    setPhase("all");
    setCategory("all");
    setTraceApic9(false);
    setExpandedId("e-2026-12-26-whea");
  };

  return (
    <WidgetFrame
      kicker="Forensics Log · 6 Weeks"
      title="18 Events, 3 Hardware Regimes, 1 Failing Core"
      subtitle="Click any phase to compare quiet streaks, filter to WHEA-18 or Bit Flips, or expand an event to inspect WinDbg evidence."
      readout={readout}
      onReset={handleReset}
      fallbackSummary="Chronological log of 18 events from March 2024 to January 2027 across three hardware phases: 3600 MT/s baseline (6 crashes, max quiet gap 11 days, including WHEA-18 on APIC ID 9 and PFN bit flips at bits 28 and 30), stock 2667 MT/s + PBO Auto (4 crashes including bit-31 MEMORY_CORRUPTION_ONE_BIT, mdsched hardware error, and a second WHEA-18 on APIC ID 9 after a 7-day quiet gap), and Core 4 stabilized with positive Curve Optimizer +10/+15 and Global C-states disabled (0 crashes, 6h 44m CoreCycler PASS, 2h 10m TestMem5 Absolut AWE PASS, 5+ days clean soak)."
    >
      {/* 3-Regime Phase Scrubber */}
      <div class="ct-phases" role="group" aria-label="Filter by hardware phase">
        {PHASES.map((p) => {
          const active = phase === p.id;
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={active}
              class={`ct-phase ct-phase-${p.tone} ${active ? "is-active" : ""}`}
              onClick={() => setPhase(active ? "all" : p.id)}
            >
              <span class="ct-phase-title">{p.label}</span>
              <span class="ct-phase-sub">{p.sub}</span>
              <span class="ct-phase-metric">{p.metric}</span>
            </button>
          );
        })}
      </div>

      {/* Category Filter Pills + APIC ID 9 Trace Toggle */}
      <div class="ct-toolbar">
        <div class="cmp-tabs ct-tabs" role="tablist" aria-label="Filter events by type">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={category === c.id}
              class={`cmp-tab ${category === c.id ? "active" : ""}`}
              onClick={() => setCategory(c.id)}
            >
              {c.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          aria-pressed={traceApic9}
          class={`ct-trace-btn ${traceApic9 ? "is-active" : ""}`}
          onClick={() => setTraceApic9((v) => !v)}
        >
          {traceApic9 ? "★ Tracing APIC ID 9" : "Trace APIC ID 9"}
        </button>
      </div>

      {/* Vertical Pelagic Lagoon Timeline */}
      <ol class="ct-list">
        {visibleEvents.map((ev) => {
          const isOpen = expandedId === ev.id;
          const isDimmed = traceApic9 && !ev.isApic9Arc;
          const showGap = Boolean(ev.quietGapBefore) && category === "all" && !traceApic9;

          return (
            <li
              key={ev.id}
              class={`ct-item ct-kind-${ev.kind} ct-phase-mark-${ev.phase} ${isOpen ? "is-open" : ""} ${isDimmed ? "is-dimmed" : ""}`}
            >
              {showGap && ev.quietGapBefore && (
                <div class={`ct-gap ct-gap-${ev.quietGapBefore.tone}`}>
                  <span class="ct-gap-pill">{ev.quietGapBefore.label}</span>
                </div>
              )}

              <button
                type="button"
                class="ct-row"
                aria-expanded={isOpen}
                onClick={() => setExpandedId(isOpen ? null : ev.id)}
              >
                <span class="ct-date">
                  <span>{ev.date}</span>
                  {ev.time && (
                    <span class={`ct-time ${ev.isOvernight ? "is-overnight" : ""}`}>
                      {ev.time}
                      {ev.isOvernight ? " · idle" : ""}
                    </span>
                  )}
                </span>

                <span class="ct-rail" aria-hidden="true">
                  <span class={`ct-node ct-node-${ev.kind}`} />
                </span>

                <span class="ct-main">
                  <span class="ct-title-line">
                    <span class="ct-title">{ev.title}</span>
                    <span class={`ct-badge ct-badge-${ev.kind}`}>{ev.badge}</span>
                  </span>
                  <span class="ct-summary">{ev.summary}</span>
                </span>

                <span class="ct-chevron" aria-hidden="true">
                  {isOpen ? "−" : "+"}
                </span>
              </button>

              {isOpen && (
                <div class="ct-drawer">
                  <dl class="ct-meta-grid">
                    <div>
                      <dt>Hardware state</dt>
                      <dd>{ev.stateLabel}</dd>
                    </div>
                    {ev.details.bugcheck && (
                      <div>
                        <dt>Fault / Code</dt>
                        <dd><code>{ev.details.bugcheck}</code></dd>
                      </div>
                    )}
                    {ev.details.process && (
                      <div>
                        <dt>Process / Frame</dt>
                        <dd><code>{ev.details.process}</code></dd>
                      </div>
                    )}
                    {ev.details.uptime && (
                      <div>
                        <dt>Uptime</dt>
                        <dd>{ev.details.uptime}</dd>
                      </div>
                    )}
                  </dl>

                  <p class="ct-evidence">
                    <strong>Evidence:</strong> {ev.details.evidence}
                  </p>
                  <p class="ct-takeaway">
                    <strong>Takeaway:</strong> {ev.details.takeaway}
                  </p>

                  {ev.bitFlip && <BitFlipInspector spec={ev.bitFlip} />}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </WidgetFrame>
  );
}
