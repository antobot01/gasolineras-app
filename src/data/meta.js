// "Last updated" text, taken from the time the snapshot was downloaded.
import snapshot from "./madrid-stations.json";

export const DATA_UPDATED = new Date(snapshot.fetchedAt).toLocaleString("es-ES", {
  dateStyle: "short",
  timeStyle: "short",
});
