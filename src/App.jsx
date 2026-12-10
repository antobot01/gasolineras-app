import { useEffect, useMemo, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";
import "./App.css";
import FilterPanel from "./components/FilterPanel";
import StationList from "./components/StationList";
import StationMap from "./components/StationMap";
import STATIONS from "./data/stations";
import { FUELS, formatPrice } from "./data/fuels";
import { DATA_UPDATED } from "./data/meta";
import { distanceKm } from "./lib/geo";
import { isOpenAt } from "./lib/hours";
import { brandOf } from "./lib/brand";

const DEFAULTS = {
  fuel: "gasolina95",
  query: "",
  sort: "price-asc",
};

export default function App() {
  const [fuel, setFuel] = useState(DEFAULTS.fuel);
  const [maxPrice, setMaxPrice] = useState(null); // null = no limit
  const [selectedBrands, setSelectedBrands] = useState(() => new Set());
  const [query, setQuery] = useState(DEFAULTS.query);
  const [sort, setSort] = useState(DEFAULTS.sort);
  const [openNow, setOpenNow] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [highlightId, setHighlightId] = useState(null); // list card under the cursor
  const [sheetOpen, setSheetOpen] = useState(false); // phone: station list sheet
  const [listHidden, setListHidden] = useState(false); // desktop: hide the list, map fills the width
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [userPos, setUserPos] = useState(null); // { lat, lng }
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState(null);
  const [locateSeq, setLocateSeq] = useState(0); // bumps on each successful locate
  // UI theme. Dark is the default; the choice is remembered between visits.
  const [theme, setTheme] = useState(() => localStorage.getItem("theme") || "dark");

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("theme", theme);
  }, [theme]);

  // Phones: the header can wrap to several lines, so the full-screen map and filter
  // panel start right below it. Measure it and expose the height to the CSS.
  const headerRef = useRef(null);
  useEffect(() => {
    const el = headerRef.current;
    const update = () =>
      document.documentElement.style.setProperty("--header-h", `${el.offsetHeight}px`);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const fuelKey = FUELS[fuel].key;

  // Price range for the selected fuel (drives the slider)
  const bounds = useMemo(() => {
    const prices = STATIONS.map((s) => s[fuelKey]).filter((p) => p != null);
    return {
      min: Math.floor(Math.min(...prices) * 100) / 100,
      max: Math.ceil(Math.max(...prices) * 100) / 100,
    };
  }, [fuelKey]);

  const effectiveMax = maxPrice ?? bounds.max;

  // Company list with counts
  const brands = useMemo(() => {
    const counts = {};
    STATIONS.forEach((s) => {
      const brand = brandOf(s["Rótulo"]);
      counts[brand] = (counts[brand] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => a.name.localeCompare(b.name, "es"));
  }, []);

  // Filtering and sorting: recalculated whenever a filter changes
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const now = new Date();
    const list = STATIONS.filter((s) => {
      const price = s[fuelKey];
      if (price == null) return false;
      if (price > effectiveMax) return false;
      if (selectedBrands.size && !selectedBrands.has(brandOf(s["Rótulo"]))) return false;
      // Unknown schedules are kept: only stations known to be closed are hidden
      if (openNow && isOpenAt(s["Horario"], now) === false) return false;
      if (q && !`${s["Rótulo"]} ${s["Dirección"]} ${s["Localidad"]}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });

    const byPrice = (a, b) => a[fuelKey] - b[fuelKey];
    const distTo = (s) =>
      distanceKm(userPos.lat, userPos.lng, s["Latitud"], s["Longitud (WGS84)"]);

    const compare = {
      "price-asc": byPrice,
      "price-desc": (a, b) => b[fuelKey] - a[fuelKey],
      name: (a, b) => a["Rótulo"].localeCompare(b["Rótulo"], "es") || a[fuelKey] - b[fuelKey],
      // Without a location there is no distance, so fall back to price
      distance: userPos ? (a, b) => distTo(a) - distTo(b) : byPrice,
    }[sort];

    return list.sort(compare);
  }, [fuelKey, effectiveMax, selectedBrands, query, sort, openNow, userPos]);

  const stats = useMemo(() => {
    if (!visible.length) return null;
    const prices = visible.map((s) => s[fuelKey]);
    return {
      min: Math.min(...prices),
      max: Math.max(...prices),
      avg: prices.reduce((a, b) => a + b, 0) / prices.length,
    };
  }, [visible, fuelKey]);

  function handleFuelChange(next) {
    setFuel(next);
    setMaxPrice(null); // slider range follows the new fuel
    setSelectedId(null);
  }

  function toggleBrand(name) {
    setSelectedBrands((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  }

  function resetAll() {
    setFuel(DEFAULTS.fuel);
    setMaxPrice(null);
    setSelectedBrands(new Set());
    setQuery(DEFAULTS.query);
    setSort(DEFAULTS.sort);
    setOpenNow(false);
    setSelectedId(null);
  }

  function handleSelect(id) {
    setSelectedId(id);
    setSheetOpen(false); // on phones, collapse the list so the map shows the station
  }

  function locate() {
    if (!navigator.geolocation) {
      setGeoError("Tu navegador no permite obtener la ubicación.");
      return;
    }
    setLocating(true);
    setGeoError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserPos({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocateSeq((n) => n + 1);
        setLocating(false);
      },
      (err) => {
        setLocating(false);
        setGeoError(
          err.code === err.PERMISSION_DENIED
            ? "Permiso de ubicación denegado. Actívalo en el navegador para usar esta función."
            : "No se pudo obtener tu ubicación. Inténtalo de nuevo."
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }

  return (
    <>
      <header className="site-header" ref={headerRef}>
        <div>
          <div className="brand-row">
            <span className="logo" aria-hidden="true">⛽</span>
            <h1>Precios de carburantes</h1>
          </div>
          <p className="subtitle">
            Madrid · Actualizado {DATA_UPDATED}
          </p>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="theme-toggle"
            aria-pressed={theme === "light"}
            onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
          >
            {theme === "dark" ? "☀︎ Modo claro" : "☾ Modo oscuro"}
          </button>
          <button
            type="button"
            className="filter-toggle"
            aria-expanded={filtersOpen}
            onClick={() => setFiltersOpen((o) => !o)}
          >
            Filtros
          </button>
        </div>
      </header>

      <main className="layout">
        <div className={filtersOpen ? "filters-wrap open" : "filters-wrap"}>
          <FilterPanel
            fuel={fuel}
            onFuelChange={handleFuelChange}
            openNow={openNow}
            onOpenNowChange={setOpenNow}
            bounds={bounds}
            maxPrice={effectiveMax}
            onMaxPriceChange={setMaxPrice}
            brands={brands}
            selectedBrands={selectedBrands}
            onToggleBrand={toggleBrand}
            query={query}
            onQueryChange={setQuery}
            sort={sort}
            onSortChange={setSort}
            onReset={resetAll}
          />
        </div>

        <section className="results" aria-label="Resultados">
          <div className="stats" aria-live="polite">
            {stats && (
              <>
                <div className="stat best">
                  <dt>Más barata</dt>
                  <dd>{formatPrice(stats.min)}</dd>
                </div>
                <div className="stat">
                  <dt>Media</dt>
                  <dd>{formatPrice(stats.avg)}</dd>
                </div>
                <div className="stat">
                  <dt>Más cara</dt>
                  <dd>{formatPrice(stats.max)}</dd>
                </div>
                <div className="stat">
                  <dt>Gasolineras</dt>
                  <dd>{visible.length}</dd>
                </div>
              </>
            )}
          </div>

          {visible.length === 0 ? (
            <div className="empty">
              <p>No hay gasolineras que cumplan estos filtros.</p>
              <button type="button" className="btn" onClick={resetAll}>
                Limpiar filtros
              </button>
            </div>
          ) : (
            <>
              <div className="results-toolbar">
                <button
                  type="button"
                  className="list-toggle"
                  aria-pressed={listHidden}
                  onClick={() => setListHidden((h) => !h)}
                >
                  {listHidden ? "▸ Mostrar lista" : "◂ Ocultar lista"}
                </button>
              </div>
              <div className={`content ${listHidden ? "list-hidden" : ""}`}>
              <div className={`list-pane ${sheetOpen ? "open" : ""}`}>
                <button
                  type="button"
                  className="sheet-handle"
                  aria-expanded={sheetOpen}
                  onClick={() => setSheetOpen((o) => !o)}
                >
                  {sheetOpen ? "▼ Ocultar lista" : `▲ Ver ${visible.length} gasolineras`}
                </button>
                <p className="count">
                  {visible.length === 1 ? "1 gasolinera" : `${visible.length} gasolineras`}
                </p>
                <StationList
                  stations={visible}
                  fuelKey={fuelKey}
                  fuelLabel={FUELS[fuel].label}
                  selectedId={selectedId}
                  onSelect={handleSelect}
                  onHover={setHighlightId}
                  userPos={userPos}
                />
              </div>
              <div className="map-pane">
                <StationMap
                  stations={visible}
                  fuelKey={fuelKey}
                  selectedId={selectedId}
                  onSelect={handleSelect}
                  highlightId={highlightId}
                  userPos={userPos}
                  locating={locating}
                  geoError={geoError}
                  onLocate={locate}
                  locateSeq={locateSeq}
                />
              </div>
            </div>
            </>
          )}
        </section>
      </main>
    </>
  );
}
