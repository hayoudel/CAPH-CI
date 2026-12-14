
import { ciMap } from '../lib/ciMap';
import type { ApiDelegation, Delegation } from '../types';

const normalizeName = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’]/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

export const getTerritoryId = (
  regionName?: string | null,
): string | null => {
  if (!regionName) return null;

  const normalized = normalizeName(regionName);

  const territory = ciMap.regions.find(
    (item) => normalizeName(item.name) === normalized,
  );

  return territory?.id ?? null;
};

export const mapDelegation = (
  item: ApiDelegation,
): Delegation => ({
  id: String(item.id),
  name: item.nom,
  commune: item.commune,
  responsableNom: item.responsableNom,
  telephone: item.telephone,
  email: item.email,
  adresse: item.adresse,
  description: item.description,
  statut: item.statut,
  region: item.region?.libelle ?? '',
  zoneId: getTerritoryId(item.region?.libelle),
  lat: item.latitude,
  lng: item.longitude,
  nombreOph: item.nombreOph,
});

export const mapDelegations = (
  items: ApiDelegation[],
): Delegation[] => items.map(mapDelegation);
