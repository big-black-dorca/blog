import { useMemo, useState } from "preact/hooks";
import { WidgetFrame } from "./WidgetFrame";

export type DiffLineType = "context" | "add" | "del";

export interface DiffLine {
  type: DiffLineType;
  code: string;
  oldLine?: number;
  newLine?: number;
  highlight?: boolean;
  note?: string;
}

export interface DiffHunk {
  header?: string;
  lines: DiffLine[];
}

export interface DiffFile {
  id: string;
  label: string;
  language?: string;
  summary?: string;
  hunks?: DiffHunk[];
  patch?: string;
}

export interface CodeDiffProps {
  title: string;
  subtitle?: string;
  fallbackSummary: string;
  files: DiffFile[];
  defaultFileId?: string;
  defaultMode?: "unified" | "split";
}

interface SplitRow {
  left?: DiffLine;
  right?: DiffLine;
}

interface InlineSegment {
  text: string;
  changed: boolean;
}

function tokenizeLine(line: string): string[] {
  return line.match(/\w+|\s+|[^\w\s]+/g) ?? [];
}

function mergeSegments(segments: InlineSegment[]): InlineSegment[] {
  const merged: InlineSegment[] = [];
  for (const seg of segments) {
    if (!seg.text) continue;
    const prev = merged[merged.length - 1];
    if (prev && prev.changed === seg.changed) {
      prev.text += seg.text;
    } else {
      merged.push({ ...seg });
    }
  }
  return merged;
}

function computeInlineDiff(
  oldCode: string,
  newCode: string
): { oldSegments: InlineSegment[]; newSegments: InlineSegment[] } | null {
  if (oldCode === newCode) return null;
  const a = tokenizeLine(oldCode);
  const b = tokenizeLine(newCode);
  const m = a.length;
  const n = b.length;

  // Guard against pathological line lengths
  if (m === 0 || n === 0 || m * n > 25000) return null;

  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i -= 1) {
    for (let j = n - 1; j >= 0; j -= 1) {
      if (a[i] === b[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = dp[i + 1][j] >= dp[i][j + 1] ? dp[i + 1][j] : dp[i][j + 1];
      }
    }
  }

  const oldSegs: InlineSegment[] = [];
  const newSegs: InlineSegment[] = [];
  let i = 0;
  let j = 0;
  let sharedNonWsChars = 0;

  while (i < m && j < n) {
    if (a[i] === b[j]) {
      oldSegs.push({ text: a[i], changed: false });
      newSegs.push({ text: b[j], changed: false });
      if (a[i].trim().length > 0) {
        sharedNonWsChars += a[i].length;
      }
      i += 1;
      j += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      oldSegs.push({ text: a[i], changed: true });
      i += 1;
    } else {
      newSegs.push({ text: b[j], changed: true });
      j += 1;
    }
  }
  while (i < m) {
    oldSegs.push({ text: a[i], changed: true });
    i += 1;
  }
  while (j < n) {
    newSegs.push({ text: b[j], changed: true });
    j += 1;
  }

  const maxLen = Math.max(oldCode.trim().length, newCode.trim().length);
  if (maxLen === 0 || sharedNonWsChars / maxLen < 0.25) {
    return null;
  }

  return {
    oldSegments: mergeSegments(oldSegs),
    newSegments: mergeSegments(newSegs),
  };
}

function buildInlineDiffMap(hunks: DiffHunk[]): WeakMap<DiffLine, InlineSegment[]> {
  const map = new WeakMap<DiffLine, InlineSegment[]>();
  for (const hunk of hunks) {
    const lines = hunk.lines;
    let i = 0;
    while (i < lines.length) {
      if (lines[i].type !== "del") {
        i += 1;
        continue;
      }
      const dels: DiffLine[] = [];
      const adds: DiffLine[] = [];
      while (i < lines.length && lines[i].type === "del") {
        dels.push(lines[i]);
        i += 1;
      }
      while (i < lines.length && lines[i].type === "add") {
        adds.push(lines[i]);
        i += 1;
      }
      const pairCount = Math.min(dels.length, adds.length);
      for (let k = 0; k < pairCount; k += 1) {
        const diff = computeInlineDiff(dels[k].code, adds[k].code);
        if (diff) {
          map.set(dels[k], diff.oldSegments);
          map.set(adds[k], diff.newSegments);
        }
      }
    }
  }
  return map;
}

