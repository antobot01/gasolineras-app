import { useEffect, useRef } from "react";
import { FUELS, formatNumber, formatPrice } from "../data/fuels";
import { distanceKm, formatDistance } from "../lib/geo";

export default function StationList({
  stations,
  fuelKey,
  fuelLabel,
  selectedId,
  onSelect,
  onHover,
  userPos,
}) {
  const cardRefs = useRef({});

  // When a pin is picked on the map, bring its card into view in the list.
  useEffect(() => {
    if (selectedId == null) return;
    cardRefs.current[selectedId]?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [selectedId]);

  if (stations.length === 0) return null;

  const minPrice = Math.min(...stations.map((s) => s[fuelKey]));

  return (
    <ul className="grid" role="list">
      {stations.map((s) => {
        const others = Object.values(FUELS)
          .filter((f) => f.key !== fuelKey && s[f.key] != null);
        const isCheapest = s[fuelKey] === minPrice;
        const km = userPos
          ? distanceKm(userPos.lat, userPos.lng, s["Latitud"], s["Longitud (WGS84)"])
          : null;
        return (
          <li key={s.id}>
            <article
              ref={(el) => (cardRefs.current[s.id] = el)}
              className={`card ${selectedId === s.id ? "selected" : ""}`}
              onClick={() => onSelect(s.id)}
              onMouseEnter={() => onHover?.(s.id)}
              onMouseLeave={() => onHover?.(null)}
            >
              <div className="card-body">
                <div className="card-head">
                  <span className="brand">{s["Rótulo"]}</span>
                  <span className="card-tags">
                    {km !== null && <span className="dist-tag">{formatDistance(km)}</span>}
                    {isCheapest && <span className="badge">Más barata</span>}
                  </span>
                </div>
                <p className="address">
                  {s["Dirección"]}
                  <br />
                  {s["Localidad"]} · {s["C.P."]}
                </p>
                <p className="price">
                  <strong>{formatNumber(s[fuelKey])}</strong>
                  <small>€/l · {fuelLabel}</small>
                </p>
                {others.length > 0 && (
                  <ul className="others">
                    {others.map((f) => (
                      <li key={f.key}>
                        <span>{f.label}</span>
                        <b>{formatPrice(s[f.key])}</b>
                      </li>
                    ))}
                  </ul>
                )}
                <p className="meta">🕒 {s["Horario"]}</p>
              </div>
            </article>
          </li>
        );
      })}
    </ul>
  );
}
