import { useState } from "react";
import { FUELS, formatPrice } from "../data/fuels";

export default function FilterPanel({
  fuel,
  onFuelChange,
  openNow,
  onOpenNowChange,
  bounds,
  maxPrice,
  onMaxPriceChange,
  brands, // [{ name, count }]
  selectedBrands,
  onToggleBrand,
  query,
  onQueryChange,
  sort,
  onSortChange,
  onReset,
}) {
  const [brandQuery, setBrandQuery] = useState("");
  const visibleBrands = brands.filter((b) =>
    b.name.toLowerCase().includes(brandQuery.trim().toLowerCase())
  );

  return (
    <aside className="filters" aria-label="Filtros">
      <div className="filters-head">
        <h2>Filtrar</h2>
        <button type="button" className="link-btn" onClick={onReset}>
          Limpiar
        </button>
      </div>

      <label className="field">
        <span className="field-label">Buscar</span>
        <div className="search-box">
          <span aria-hidden="true">⌕</span>
          <input
            type="search"
            value={query}
            placeholder="Marca, calle, barrio…"
            onChange={(e) => onQueryChange(e.target.value)}
          />
        </div>
      </label>

      <div className="field">
        <span className="field-label" id="fuel-label">Combustible</span>
        <div className="segmented" role="radiogroup" aria-labelledby="fuel-label">
          {Object.entries(FUELS).map(([id, f]) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={fuel === id}
              className={fuel === id ? "active" : ""}
              onClick={() => onFuelChange(id)}
            >
              {f.short}
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <label className="field-label" htmlFor="maxPrice">
          Precio máximo <output>{formatPrice(maxPrice)}</output>
        </label>
        <input
          id="maxPrice"
          type="range"
          min={bounds.min}
          max={bounds.max}
          step={0.01}
          value={maxPrice}
          onChange={(e) => onMaxPriceChange(Number(e.target.value))}
        />
        <div className="range-scale">
          <span>{formatPrice(bounds.min)}</span>
          <span>{formatPrice(bounds.max)}</span>
        </div>
      </div>

      <label className="toggle-row">
        <input
          type="checkbox"
          checked={openNow}
          onChange={(e) => onOpenNowChange(e.target.checked)}
        />
        <span className="switch" aria-hidden="true" />
        <span>Abierta ahora</span>
      </label>

      <label className="field">
        <span className="field-label">Ordenar por</span>
        <select value={sort} onChange={(e) => onSortChange(e.target.value)}>
          <option value="price-asc">Precio: menor a mayor</option>
          <option value="price-desc">Precio: mayor a menor</option>
          <option value="name">Compañía (A-Z)</option>
          <option value="distance">Más cercana a mí</option>
        </select>
      </label>

      <details className="brand-select">
        <summary>
          <span className="field-label">Compañía</span>
          <span className="brand-summary">
            {selectedBrands.size === 0 ? "Todas" : `${selectedBrands.size} seleccionadas`}
          </span>
        </summary>
        <div className="brand-panel">
          <div className="search-box">
            <span aria-hidden="true">⌕</span>
            <input
              type="search"
              value={brandQuery}
              placeholder="Buscar compañía…"
              onChange={(e) => setBrandQuery(e.target.value)}
              aria-label="Buscar compañía"
            />
          </div>
          <ul className="brand-list">
            {visibleBrands.map((b) => (
              <li key={b.name}>
                <label className="brand-option">
                  <input
                    type="checkbox"
                    checked={selectedBrands.has(b.name)}
                    onChange={() => onToggleBrand(b.name)}
                  />
                  <span className="brand-name">{b.name}</span>
                  <small>{b.count}</small>
                </label>
              </li>
            ))}
            {visibleBrands.length === 0 && <li className="brand-none">Ninguna compañía</li>}
          </ul>
        </div>
      </details>
    </aside>
  );
}