function renderCodeLine(line: DiffLine, inlineMap: WeakMap<DiffLine, InlineSegment[]>) {
  const segments = inlineMap.get(line);
  if (!segments) {
    return <code>{line.code || " "}</code>;
  }
  const markClass = line.type === "add" ? "cd-word-add" : "cd-word-del";
  return (
    <code>
      {segments.map((seg, idx) =>
        seg.changed ? (
          <mark key={idx} class={markClass}>
            {seg.text}
          </mark>
        ) : (
          seg.text
        )
      )}
    </code>
  );
}

function parsePatch(patch: string): DiffHunk[] {
  const rawLines = patch.replace(/\r\n/g, "\n").split("\n");
  const hunks: DiffHunk[] = [];
  let current: DiffHunk | null = null;
  let oldNum = 1;
  let newNum = 1;

  for (const raw of rawLines) {
    const hunkMatch = raw.match(/^@@\s+-(\d+)(?:,\d+)?\s+\+(\d+)(?:,\d+)?\s+@@(.*)$/);
    if (hunkMatch) {
      current = { header: raw, lines: [] };
      hunks.push(current);
      oldNum = Number(hunkMatch[1]);
      newNum = Number(hunkMatch[2]);
      continue;
    }

    if (!current) {
      if (raw.startsWith("diff ") || raw.startsWith("--- ") || raw.startsWith("+++ ") || raw.startsWith("index ")) {
        continue;
      }
      current = { lines: [] };
      hunks.push(current);
    }

    if (raw.startsWith("+")) {
      current.lines.push({ type: "add", newLine: newNum++, code: raw.slice(1) });
    } else if (raw.startsWith("-")) {
      current.lines.push({ type: "del", oldLine: oldNum++, code: raw.slice(1) });
    } else if (raw.startsWith("\\")) {
      continue;
    } else {
      const code = raw.startsWith(" ") ? raw.slice(1) : raw;
      current.lines.push({ type: "context", oldLine: oldNum++, newLine: newNum++, code });
    }
  }

  return hunks;
}

function normalizeHunks(file: DiffFile): DiffHunk[] {
  const raw = file.hunks ?? (file.patch ? parsePatch(file.patch) : []);
  return raw.map((hunk) => {
    let oldNum = 1;
    let newNum = 1;
    const headerMatch = hunk.header?.match(/^@@\s+-(\d+)(?:,\d+)?\s+\+(\d+)(?:,\d+)?\s+@@/);
    if (headerMatch) {
      oldNum = Number(headerMatch[1]);
      newNum = Number(headerMatch[2]);
    }

    const lines = hunk.lines.map((line) => {
      if (line.type === "del") {
        const oldLine = line.oldLine ?? oldNum;
        oldNum = oldLine + 1;
        return { ...line, oldLine };
      }
      if (line.type === "add") {
        const newLine = line.newLine ?? newNum;
        newNum = newLine + 1;
        return { ...line, newLine };
      }
      const oldLine = line.oldLine ?? oldNum;
      const newLine = line.newLine ?? newNum;
      oldNum = oldLine + 1;
      newNum = newLine + 1;
      return { ...line, oldLine, newLine };
    });

    return { ...hunk, lines };
  });
}

function buildSplitRows(lines: DiffLine[]): SplitRow[] {
  const rows: SplitRow[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (line.type === "context") {
      rows.push({ left: line, right: line });
      i += 1;
      continue;
    }

    const dels: DiffLine[] = [];
    const adds: DiffLine[] = [];
    while (i < lines.length && lines[i].type === "del") {
      dels.push(lines[i]);
      i += 1;
    }
    while (i < lines.length && lines[i].type === "add") {
      adds.push(lines[i]);
      i += 1;
    }

    const count = Math.max(dels.length, adds.length);
    for (let j = 0; j < count; j += 1) {
      rows.push({ left: dels[j], right: adds[j] });
    }
  }

  return rows;
}

