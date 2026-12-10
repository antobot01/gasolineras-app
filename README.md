# Gasolineras Madrid – how to run the app

A React + Vite web app that shows fuel prices for Madrid gas stations on a list and an interactive map.
The station data comes from the government geoportal (geoportalgasolineras.es), saved as a daily snapshot. Section 6 explains how to update it.

---

## 1. Requirements

- **Node.js 22** (tested with v22.20.0) and **npm** (tested with 10.9.3)
  - Check with: `node -v` and `npm -v`
- A modern browser (Microsoft Edge, Chrome, or Firefox)
- An internet connection, for the map tiles (OpenStreetMap, Esri, OpenTopoMap)

---

## 2. Folder layout

```
Documents\Claudio\
└── gasolineras-app\          ← the React app (this folder)
    ├── index.html
    ├── package.json
    ├── public\               ← static files served as-is (favicon, icons.svg)
    └── src\
        ├── main.jsx          ← entry point
        ├── App.jsx           ← state, filtering, layout
        ├── App.css           ← all styles (dark + light theme, map, bubbles, mobile sheet)
        ├── index.css         ← minimal global reset
        ├── components\
        │   ├── FilterPanel.jsx   ← filters (fuel, price, companies, search, open now, sort)
        │   ├── StationList.jsx   ← station cards
        │   └── StationMap.jsx    ← map, pins, clusters, hover/tap bubble, map styles, locate
        ├── data\
        │   ├── madrid-stations.json  ← DAILY SNAPSHOT of the government data (npm run fetch-data)
        │   ├── stations.js   ← loads the snapshot
        │   ├── fuels.js      ← fuel definitions and price formatting
        │   └── meta.js       ← "last updated" date (from the snapshot)
        ├── scripts\
        │   └── fetch-stations.mjs  ← downloads the snapshot from the government site
        └── lib\
            ├── geo.js        ← distance, formatting, Google Maps directions URL
            └── hours.js      ← parses opening hours ("Abierta ahora")
```


---

## 3. First-time setup

Open a terminal (PowerShell, Git Bash, or Command Prompt) and run:

```bash
cd "C:\Users\C5403763\Documents\Claudio\gasolineras-app"
npm install
```

This installs the dependencies listed in `package.json`:

| Package | Purpose |
|---|---|
| `react`, `react-dom` | UI |
| `leaflet`, `react-leaflet` | Interactive map |
| `react-leaflet-cluster` | Groups nearby pins into clusters |
| `vite`, `@vitejs/plugin-react` | Dev server and build tool |

You only need to run `npm install` once (or again after `package.json` changes).

---

## 4. Start the website

