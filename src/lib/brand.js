// Groups the government "Rótulo" labels into one company name for the filter.
// Labels such as "BP ISLA AZUL" or "SHELL ATALAYUELA 365" belong to a chain, so they
// are matched by the chain name at the start of the label. Other labels are kept as
// they are (trimmed, upper case, accents removed) so that spelling variants still
// merge, e.g. "NATURGY " and "NATURGY".

const CHAINS = ["REPSOL", "BP", "CEPSA", "SHELL", "GALP", "NATURGY"];

export function brandOf(label) {
  const norm = (label || "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toUpperCase()
    .replace(/\s+/g, " ")
    .trim();

  if (/^AREA ?117\b/.test(norm)) return "ÁREA 117";

  for (const chain of CHAINS) {
    if (norm === chain || norm.startsWith(chain + " ") || norm.startsWith(chain + "&")) {
      return chain;
    }
  }
  return norm;
}