export function CodeDiff({
  title,
  subtitle,
  fallbackSummary,
  files,
  defaultFileId,
  defaultMode = "unified",
}: CodeDiffProps) {
  const [selectedFileId, setSelectedFileId] = useState(defaultFileId ?? files[0]?.id ?? "");
  const [mode, setMode] = useState<"unified" | "split">(defaultMode);
  const [changesOnly, setChangesOnly] = useState(false);
  const [showNotes, setShowNotes] = useState(true);

  const activeFile = useMemo(
    () => files.find((f) => f.id === selectedFileId) ?? files[0],
    [files, selectedFileId]
  );

  const hunks = useMemo(
    () => (activeFile ? normalizeHunks(activeFile) : []),
    [activeFile]
  );

  const inlineMap = useMemo(() => buildInlineDiffMap(hunks), [hunks]);

  const stats = useMemo(() => {
    let added = 0;
    let removed = 0;
    let highlights = 0;
    let notes = 0;
    for (const hunk of hunks) {
      for (const line of hunk.lines) {
        if (line.type === "add") added += 1;
        if (line.type === "del") removed += 1;
        if (line.highlight) highlights += 1;
        if (line.note) notes += 1;
      }
    }
    return { added, removed, highlights, notes };
  }, [hunks]);

  if (!activeFile) return null;

  const readoutParts = [`+${stats.added} / -${stats.removed}`];
  if (stats.highlights > 0) {
    readoutParts.push(`${stats.highlights} highlight${stats.highlights === 1 ? "" : "s"}`);
  }

  const handleReset = () => {
    setSelectedFileId(defaultFileId ?? files[0]?.id ?? "");
    setMode(defaultMode);
    setChangesOnly(false);
    setShowNotes(true);
  };

  return (
    <WidgetFrame
      kicker="Instrument · Code Diff"
      title={title}
      subtitle={subtitle}
      readout={readoutParts.join(" · ")}
      fallbackSummary={fallbackSummary}
      onReset={handleReset}
    >
      {files.length > 1 && (
        <div class="cmp-tabs" role="tablist" aria-label={`${title} files`}>
          {files.map((file) => (
            <button
              key={file.id}
              type="button"
              role="tab"
              aria-selected={file.id === activeFile.id}
              class={`cmp-tab ${file.id === activeFile.id ? "active" : ""}`}
              onClick={() => setSelectedFileId(file.id)}
            >
              {file.label}
            </button>
          ))}
        </div>
      )}

      <div class="cd-toolbar">
        <div class="cd-file-meta">
          <span class="cd-filename">{activeFile.label}</span>
          {activeFile.language && <span class="cd-lang">{activeFile.language}</span>}
        </div>

        <div class="cd-controls">
          <div class="cd-segmented" role="group" aria-label="Diff layout">
            <button
              type="button"
              class={`cd-seg-btn ${mode === "unified" ? "active" : ""}`}
              aria-pressed={mode === "unified"}
              onClick={() => setMode("unified")}
            >
              Unified
            </button>
            <button
              type="button"
              class={`cd-seg-btn ${mode === "split" ? "active" : ""}`}
              aria-pressed={mode === "split"}
              onClick={() => setMode("split")}
            >
              Split
            </button>
          </div>

          <button
            type="button"
            class={`cd-toggle-btn ${changesOnly ? "active" : ""}`}
            aria-pressed={changesOnly}
            onClick={() => setChangesOnly((v) => !v)}
          >
            {changesOnly ? "Changes only" : "All lines"}
          </button>

          {stats.notes > 0 && (
            <button
              type="button"
              class={`cd-toggle-btn ${showNotes ? "active" : ""}`}
              aria-pressed={showNotes}
              onClick={() => setShowNotes((v) => !v)}
            >
              Notes ({stats.notes})
            </button>
          )}
        </div>
      </div>

      {activeFile.summary && <p class="cd-summary">{activeFile.summary}</p>}

      <div class="cd-hunks">
        {hunks.map((hunk, hunkIdx) => {
          const visibleLines = changesOnly
            ? hunk.lines.filter((l) => l.type !== "context" || l.highlight || l.note)
            : hunk.lines;

          if (visibleLines.length === 0) return null;

          return (
            <div class="cd-hunk" key={`${activeFile.id}-hunk-${hunkIdx}`}>
              {hunk.header && <div class="cd-hunk-header">{hunk.header}</div>}

              {mode === "unified" ? (
                <div class="cd-table-wrap">
                  <table class="cd-table cd-table-unified">
                    <tbody>
                      {visibleLines.map((line, idx) => {
                        const marker = line.type === "add" ? "+" : line.type === "del" ? "−" : " ";
                        return (
                          <>
                            <tr
                              key={`u-${idx}`}
                              class={`cd-row cd-row-${line.type} ${line.highlight ? "cd-row-highlight" : ""}`}
                            >
                              <td class="cd-ln" aria-hidden="true">
                                {line.type !== "add" ? line.oldLine ?? "" : ""}
                              </td>
                              <td class="cd-ln" aria-hidden="true">
                                {line.type !== "del" ? line.newLine ?? "" : ""}
                              </td>
                              <td class="cd-sig" aria-hidden="true">
                                {marker}
                              </td>
                              <td class="cd-code">
                                {renderCodeLine(line, inlineMap)}
                              </td>
                            </tr>
                            {showNotes && line.note && (
                              <tr key={`u-note-${idx}`} class="cd-note-row">
                                <td colSpan={4}>
                                  <div class="cd-note">
                                    <span class="cd-note-badge">Highlight</span>
                                    <span>{line.note}</span>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div class="cd-table-wrap">
                  <table class="cd-table cd-table-split">
                    <tbody>
                      {buildSplitRows(visibleLines).map((row, idx) => {
                        const left = row.left;
                        const right = row.right;
                        const notes: Array<{ side: string; text: string }> = [];
                        if (showNotes && left?.note && left !== right) {
                          notes.push({ side: "Before", text: left.note });
                        }
                        if (showNotes && right?.note) {
                          notes.push({ side: left === right ? "Note" : "After", text: right.note });
                        }

                        return (
                          <>
                            <tr key={`s-${idx}`} class="cd-split-row">
                              <td
                                class={`cd-ln cd-split-ln ${left ? `cd-cell-${left.type}` : "cd-cell-empty"} ${left?.highlight ? "cd-cell-highlight" : ""}`}
                                aria-hidden="true"
                              >
                                {left?.oldLine ?? ""}
                              </td>
                              <td
                                class={`cd-code cd-split-code ${left ? `cd-cell-${left.type}` : "cd-cell-empty"} ${left?.highlight ? "cd-cell-highlight" : ""}`}
                              >
                                {left ? renderCodeLine(left, inlineMap) : ""}
                              </td>
                              <td
                                class={`cd-ln cd-split-ln cd-split-divider ${right ? `cd-cell-${right.type}` : "cd-cell-empty"} ${right?.highlight ? "cd-cell-highlight" : ""}`}
                                aria-hidden="true"
                              >
                                {right?.newLine ?? ""}
                              </td>
                              <td
                                class={`cd-code cd-split-code ${right ? `cd-cell-${right.type}` : "cd-cell-empty"} ${right?.highlight ? "cd-cell-highlight" : ""}`}
                              >
                                {right ? renderCodeLine(right, inlineMap) : ""}
                              </td>
                            </tr>
                            {notes.length > 0 && (
                              <tr key={`s-note-${idx}`} class="cd-note-row">
                                <td colSpan={4}>
                                  {notes.map((n, nIdx) => (
                                    <div class="cd-note" key={nIdx}>
                                      <span class="cd-note-badge">{n.side}</span>
                                      <span>{n.text}</span>
                                    </div>
                                  ))}
                                </td>
                              </tr>
                            )}
                          </>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </WidgetFrame>
  );
}
