import { afterEach, describe, expect, it, vi } from 'vitest';
import { api, ApiError } from '../api/client';
import type { SessionUser } from '../api/types';
import { peut, typesRapport } from '../lib/droits';

const compte = (role: string) => ({ role } as SessionUser);

describe('droits de l’espace membres (même matrice que l’API)', () => {
  it('le Représentant habilité hérite du Secrétaire général et du Trésorier', () => {
    const rep = compte('REPRESENTANT_HABILITE');
    expect(peut(rep, 'gestion')).toBe(true);
    expect(peut(rep, 'redaction')).toBe(true);
    expect(peut(rep, 'cotisations')).toBe(true);
    expect(typesRapport(rep)).toEqual(['ACTIVITE', 'FINANCIER']);
  });
  it('le Secrétaire général rédige mais ne gère pas l’OPH', () => {
    const sg = compte('SECRETAIRE_GENERAL');
    expect(peut(sg, 'redaction')).toBe(true);
    expect(peut(sg, 'gestion')).toBe(false);
    expect(peut(sg, 'propositions')).toBe(false);
    expect(typesRapport(sg)).toEqual(['ACTIVITE']);
  });
  it('l’adhérent personne physique n’a ni OPH ni rapports', () => {
    const pp = compte('ADHERENT_PERSONNE_PHYSIQUE');
    expect(peut(pp, 'oph')).toBe(false);
    expect(peut(pp, 'rapports')).toBe(false);
    expect(peut(pp, 'cotisations')).toBe(true);
  });
});

describe('client API', () => {
  afterEach(() => vi.restoreAllMocks());
  it('rattache les erreurs de validation de l’API aux champs', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({
      message: 'Certaines informations sont invalides.', erreurs: [{ champ: 'titre', messages: ['Le titre doit contenir au moins 3 caractères.'] }],
    }), { status: 400 }));
    const err = await api('/member/proposals/news', { method: 'POST', body: {} }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).message).toBe('Certaines informations sont invalides.');
    expect((err as ApiError).fieldErrors).toEqual([{ field: 'titre', message: 'Le titre doit contenir au moins 3 caractères.' }]);
    expect(vi.mocked(fetch).mock.calls[0][0]).toBe('/api/member/proposals/news');
  });
});
