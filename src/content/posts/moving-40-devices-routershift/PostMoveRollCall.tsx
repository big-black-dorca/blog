import { useState } from "preact/hooks";
import { WidgetFrame } from "@/components/widgets/WidgetFrame";

type FilterId = "all" | "attention" | "ok";
type MeshSpot = "hallway" | "brick";

interface RollCallDevice {
  id: string;
  name: string;
  mac: string;
  bandBefore: string;
  bandAfter: string;
  node: string;
  status: "matched" | "upgraded" | "missing" | "randomized";
  badge: string;
  note: string;
}

const BASE_DEVICES: RollCallDevice[] = [
  {
    id: "tv",
    name: "Living Room TV",
    mac: "00:00:5E:00:53:01",
    bandBefore: "5 GHz",
    bandAfter: "5 GHz",
    node: "Living Room Main",
    status: "matched",
    badge: "Matched",
    note: "Reconnected smoothly with its original static IP intact.",
  },
  {
    id: "nas",
    name: "Home NAS",
    mac: "00:00:5E:00:53:02",
    bandBefore: "5 GHz",
    bandAfter: "6 GHz",
    node: "Office Node",
    status: "upgraded",
    badge: "Band Upgraded",
    note: "Hopped onto the fresh 6 GHz express lane automatically.",
  },
  {
    id: "porch-plug",
    name: "Porch Smart Plug",
    mac: "00:00:5E:00:53:03",
    bandBefore: "2.4 GHz",
    bandAfter: "2.4 GHz IoT",
    node: "Living Room Main",
    status: "matched",
    badge: "SSID Flip",
    note: "Strolled right back online on the 2.4 GHz IoT network—zero paperclip resets.",
  },
  {
    id: "kitchen-plug",
    name: "Kitchen Smart Plug",
    mac: "00:00:5E:00:53:04",
    bandBefore: "2.4 GHz",
    bandAfter: "Offline",
    node: "Living Room Main",
    status: "missing",
    badge: "Missing",
    note: "Genuinely still offline. A quick 5-second unplug usually wakes stubborn smart plugs up.",
  },
  {
    id: "phone-old",
    name: "Primary Phone",
    mac: "16:00:5E:00:53:A1",
    bandBefore: "5 GHz",
    bandAfter: "Offline?",
    node: "Living Room Main",
    status: "missing",
    badge: "Missing",
    note: "Looks gone—until you check whether it joined the new Wi-Fi wearing a fresh randomized MAC.",
  },
  {
    id: "phone-new",
    name: "Primary Phone (New MAC)",
    mac: "1A:00:5E:00:53:F9",
    bandBefore: "—",
    bandAfter: "6 GHz",
    node: "Living Room Main",
    status: "randomized",
    badge: "New · Incognito MAC",
    note: "Locally administered MAC bit set + identical hostname. Not an intruder—just privacy mode.",
  },
];

const MESH_SPOTS: Record<
  MeshSpot,
  { label: string; rssi: number; status: "ok" | "warn"; badge: string; detail: string }
> = {
  hallway: {
    label: "Hallway shelf",
    rssi: -61,
    status: "ok",
    badge: "Optimal (-55 to -68 dBm)",
    detail: "Clean line-of-sight wireless backhaul between the main router and satellite node.",
  },
  brick: {
    label: "Behind thick wall",
    rssi: -74,
    status: "warn",
    badge: "Weak Backhaul (< -68 dBm)",
    detail: "RouterShift flags links weaker than -68 dBm so you spot sluggish rooms before anyone complains.",
  },
};