```bash
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Then open in your browser:

**http://127.0.0.1:5173/**

Leave the terminal open while you use the site. Press `Ctrl + C` in that terminal to stop it.

> The `--host`, `--port` and `--strictPort` options keep the address fixed at `127.0.0.1:5173`.
> You can also just run `npm run dev` and use the address Vite prints.

---

## 5. Build for production (optional)

```bash
npm run build
```

This creates the optimised files in `gasolineras-app\dist\`. To preview them locally:

```bash
npm run preview
```

---

## 6. Update the station data (once a day)

The station data comes from the government geoportal. It changes rarely, so the app reads a saved snapshot instead of calling the government site on every visit.

```bash
npm run fetch-data
```

This takes about a minute (244 stations, one request at a time). It writes `src/data/madrid-stations.json` with the stations, the prices, and the time of download. The header's "Actualizado" date comes from that time. If a run fails, the previous snapshot is kept.

**Manual update, step by step** (what to do each time you want fresh prices):

1. Open a terminal and go to the project folder:
   ```bash
   cd "C:\Users\C5403763\Documents\Claudio\gasolineras-app"
   ```
2. Run the fetch (takes about a minute):
   ```bash
   npm run fetch-data
   ```
   A successful run ends with `Saved 244 stations ...`. If it prints `Fetch failed`, the old file is kept and the app still works.
3. Restart the dev server so the app loads the new file: press `Ctrl + C` in the terminal where it runs, then run `npm run dev -- --host 127.0.0.1 --port 5173 --strictPort`.
4. Reload the page. The header's "Actualizado" date should show the new time.

To update automatically, schedule this command once a day (for example with Windows Task Scheduler) in the `gasolineras-app` folder. Then restart the dev server or rebuild so the app picks up the new file.

---

## 7. Using the site

**Filters (left panel, or the "Filtros" button on phones)**
- **Buscar:** search by brand, street or neighbourhood.
- **Combustible:** 95 / 98 / Diésel / Premium. The price slider and the map follow this choice.
- **Precio máximo:** hide stations above a price.
- **Abierta ahora:** hide stations known to be closed right now (uses the opening hours).
- **Compañía:** tick one or more brands (empty = all).
- **Ordenar por:** price (low→high or high→low), name, or nearest to you (after locating).

**Map (right side on desktop; full screen on phones)**
- **Pins** show the price at each station. Green = cheapest. Blue = selected.
- **Clusters** (numbered circles) group nearby pins. Click one to zoom in.
- **Hover** a pin (mouse) or **tap** it (touch) to open a bubble with all fuel prices, the distance, the opening hours and a "Cómo llegar ↗" button (opens Google Maps directions to that station). Tap the × or the empty map to close it.
- **Estilo del mapa:** Mapa / Satélite / Relieve / Detallado (top right of the map).
- **Mi ubicación:** asks for your location. The map centres on you and distances appear. Press again to re-centre. Your browser must allow location access.
- **Ocultar lista / Mostrar lista** (desktop): hides the list so the map uses the full width.

**Header**
- **Modo claro / Modo oscuro:** switches the interface theme. Your choice is remembered in the browser. The map stays light in both themes.
- **Actualizado …:** date and time the price data was downloaded (from the daily snapshot).

**Phones (under ~900 px wide)**
- The map is full screen. The station list is a **bottom sheet**: tap "▲ Ver N gasolineras" to open it.

---

## 8. Troubleshooting

| Problem | What to do |
|---|---|
| Page is blank after editing code | Stop the dev server (`Ctrl + C`) and start it again with the command in section 4. A stale hot-reload state caused this during development. |
| `npm` or `node` not recognised | Install Node.js 22 from nodejs.org and open a new terminal. |
| Port 5173 already in use | Find the old process and stop it, or change `--port` (and then use the new address). |
| Map is grey or has no streets | Check the internet connection. Tiles load from external servers. |
| "Mi ubicación" shows a permission message | Allow location access for the site in the browser (lock icon in the address bar), and check Windows location settings. |
| "No se pudo obtener tu ubicación" | The position request failed (common on desktops without location hardware or indoors). Try again or use the site without location. |

---

## 9. Known limitations (current state)

- **Snapshot, not live.** Prices are as of the last `npm run fetch-data`. Run it (or schedule it) to refresh.
- **Brand names are as the government publishes them.** Variants such as `ÁREA 117` / `ÁREA117` and many `BP …` names appear as separate companies in the filter. Grouping them into one brand is not done yet.
- **Station photos:** not used. Station cards and bubbles are text only, by request. Google Places photos were discussed but need an API key and a decision about how to use it.
- **Distances are straight-line**, not driving distances. The Google Maps button gives the driving route.
- **Hover bubble and touch behaviour** were checked in code and in screenshots, but not by clicking in a live browser during development. Please test them yourself.
- **Opening hours:** the government formats are parsed (for example `L-D: 24H`, `L-V: 07:00-21:30; S: 08:00-15:30`, split shifts). Unreadable formats stay visible under "Abierta ahora".

---

## 10. Backup

To back up the project, copy the whole folder `gasolineras-app` (you can skip `node_modules` and `dist`, which `npm install` and `npm run build` recreate). Keep this README with it.

---

## 11. Status and handoff

### Current state
- Working React app with the real Madrid data snapshot (244 stations, 230 with a 95 price on the last run).
- Features: filters (fuel, price, companies, search, "Abierta ahora", sort), list and map side by side, price pins, clusters, hover/tap bubble with all fuels and a Google Maps link, map styles (street, satellite, topo, detailed), "Mi ubicación", list hide/show, dark/light UI theme, phone bottom sheet.
- No station photos. Station cards and bubbles are text only, by request.

### Government data (reference for future work)
- `GET /geoportal/rest/getProvincias`: province list. Madrid is id `28`.
- `POST /geoportal/rest/getMunicipios`: **form-encoded** body `idProvincia=28` (a JSON body returns an empty list). Madrid city is id `4354`.
- `POST /geoportal/rest/busquedaEstacionesMapa`: JSON body with `idMunicipio` and `idProducto` empty. Returns the station ids.
- `GET /geoportal/rest/{id}/busquedaEstacionPrecio`: one station, with brand, address, hours, coordinates and named prices (`precioGasolina95E5`, `precioGasolina98E5`, `precioGasoleoA`, `precioGasoleoPremium`, and others). This is the call the fetch script uses.
- `GET /geoportal/rest/{id}/busquedaEstacion`: station details, but no prices. Product and list endpoints need authentication.

### Open items
1. **Automatic daily refresh:** not set up. Schedule `npm run fetch-data` in Windows Task Scheduler (once a day).
2. **Brand grouping:** variants such as `ÁREA 117` / `ÁREA117` and many `BP …` names appear as separate companies in the filter.
3. **Station photos:** not used. Options discussed: Google Places photos (needs an API key, and a decision on how the key is exposed) or user-supplied images.
4. **Browser testing:** hover bubble, tap behaviour, the locate button, and the list/map highlight have been checked in code and screenshots only. Please test them in a real browser.
5. **Price date:** the government response has no per-station price date, so the header date is the snapshot download time.

---

## 12. Publishing: GitHub and Vercel

This section is a step-by-step guide. Use a **personal** GitHub and Vercel account, not a work account. Run the commands from the `gasolineras-app` folder unless a step says otherwise.

### 12.1 What you need once
- A personal GitHub account (github.com) and a Vercel account (vercel.com). Sign up to Vercel with the GitHub account.
- **Git**: git-scm.com
- **GitHub CLI**: `winget install GitHub.cli`, then open a new terminal.
- **Node.js 22**, as in section 1.

### 12.2 Set up Git for this project only
Use the personal identity for this project, and do not set it globally. Replace the placeholders with your own details:

```bash
git config user.name "Your Name"
git config user.email "your-username@users.noreply.github.com"
```

### 12.3 Check the `.gitignore` file
The project already has a `.gitignore` file, which excludes `node_modules` and `dist`. Open it and make sure it also contains these lines, so that secrets are not published to GitHub:

```
.env
.env.*
```

Add them at the end of the file if they're missing.

### 12.4 Make the first commit
```bash
git init -b main
git add .
git commit -m "Initial commit"
```

### 12.5 Create the GitHub repository and push
Log in to GitHub from the terminal with your **personal** account. Choose GitHub.com, HTTPS, and log in with the browser:

```bash
gh auth login
gh repo create gasolineras-app --private --source=. --remote=origin --push
```

The repository is created as **private**. Make it public only if you want anyone to see the code. Check that the account shown on github.com is the personal one.

### 12.6 Deploy on Vercel
1. Go to vercel.com, log in with GitHub, and choose **Add New… → Project**.
2. Import the `gasolineras-app` repository.
3. Vercel detects Vite. Keep the defaults: build command `npm run build`, output directory `dist`.
4. Click **Deploy**. Vercel gives you a URL, and it redeploys automatically on every push to `main`.

Vercel's free Hobby plan is for personal, non-commercial use. Check its terms before using the site commercially.

### 12.7 Update the station data and publish it
1. Refresh the data (section 6): `npm run fetch-data`.
2. Save and publish the new file:
   ```bash
   git add src/data/madrid-stations.json
   git commit -m "Update station data"
   git push
   ```
3. Vercel rebuilds and publishes the new version. Check the deployment in the Vercel dashboard.

### 12.8 Make a change safely (preview before publishing)
1. Create a branch: `git switch -c my-change`
2. Make the change, then commit and push it: `git add . && git commit -m "Describe the change" && git push -u origin my-change`
3. Open a pull request: `gh pr create --fill`. Vercel builds a **preview URL** for it. Test the preview.
4. When it works, merge it on GitHub (or run `gh pr merge --squash`). Vercel publishes the change to the main site.

### 12.9 Not set up yet
- **Automatic daily data refresh** with GitHub Actions. It would run `npm run fetch-data` on a schedule and commit the result. Not configured; the data is refreshed manually for now.
