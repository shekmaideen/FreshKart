import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useQuery } from "@tanstack/react-query";
import { get, post, error } from "./shared";
import { LocateFixed } from "lucide-react";

type Pair = [number, number];
function MapView({
  rings,
  selected,
  choose,
  editing = false,
}: {
  rings: Pair[][];
  selected?: Pair;
  choose: (p: Pair) => void;
  editing?: boolean;
}) {
  const node = useRef<HTMLDivElement>(null),
    map = useRef<L.Map | null>(null),
    layer = useRef<L.LayerGroup | null>(null),
    callback = useRef(choose);
  callback.current = choose;
  const fit = useRef(false);
  useEffect(() => {
    const m = L.map(node.current!, { scrollWheelZoom: false }).setView(
      [8.805, 78.145],
      14,
    );
    map.current = m;
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution:
        '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(m);
    layer.current = L.layerGroup().addTo(m);
    m.on("click", ({ latlng }) =>
      callback.current([+latlng.lat.toFixed(5), +latlng.lng.toFixed(5)]),
    );
    return () => {
      m.remove();
    };
  }, []);
  useEffect(() => {
    const group = layer.current!,
      m = map.current!;
    group.clearLayers();
    for (const ring of rings) {
      if (!ring.length) continue;
      const style = {
        color: "#087454",
        fillOpacity: 0.18,
        weight: 2,
        interactive: false,
      };
      if (ring.length >= 3) L.polygon(ring, style).addTo(group);
      else L.polyline(ring, style).addTo(group);
      if (editing)
        for (const p of ring)
          L.circleMarker(p, {
            radius: 4,
            color: "#06543d",
            fillColor: "white",
            fillOpacity: 1,
            interactive: false,
          }).addTo(group);
    }
    if (!fit.current && rings.some((r) => r.length >= 3)) {
      m.fitBounds(L.latLngBounds(rings.flat()), {
        padding: [18, 18],
        maxZoom: 16,
      });
      fit.current = true;
    }
    if (selected) {
      L.circleMarker(selected, {
        radius: 8,
        color: "white",
        fillColor: "#de5022",
        weight: 3,
        fillOpacity: 1,
        interactive: false,
      }).addTo(group);
      if (!m.getBounds().contains(selected)) m.panTo(selected);
    }
  }, [rings, selected]);
  return (
    <div
      className="zone-map"
      ref={node}
      aria-label="Delivery zone map"
      style={{ height: 270, borderRadius: 14, zIndex: 0 }}
    />
  );
}
export function ZoneEditor({ zones, setZones }) {
  const [draft, draw] = useState<Pair[]>([]);
  const [drawing, start] = useState(!zones.length);
  return (
    <section className="stack">
      <h3>Service boundaries</h3>
      <small>
        Tap corners in order. Drag to pan and use + to zoom. Save all changes
        with the form below.
      </small>
      <MapView
        rings={[...zones, draft]}
        editing
        choose={(p) => {
          if (drawing) draw([...draft, p]);
        }}
      />
      {drawing ? (
        <div className="actions">
          <button
            type="button"
            onClick={() => draw(draft.slice(0, -1))}
            disabled={!draft.length}
          >
            Undo point
          </button>
          <button
            type="button"
            disabled={draft.length < 3}
            onClick={() => {
              setZones([...zones, draft]);
              draw([]);
              start(false);
            }}
          >
            Finish zone
          </button>
          <button
            type="button"
            className="quiet"
            onClick={() => {
              draw([]);
              start(false);
            }}
          >
            Cancel drawing
          </button>
          {draft.length > 0 && (
            <input
              aria-label="Finish zone before saving"
              required
              value=""
              onChange={() => {}}
              placeholder="Finish or cancel drawing before saving"
              style={{ width: "100%" }}
            />
          )}
        </div>
      ) : (
        <button type="button" onClick={() => start(true)}>
          Draw another zone
        </button>
      )}
      {zones.map((z, i) => (
        <div className="row" key={i}>
          Zone {i + 1} · {z.length} points
          <button
            className="quiet"
            type="button"
            onClick={() => setZones(zones.filter((_, j) => j !== i))}
          >
            Remove zone {i + 1}
          </button>
        </div>
      ))}
    </section>
  );
}
export function useCoverage() {
  const [point, select] = useState<Pair>(),
    [pin, setPin] = useState(""),
    [msg, status] = useState(""),
    [busy, loading] = useState(false);
  const seq = useRef(0);
  function reset() {
    select(undefined);
    setPin("");
    loading(true);
    return ++seq.current;
  }
  async function check(p: Pair) {
    const i = reset();
    select(p);
    status("Checking delivery…");
    try {
      const a = await post("coverage", { point: p });
      if (i !== seq.current) return;
      if (a.available) {
        setPin(a.pin);
        status("Delivery available · " + a.name + " " + a.pin);
      } else
        status("Delivery unavailable at this point. Choose another address.");
    } catch (e) {
      if (i === seq.current)
        status("Could not verify delivery. Please try again.");
    } finally {
      if (i === seq.current) loading(false);
    }
  }
  function locate() {
    const i = reset();
    status("Finding your location…");
    const failed = () => {
      if (i === seq.current) {
        loading(false);
        status("Location unavailable. Tap the map to choose your address.");
      }
    };
    if (!navigator.geolocation) return failed();
    navigator.geolocation.getCurrentPosition(
      ({ coords: c }) => {
        if (i !== seq.current) return;
        if (c.accuracy > 150) {
          loading(false);
          status("Location too approximate. Select your address on the map.");
          return;
        }
        check([+c.latitude.toFixed(5), +c.longitude.toFixed(5)]);
      },
      failed,
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 },
    );
  }
  useEffect(() => {
    let alive = true;
    navigator.permissions
      ?.query({ name: "geolocation" })
      .then((x) => {
        if (alive && !seq.current && x.state === "granted") locate();
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  return { point, pin, msg, busy, locate, check };
}
export function LocationPicker({ location }) {
  const q = useQuery({
    queryKey: ["boundaries"],
    queryFn: () => get("boundaries"),
  });
  return (
    <section className="stack">
      <button disabled={location.busy} onClick={location.locate}>
        <LocateFixed size={18} />
        Use my location
      </button>
      <small>
        FreshKart checks your location against the shop’s green delivery zones.
        Tap the map to choose a different drop-off point.
      </small>
      <MapView
        rings={q.data?.flatMap((a) => a.zones) || []}
        selected={location.point}
        choose={location.check}
      />
      {q.error && <small>{error(q.error)}</small>}
      <b role="status">{location.msg || "Select your delivery point"}</b>
    </section>
  );
}
