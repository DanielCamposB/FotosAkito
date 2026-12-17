const clp = new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 });

export const formatoCLP = (pesos: number) => clp.format(pesos);
