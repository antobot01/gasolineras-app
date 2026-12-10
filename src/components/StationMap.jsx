import { useEffect, useReducer, useRef, useState } from "react";
import { MapContainer, TileLayer, Marker, CircleMarker, useMap, useMapEvents } from "react-leaflet";
import MarkerClusterGroup from "react-leaflet-cluster";
import L from "leaflet";
import { FUELS, formatNumber, formatPrice } from "../data/fuels";
import { distanceKm, formatDistance, googleMapsDirectionsUrl } from "../lib/geo";

const MADRID = [40.4168, -3.7038];
const LAT = "Latitud";
const LNG = "Longitud (WGS84)";

const OSM_CREDIT = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

// Free tile sources that need no API key.
const MAP_STYLES = {
  street: {
    label: "Mapa",
    url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution: OSM_CREDIT,
  },
  satellite: {
    label: "Satélite",
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attribution: "Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community",
  },
  topo: {
    label: "Relieve",
    url: "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
    attribution: `${OSM_CREDIT}, SRTM | &copy; <a href="https://opentopomap.org">OpenTopoMap</a> (CC-BY-SA)`,
  },
  detailed: {
    label: "Detallado",
    url: "https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png",
    attribution: `${OSM_CREDIT}, Tiles style by <a href="https://www.hotosm.org/">Humanitarian OSM Team</a>`,
  },
};