export function PostMoveRollCall() {
  const [paired, setPaired] = useState(false);
  const [filter, setFilter] = useState<FilterId>("all");
  const [meshSpot, setMeshSpot] = useState<MeshSpot>("hallway");

  const devices: RollCallDevice[] = paired
    ? [
        ...BASE_DEVICES.slice(0, 4),
        {
          id: "phone-paired",
          name: "Primary Phone",
          mac: "16:00:5E:00:53:A1 → 1A:00:5E:00:53:F9",
          bandBefore: "5 GHz",
          bandAfter: "6 GHz",
          node: "Living Room Main",
          status: "upgraded",
          badge: "Paired (High Confidence)",
          note: "Matched via identical hostname and randomized MAC bit—cleared both the false missing alert and the 'mystery' device.",
        },
      ]
    : BASE_DEVICES;

  const missingCount = devices.filter((d) => d.status === "missing").length;
  const strangerCount = devices.filter((d) => d.status === "randomized").length;
  const happyCount = devices.filter((d) => d.status === "matched" || d.status === "upgraded").length;

  const visible = devices.filter((d) => {
    if (filter === "attention") return d.status === "missing" || d.status === "randomized";
    if (filter === "ok") return d.status === "matched" || d.status === "upgraded";
    return true;
  });

  const mesh = MESH_SPOTS[meshSpot];

  return (
    <WidgetFrame
      kicker="Instrument · Tier 2 custom"
      title="The Post-Move Roll Call"
      subtitle="Synthetic 6-device snapshot right after swapping routers. Try pairing the 'incognito nametag' phone and testing satellite placement."
      readout={`${happyCount}/${devices.length} online · ${mesh.rssi} dBm`}
      fallbackSummary="After a router swap, naive device lists trigger false alarms when phones rotate their randomized MAC addresses. RouterShift matches those incognito MACs with fuzzy hostname hints, isolates the one smart plug that actually stayed offline, and checks mesh backhaul signal strength against the -68 dBm target."
      onReset={() => {
        setPaired(false);
        setFilter("all");
        setMeshSpot("hallway");
      }}
    >
      <div class="rc-banner">
        {paired ? (
          <p>
            <strong>Mystery solved:</strong> Pairing the randomized MAC dropped false alarms to zero.
            Only <strong>1 real device</strong> (Kitchen Smart Plug) still needs a quick nudge.
          </p>
        ) : (
          <p>
            <strong>Raw diff alert:</strong> {missingCount} devices look missing and {strangerCount}{" "}
            unfamiliar MAC just joined. One of them is just a phone wearing an incognito nametag.
          </p>
        )}
        <button type="button" class="rc-action" onClick={() => setPaired((v) => !v)}>
          {paired ? "Show raw un-paired diff" : "Pair incognito nametag →"}
        </button>
      </div>

      <div class="cmp-tabs" role="tablist" aria-label="Filter devices">
        <button
          type="button"
          role="tab"
          aria-selected={filter === "all"}
          class={`cmp-tab ${filter === "all" ? "active" : ""}`}
          onClick={() => setFilter("all")}
        >
          All ({devices.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={filter === "attention"}
          class={`cmp-tab ${filter === "attention" ? "active" : ""}`}
          onClick={() => setFilter("attention")}
        >
          Needs attention ({missingCount + strangerCount})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={filter === "ok"}
          class={`cmp-tab ${filter === "ok" ? "active" : ""}`}
          onClick={() => setFilter("ok")}
        >
          Online &amp; happy ({happyCount})
        </button>
      </div>

      <ul class="rc-list">
        {visible.map((dev) => {
          const isWarn = dev.status === "missing" || dev.status === "randomized";
          const isPairedRow = dev.id === "phone-paired";
          return (
            <li key={dev.id} class={`rc-row ${isPairedRow ? "rc-resolved" : ""}`}>
              <div>
                <div class="rc-name">{dev.name}</div>
                <div class="rc-meta">
                  {dev.mac} · {dev.bandBefore} → {dev.bandAfter} · {dev.node}
                </div>
              </div>
              <span class={`rc-badge ${isWarn ? "warn" : "ok"}`}>{dev.badge}</span>
              <p class="rc-note">{dev.note}</p>
            </li>
          );
        })}
      </ul>

      <div class="rc-mesh">
        <div class="rc-mesh-head">
          <strong>Satellite Mesh Backhaul Check</strong>
          <div class="cmp-tabs" style={{ marginBottom: 0 }}>
            {(Object.keys(MESH_SPOTS) as MeshSpot[]).map((spot) => (
              <button
                key={spot}
                type="button"
                class={`cmp-tab ${meshSpot === spot ? "active" : ""}`}
                onClick={() => setMeshSpot(spot)}
              >
                {MESH_SPOTS[spot].label}
              </button>
            ))}
          </div>
        </div>
        <div class="rc-mesh-card">
          <div>
            <strong>Office Satellite:</strong> <code>{mesh.rssi} dBm</code> — {mesh.detail}
          </div>
          <span class={`rc-badge ${mesh.status}`}>{mesh.badge}</span>
        </div>
      </div>
    </WidgetFrame>
  );
}
