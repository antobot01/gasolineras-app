// Downloads the Madrid gas station list and prices from the government geoportal,
// and saves a snapshot the app reads. Run once a day with: npm run fetch-data
//
// Flow (same calls as the official site):
//   1. POST getMunicipios (form: idProvincia=28)      -> find "Madrid" (id 4354)
//   2. POST busquedaEstacionesMapa (idMunicipio=4354) -> list of station ids
//   3. GET  {id}/busquedaEstacionPrecio               -> details + named prices, per station
//
// Requests are sequential with a short pause, so the government server isn't overloaded.
// If the run fails, the existing snapshot is kept untouched.

import { writeFileSync, renameSync, existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const BASE = "https://geoportalgasolineras.es/geoportal/rest";
const PROVINCE_ID = "28"; // Madrid (province)
const MUNICIPALITY_NAME = "Madrid";
const PAUSE_MS = 250;
const RETRIES = 2;
const OUT = join(dirname(fileURLToPath(import.meta.url)), "..", "src", "data", "madrid-stations.json");

const HEADERS = { Accept: "application/json", "User-Agent": "Mozilla/5.0" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function request(url, init = {}, attempt = 0) {
  try {
    const res = await fetch(url, {
      ...init,
      headers: { ...HEADERS, ...(init.headers || {}) },
      signal: AbortSignal.timeout(30000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
    return await res.json();
  } catch (err) {
    if (attempt < RETRIES) {
      await sleep(1000 * (attempt + 1));
      return request(url, init, attempt + 1);
    }
    throw err;
  }
}

// Municipality lookup: the endpoint takes form-encoded data, not JSON.
async function findMunicipalityId() {
  const municipios = await request(`${BASE}/getMunicipios`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: `idProvincia=${PROVINCE_ID}`,
  });
  const madrid = municipios.find((m) => m.desMunicipio === MUNICIPALITY_NAME);
  if (!madrid) throw new Error(`Municipality "${MUNICIPALITY_NAME}" not found`);
  return String(madrid.id);
}

// Station search: idProducto empty returns every station in the municipality.
async function listStationIds(municipalityId) {
  const body = {
    tipoEstacion: "EESS",
    idProvincia: PROVINCE_ID,
    idMunicipio: municipalityId,
    idProducto: "",
    rotulo: "",
    eessEconomicas: false,
    conPlanesDescuento: false,
    horarioInicial: "",
    horarioFinal: "",
    calle: "",
    numero: "",
    codPostal: "",
    tipoVenta: "P",
    tipoServicio: null,
    idOperador: "",
    nombrePlan: "",
    idTipoDestinatario: null,
    x0: "",
    y0: "",
    x1: "",
    y1: "",
  };
  const data = await request(`${BASE}/busquedaEstacionesMapa`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return data.estaciones.listaEstaciones.map((e) => e.id);
}

// Maps one government record to the fields the app uses (same names as the CSV columns).
function toStation(r) {
  return {
    id: String(r.eessId),
    "Rótulo": r.rotulo,
    "Dirección": r.direccion,
    "Localidad": r.localidad || r.municipio,
    "C.P.": r.codPostal,
    "Latitud": r.coordenadaY,
    "Longitud (WGS84)": r.coordenadaX,
    "Horario": r.horario,
    "Precio Gasolina 95 E5": r.precioGasolina95E5,
    "Precio Gasolina 98 E5": r.precioGasolina98E5,
    "Precio Gasoleo A": r.precioGasoleoA,
    "Precio Gasoleo Premium": r.precioGasoleoPremium,
  };
}

async function main() {
  const started = new Date();
  console.log("Fetching Madrid municipality id...");
  const municipalityId = await findMunicipalityId();

  console.log(`Listing stations for municipality ${municipalityId}...`);
  const ids = await listStationIds(municipalityId);
  console.log(`${ids.length} stations found. Fetching details and prices...`);

  const stations = [];
  let failed = 0;
  for (let i = 0; i < ids.length; i++) {
    try {
      const r = await request(`${BASE}/${ids[i]}/busquedaEstacionPrecio`);
      stations.push(toStation(r));
    } catch (err) {
      failed++;
      console.warn(`  skipped ${ids[i]}: ${err.message}`);
    }
    if ((i + 1) % 25 === 0) console.log(`  ${i + 1}/${ids.length}`);
    await sleep(PAUSE_MS);
  }

  // Safety: never replace a good snapshot with an empty or mostly failed one
  if (stations.length < ids.length * 0.9) {
    throw new Error(`Only ${stations.length}/${ids.length} stations fetched; keeping previous snapshot`);
  }

  const snapshot = {
    fetchedAt: started.toISOString(),
    source: "geoportalgasolineras.es (Madrid municipality)",
    stationCount: stations.length,
    stations,
  };

  // Write to a temp file first, then rename, so the app never reads a half-written file
  const tmp = OUT + ".tmp";
  writeFileSync(tmp, JSON.stringify(snapshot, null, 2), "utf8");
  renameSync(tmp, OUT);

  console.log(`Saved ${stations.length} stations (${failed} skipped) to src/data/madrid-stations.json`);
}

main().catch((err) => {
  console.error(`Fetch failed: ${err.message}`);
  if (existsSync(OUT)) {
    const { fetchedAt } = JSON.parse(readFileSync(OUT, "utf8"));
    console.error(`Previous snapshot kept (fetched ${fetchedAt}).`);
  }
  process.exitCode = 1;
});
