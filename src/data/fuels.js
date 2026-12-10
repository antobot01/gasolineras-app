// Fuel definitions. `key` matches the column names in the official CSV.
export const FUELS = {
  gasolina95: { label: "Gasolina 95 E5", short: "95", key: "Precio Gasolina 95 E5" },
  gasolina98: { label: "Gasolina 98 E5", short: "98", key: "Precio Gasolina 98 E5" },
  diesel: { label: "Gasóleo A", short: "Diésel", key: "Precio Gasoleo A" },
  dieselPremium: { label: "Gasóleo Premium", short: "Premium", key: "Precio Gasoleo Premium" },
};

const priceFmt = new Intl.NumberFormat("es-ES", {
  minimumFractionDigits: 3,
  maximumFractionDigits: 3,
});

export const formatPrice = (n) => `${priceFmt.format(n)} €`;
export const formatNumber = (n) => priceFmt.format(n);
