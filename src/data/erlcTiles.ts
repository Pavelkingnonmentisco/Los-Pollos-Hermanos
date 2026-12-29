// Generato dai dati di presenza tile della mappa ER:LC fall2026.
// Livello 4: copertura completa della città. Livelli 5-7: dettaglio locale su La Mesa.
// I tile di livello 5 lontani da La Mesa vengono richiesti online e, se non disponibili, si usa il livello 4 ingrandito.

export const CITY_TILE_GRID: Record<number, number> = { 4: 15, 5: 30, 6: 60, 7: 120 };

export const CITY_TILE_PRESENCE: Record<number, string> = {
  4: '000011110110000001111111111000001111111111100001111111111100011111111111100001111111111100001111111111100001111111111100001111111111110001111111111110001111111111110001111111111100011111111111100011111111111100011111111111100',
};

export const LOCAL_DETAIL_TILES: Record<number, Array<[number, number]>> = {
  5: [[9, 21], [9, 22], [10, 21], [10, 22]],
  6: [[18, 43], [18, 44], [18, 45], [19, 43], [19, 44], [19, 45], [20, 43], [20, 44], [20, 45]],
  7: [[37, 87], [37, 88], [37, 89], [37, 90], [38, 87], [38, 88], [38, 89], [38, 90], [39, 87], [39, 88], [39, 89], [39, 90], [40, 87], [40, 88], [40, 89], [40, 90]],
};