// Keeps the map framed around the visible stations (and the user, if located),
// and pans to the selected station.
function MapController({ stations, selected, userPos, locateSeq }) {
  const map = useMap();

  // Leaflet does not notice when its container changes size (e.g. the list is hidden),
  // so re-measure it whenever the container is resized.
  useEffect(() => {
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [map]);

  useEffect(() => {
    if (selected) {
      map.flyTo([selected[LAT], selected[LNG]], 15, { duration: 0.6 });
      return;
    }
    const points = stations.map((s) => [s[LAT], s[LNG]]);
    if (userPos) points.push([userPos.lat, userPos.lng]);
    if (points.length > 0) {
      map.fitBounds(points, { padding: [48, 48], maxZoom: 15 });
    }
    // Refit only when the visible set or the user position changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stations.map((s) => s.id).join(","), selected?.id, userPos?.lat, userPos?.lng]);

  // Each successful "locate" press centres the map on the user, even when the
  // coordinates are unchanged (the effect above would not re-run in that case).
  useEffect(() => {
    if (!locateSeq || !userPos) return;
    map.flyTo([userPos.lat, userPos.lng], 15, { duration: 0.8 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locateSeq]);

  return null;
}

// Tapping the empty map closes the pinned bubble.
function MapClick({ onClick }) {
  useMapEvents({ click: onClick });
  return null;
}

// Price pill shown on the map. Cheapest is green, selected is highlighted.
function pinIcon(price, { cheapest, selected, highlighted }) {
  const cls = [
    "pin",
    cheapest && "pin-cheapest",
    selected && "pin-selected",
    highlighted && "pin-highlight",
  ]
    .filter(Boolean)
    .join(" ");
  return L.divIcon({
    className: "pin-wrap",
    html: `<div class="${cls}">${formatNumber(price)}</div>`,
    iconSize: [60, 26],
    iconAnchor: [30, 13],
  });
}

// Cluster bubble: shows how many stations are grouped together.
function clusterIcon(cluster) {
  return L.divIcon({
    className: "cluster-wrap",
    html: `<div class="cluster">${cluster.getChildCount()}</div>`,
    iconSize: [40, 40],
  });
}

// Hover/tap card: anchored above a pin. It is a normal DOM element, so its button
// can be clicked. It stays open while the cursor is over it.
function HoverCard({ map, station, fuelKey, userPos, onEnter, onLeave, onClose }) {
  // Re-render when the map moves so the card follows its pin.
  const [, bump] = useReducer((n) => n + 1, 0);
  useEffect(() => {
    if (!map) return;
    map.on("move zoom", bump);
    return () => map.off("move zoom", bump);
  }, [map]);

  if (!map || !station) return null;

  const point = map.latLngToContainerPoint([station[LAT], station[LNG]]);
  const km = userPos ? distanceKm(userPos.lat, userPos.lng, station[LAT], station[LNG]) : null;

  return (
    <div
      className="hover-card"
      style={{ left: point.x, top: point.y }}
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
    >
      <div className="hc-top">
        <div className="hc-title">
          <strong>{station["Rótulo"]}</strong>
          <span>{station["Localidad"]}</span>
        </div>
        {km !== null && <span className="hc-dist">{formatDistance(km)}</span>}
        <button type="button" className="hc-close" aria-label="Cerrar" onClick={onClose}>
          ×
        </button>
      </div>

      <div className="hc-addr">{station["Dirección"]}</div>

      <ul className="hc-list">
        {Object.entries(FUELS).map(([id, f]) => {
          const price = station[f.key];
          return (
            <li key={id} className={f.key === fuelKey ? "current" : ""}>
              <span>{f.label}</span>
              <b>{price == null ? "—" : formatPrice(price)}</b>
            </li>
          );
        })}
      </ul>

      <div className="hc-foot">
        <span className="hc-meta">🕒 {station["Horario"]}</span>
        <a
          className="hc-btn"
          href={googleMapsDirectionsUrl(station[LAT], station[LNG])}
          target="_blank"
          rel="noopener noreferrer"
        >
          Cómo llegar ↗
        </a>
      </div>
    </div>
  );
}

function UserMarker({ userPos }) {
  if (!userPos) return null;
  return (
    <CircleMarker
      center={[userPos.lat, userPos.lng]}
      radius={8}
      interactive={false}
      pathOptions={{ color: "#ffffff", weight: 3, fillColor: "#2563eb", fillOpacity: 1 }}
    />
  );
}

export default function StationMap({
  stations,
  fuelKey,
  selectedId,
  onSelect,
  highlightId,
  userPos,
  locating,
  geoError,
  onLocate,
  locateSeq,
}) {
  const [map, setMap] = useState(null);
  const [mapStyle, setMapStyle] = useState("street");
  const [hoverId, setHoverId] = useState(null); // desktop: follows the cursor
  const [pinnedId, setPinnedId] = useState(null); // tap/click: stays open until closed
  const hideTimer = useRef(null);
  const style = MAP_STYLES[mapStyle];

  const selected = stations.find((s) => s.id === selectedId) || null;
  const shownId = hoverId ?? pinnedId;
  const shown = stations.find((s) => s.id === shownId) || null;
  const minPrice = stations.length ? Math.min(...stations.map((s) => s[fuelKey])) : null;

  function cancelHide() {
    clearTimeout(hideTimer.current);
  }
  function scheduleHide() {
    cancelHide();
    hideTimer.current = setTimeout(() => setHoverId(null), 180);
  }
  function closeCard() {
    cancelHide();
    setHoverId(null);
    setPinnedId(null);
  }

  return (
    <div className="map-wrap">
      <MapContainer ref={setMap} center={MADRID} zoom={12} className="map" scrollWheelZoom>
        <TileLayer
          key={mapStyle}
          attribution={style.attribution}
          url={style.url}
          subdomains="abc"
        />
        <MapController
          stations={stations}
          selected={selected}
          userPos={userPos}
          locateSeq={locateSeq}
        />
        <MapClick onClick={closeCard} />
        <UserMarker userPos={userPos} />

        <MarkerClusterGroup
          chunkedLoading
          maxClusterRadius={45}
          showCoverageOnHover={false}
          iconCreateFunction={clusterIcon}
        >
          {stations.map((s) => {
            const isCheapest = s[fuelKey] === minPrice;
            const isSelected = s.id === selectedId;
            return (
              <Marker
                key={s.id}
                position={[s[LAT], s[LNG]]}
                icon={pinIcon(s[fuelKey], {
                  cheapest: isCheapest,
                  selected: isSelected,
                  highlighted: s.id === highlightId,
                })}
                zIndexOffset={isSelected ? 1000 : isCheapest ? 500 : 0}
                eventHandlers={{
                  mouseover: () => {
                    cancelHide();
                    setHoverId(s.id);
                  },
                  mouseout: scheduleHide,
                  click: () => {
                    setPinnedId(s.id);
                    setHoverId(null);
                    onSelect(s.id);
                  },
                }}
              />
            );
          })}
        </MarkerClusterGroup>
      </MapContainer>

      <HoverCard
        map={map}
        station={shown}
        fuelKey={fuelKey}
        userPos={userPos}
        onEnter={cancelHide}
        onLeave={scheduleHide}
        onClose={closeCard}
      />

      <div className="map-controls">
        <div className="style-switch" role="radiogroup" aria-label="Estilo del mapa">
          {Object.entries(MAP_STYLES).map(([id, s]) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={mapStyle === id}
              className={mapStyle === id ? "active" : ""}
              onClick={() => setMapStyle(id)}
            >
              {s.label}
            </button>
          ))}
        </div>
        <button type="button" className="locate-btn" onClick={onLocate} disabled={locating}>
          {locating ? "Localizando…" : userPos ? "◎ Actualizar mi ubicación" : "◎ Mi ubicación"}
        </button>
        {geoError && <p className="geo-error">{geoError}</p>}
      </div>
    </div>
  );
}
