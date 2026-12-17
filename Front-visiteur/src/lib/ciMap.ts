import data from '../assets/ci-regions.json';

export type MapRegion = {
  id: string;
  name: string;
  path: string;
  cx: number;
  cy: number;
  code: string;
  type: 'region' | 'district_autonome';
};

export type CIMapData = {
  viewBox: [number, number];
  projection: {
    lonMin: number;
    latMax: number;
    k: number;
    scale: number;
    pad: number;
  };
  source: string;
  regions: MapRegion[];
};

export const ciMap = data as CIMapData;

/**
 * Projette une latitude/longitude dans le repère SVG de la carte.
 * Les coordonnées doivent être exprimées en degrés (WGS84 / CRS84).
 */
export function projectPoint(
  lat: number,
  lng: number,
): { x: number; y: number } {
  const { lonMin, latMax, k, scale, pad } = ciMap.projection;

  return {
    x: (lng - lonMin) * k * scale + pad,
    y: (latMax - lat) * scale + pad,
  };
}

/** Retourne les 31 régions administratives. */
export const ciRegions = ciMap.regions.filter(
  (region) => region.type === 'region',
);

/** Retourne les 2 districts autonomes. */
export const ciAutonomousDistricts = ciMap.regions.filter(
  (region) => region.type === 'district_autonome',
);

/** Recherche un territoire par son identifiant. */
export function getTerritoryById(id: string): MapRegion | undefined {
  return ciMap.regions.find((region) => region.id === id);
}
