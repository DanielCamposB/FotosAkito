const commons = "https://commons.wikimedia.org/wiki/File:";

/** Fotos iniciales de licencia libre: exigen mostrar al autor mientras se usen. Las fotos propias no llevan crédito. */
export const creditos: Record<string, { autor: string; licencia: string; fuente: string }> = {
  "/portada/atardecer.jpg": { autor: "Lhormazabal", licencia: "CC BY-SA 3.0", fuente: `${commons}Algarrobo_Sunset.JPG` },
  "/portada/muelle.jpg": { autor: "Carlos Figueroa Rojas", licencia: "CC BY-SA 4.0", fuente: `${commons}Muelle,_Algarrobo_20230314.jpg` },
  "/portada/el-canelo.jpg": { autor: "Carlos Figueroa Rojas", licencia: "CC BY-SA 4.0", fuente: `${commons}Playa_El_Canelo,_Algarrobo_20230314_02.jpg` },
};
