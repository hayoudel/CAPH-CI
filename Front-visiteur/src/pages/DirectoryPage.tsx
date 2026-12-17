import { useQuery } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import PageHero from '../components/PageHero';

import { usePageTitle } from '../lib/usePageTitle';
import { Alert } from '../ui/Alert';
import { Button, LinkButton } from '../ui/Button';
import { TextField } from '../ui/Field';
import { Spinner } from '../ui/Spinner';
import { pagePath } from '../routes/paths';

const LIMIT = 12;



export function DirectoryPage() {
  usePageTitle('Annuaire des OPH');

  const [params, setParams] = useSearchParams();
  const [text, setText] = useState(params.get('q') ?? '');

  const page = Number(params.get('page') ?? 1) || 1;

  const query = {
    q: params.get('q') ?? undefined,
    regionId: params.get('regionId') ?? undefined,
    typeHandicapId: params.get('typeHandicapId') ?? undefined,
    delegationId: params.get('delegationId') ?? undefined,
    page,
    limit: LIMIT,
  };

  const list = useQuery({
    queryKey: ['directory', query],
    queryFn: () => api.directoryOrganizations(query),
    placeholderData: (prev) => prev,
  });

const setParam = (key: string, value: string) => {
  const next = new URLSearchParams(params);

  if (value) next.set(key, value);
  else next.delete(key);

  next.delete('page');
  setParams(next);
};

// Fonction appelée quand on clique sur la croix
const clearSearchText = () => {
  setText('');

  const next = new URLSearchParams(params);
  next.delete('q');
  next.delete('page');

  setParams(next);
};


const submit = (e: FormEvent) => {
  e.preventDefault();
  setParam('q', text.trim());
};
const reset = () => {
  setText('');
  setParams(new URLSearchParams());
};

  const total = list.data?.meta.total ?? 0;
  const pages = list.data?.meta.totalPages ?? 1;
  const hasFilter = Boolean(
    params.get('q') ||
    params.get('regionId') ||
    params.get('typeHandicapId') ||
    params.get('delegationId')
  );

  // Options construites à partir des organisations récupérées
  const organizations = list.data?.items ?? [];

  const regions = Array.from(
    new Map(
      organizations
        .filter((o) => o.region)
        .map((o) => [o.region!.id, o.region!])
    ).values()
  );

  const typesHandicap = Array.from(
    new Map(
      organizations.flatMap((o) =>
        o.typesHandicap.map((type) => [type.id, type] as const)
      )
    ).values()
  );

  const delegations = Array.from(
    new Map(
      organizations.flatMap((o) =>
        o.delegationsOph.map((delegation) => [
          delegation.id,
          delegation,
        ] as const)
      )
    ).values()
  );

  const filterStyle: React.CSSProperties = {
    width: '100%',
    height: 46,
    border: '1px solid #d5d9d6',
    borderRadius: 9,
    padding: '0 12px',
    background: '#fff',
    color: '#333',
    fontSize: 14,
    outline: 'none',
  };

  const labelStyle: React.CSSProperties = {
    display: 'block',
    color: '#075637',
    fontWeight: 700,
    fontSize: 14,
    marginBottom: 9,
  };

  const cardStyle: React.CSSProperties = {
    background: '#fff',
    border: '1px solid #e8ece9',
    borderRadius: 14,
    padding: 22,
    minWidth: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: 16,
    transition: 'box-shadow 0.2s ease',
  };

  return (
    <div style={{ background: '#fff', minHeight: '100vh' }}>
      <PageHero
        title="Annuaire des OPH"
        subtitle="Retrouvez les organisations de personnes handicapées, leurs domaines d’intervention et leurs coordonnées."
        breadcrumbs={[
          { label: 'Adhérer', page: 'adhesion' },
          { label: 'Annuaire des OPH' },
        ]}
      />

      {/* Zone des filtres et du nombre de résultats */}
 
<section
  style={{
    background: '#f4f6f5',
    padding: '32px 20px',
  }}
>
  <div
    className="container"
    style={{ maxWidth: 1450, margin: '0 auto' }}
  >
    <form
      onSubmit={submit}
      role="search"
      aria-label="Rechercher une organisation"
      style={{
        background: '#ffffff',
        border: '1px solid #e5ebe7',
        borderRadius: 16,
        padding: 24,
        display: 'grid',
        gridTemplateColumns: '1.5fr 1fr 1.2fr 1fr auto',
        gap: 14,
        alignItems: 'end',
        boxShadow: '0 4px 15px rgba(0, 50, 25, 0.04)',
      }}
    >
      {/* Recherche */}
      <div style={{ minWidth: 0 }}>
        <label
          style={{
            display: 'block',
            color: '#164b32',
            fontSize: 13,
            fontWeight: 700,
            marginBottom: 9,
          }}
        >
          Rechercher
        </label>

    <input
  type="search"
  value={text}
  onChange={(e) => {
    const value = e.target.value;
    setText(value);

    // Si la croix vide le champ, supprimer aussi la recherche appliquée
    if (value === '') {
      const next = new URLSearchParams(params);
      next.delete('q');
      next.delete('page');
      setParams(next);
    }
  }}
  onKeyDown={(e) => {
    if (e.key === 'Escape') {
      clearSearchText();
    }
  }}
  style={{
    width: '100%',
    height: 46,
    boxSizing: 'border-box',
    border: '1px solid #dce4de',
    borderRadius: 9,
    padding: '0 13px',
    background: '#fafcfb',
    color: '#263b30',
    fontSize: 13,
    outline: 'none',
  }}
/>
      </div>

      {/* Région */}
      <div style={{ minWidth: 0 }}>
        <label
          style={{
            display: 'block',
            color: '#164b32',
            fontSize: 13,
            fontWeight: 700,
            marginBottom: 9,
          }}
        >
          Région
        </label>

        <select
          value={params.get('regionId') ?? ''}
          onChange={(e) => setParam('regionId', e.target.value)}
          style={{
            width: '100%',
            height: 46,
            boxSizing: 'border-box',
            border: '1px solid #dce4de',
            borderRadius: 9,
            padding: '0 10px',
            background: '#fafcfb',
            color: '#263b30',
            fontSize: 13,
            cursor: 'pointer',
            outline: 'none',
          }}
        >
          <option value="">Toutes les régions</option>
          {regions.map((region) => (
            <option key={region.id} value={region.id}>
              {region.libelle}
            </option>
          ))}
        </select>
      </div>

      {/* Type de handicap */}
      <div style={{ minWidth: 0 }}>
        <label
          style={{
            display: 'block',
            color: '#164b32',
            fontSize: 13,
            fontWeight: 700,
            marginBottom: 9,
          }}
        >
          Type de handicap
        </label>

        <select
          value={params.get('typeHandicapId') ?? ''}
          onChange={(e) => setParam('typeHandicapId', e.target.value)}
          style={{
            width: '100%',
            height: 46,
            boxSizing: 'border-box',
            border: '1px solid #dce4de',
            borderRadius: 9,
            padding: '0 10px',
            background: '#fafcfb',
            color: '#263b30',
            fontSize: 13,
            cursor: 'pointer',
            outline: 'none',
          }}
        >
          <option value="">Tous les types</option>
          {typesHandicap.map((type) => (
            <option key={type.id} value={type.id}>
              {type.libelle}
            </option>
          ))}
        </select>
      </div>

      {/* Délégation */}
      <div style={{ minWidth: 0 }}>
        <label
          style={{
            display: 'block',
            color: '#164b32',
            fontSize: 13,
            fontWeight: 700,
            marginBottom: 9,
          }}
        >
          Délégation
        </label>

        <select
          value={params.get('delegationId') ?? ''}
          onChange={(e) => setParam('delegationId', e.target.value)}
          style={{
            width: '100%',
            height: 46,
            boxSizing: 'border-box',
            border: '1px solid #dce4de',
            borderRadius: 9,
            padding: '0 10px',
            background: '#fafcfb',
            color: '#263b30',
            fontSize: 13,
            cursor: 'pointer',
            outline: 'none',
          }}
        >
          <option value="">Toutes les délégations</option>
          {delegations.map((delegation) => (
            <option key={delegation.id} value={delegation.id}>
              {delegation.nom}
            </option>
          ))}
        </select>
      </div>

      {/* Boutons */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 9,
          paddingBottom: 0,
        }}
      >
        <button
          type="submit"
          style={{
            height: 46,
            padding: '0 19px',
            border: 'none',
            borderRadius: 9,
            background: '#087a45',
            color: '#ffffff',
            fontSize: 13,
            fontWeight: 700,
            cursor: 'pointer',
            whiteSpace: 'nowrap',
            boxShadow: '0 3px 8px rgba(8, 122, 69, 0.16)',
          }}
        >
          Rechercher
        </button>

        {hasFilter && (
          <button
            type="button"
             onClick={reset}
            style={{
              height: 46,
              padding: '0 15px',
              border: '1px solid #dce4de',
              borderRadius: 9,
              background: '#ffffff',
              color: '#53635a',
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            Effacer
          </button>
        )}
      </div>
    </form>

    {/* Résultats */}
    <div
      aria-live="polite"
      style={{
        marginTop: 23,
        color: '#414943',
        fontSize: 14,
      }}
    >
      {list.isLoading && <Spinner />}

      {list.isError && (
        <Alert kind="error" title="Chargement impossible">
          {list.error.message}
        </Alert>
      )}

      {list.data && (
        <p style={{ margin: 0 }}>
          <strong style={{ color: '#075637', fontSize: 16 }}>
            {total}
          </strong>{' '}
          {total > 1 ? 'organisations trouvées' : 'organisation trouvée'}
          {' · '}Annuaire des OPH
        </p>
      )}
    </div>
  </div>
</section>


      {/* Liste des organisations */}
      <section
        className="container"
        style={{
          maxWidth: 1400,
          margin: '0 auto',
          padding: '45px 20px',
        }}
      >
        {list.data && total === 0 && (
          <div
            style={{
              padding: 40,
              textAlign: 'center',
              background: '#f7f9f8',
              borderRadius: 14,
              color: '#68756d',
            }}
          >
            {hasFilter
              ? 'Aucune organisation ne correspond à votre recherche.'
              : 'Aucune organisation n’est encore publiée dans l’annuaire.'}
          </div>
        )}

        {list.data && total > 0 && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))',
              gap: 22,
            }}
          >
            {list.data.items.map((o) => (
              <Link
                key={o.id}
            to={pagePath('oph-detail', String(o.id))}
                style={{
                  color: 'inherit',
                  textDecoration: 'none',
                  minWidth: 0,
                }}
              >
                <article
                  style={cardStyle}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.boxShadow =
                      '0 8px 25px rgba(0, 60, 35, 0.09)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                >
                  {/* Logo et identité */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 18,
                      minWidth: 0,
                    }}
                  >
                    <div
                      style={{
                        width: 78,
                        height: 78,
                        flexShrink: 0,
                        borderRadius: 13,
                        background: '#fff5e9',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        overflow: 'hidden',
                      }}
                    >
                      {o.logoUrl ? (
                        <img
                          src={o.logoUrl}
                          alt={`Logo de ${o.denomination ?? 'l’organisation'}`}
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'contain',
                            padding: 6,
                          }}
                        />
                      ) : (
                        <span
                          style={{
                            color: '#9b4309',
                            fontSize: 17,
                            fontWeight: 800,
                          }}
                        >
                          {(o.sigle || o.denomination || 'OPH')
                            .slice(0, 4)
                            .toUpperCase()}
                        </span>
                      )}
                    </div>

                    <div style={{ minWidth: 0 }}>
                      <h2
                        style={{
                          color: '#075637',
                          fontSize: 18,
                          lineHeight: 1.3,
                          fontWeight: 750,
                          margin: '0 0 5px',
                        }}
                      >
                        {o.denomination ?? 'Organisation sans nom'}
                      </h2>

                      {o.sigle && (
                        <p
                          style={{
                            margin: 0,
                            color: '#414943',
                            fontWeight: 700,
                            fontSize: 14,
                          }}
                        >
                          {o.sigle}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Localisation */}
                  <p
                    style={{
                      margin: 0,
                      color: '#414943',
                      fontSize: 14,
                    }}
                  >
                    {[o.ville, o.region?.libelle]
                      .filter(Boolean)
                      .join(' · ') || 'Lieu non précisé'}
                  </p>

                  {/* Types de handicap */}
                  <div style={{ minHeight: 27 }}>
                    {o.typesHandicap.length > 0 && (
                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          gap: 7,
                        }}
                      >
                        {o.typesHandicap.map((type) => (
                          <span
                            key={type.id}
                            style={{
                              background: '#eaf6ef',
                              color: '#075637',
                              padding: '6px 12px',
                              borderRadius: 20,
                              fontSize: 12,
                              fontWeight: 700,
                            }}
                          >
                            {type.libelle}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Domaine d'intervention */}
                  <p
                    style={{
                      color: '#414943',
                      fontSize: 14,
                      lineHeight: 1.6,
                      margin: 0,
                      flex: 1,
                    }}
                  >
                    {o.domaineZoneIntervention || 'Domaine non précisé'}
                  </p>

                  {/* Lien vers le profil */}
                  <span
                    style={{
                      color: '#9b4309',
                      fontWeight: 750,
                      fontSize: 14,
                      marginTop: 2,
                    }}
                  >
                    Voir le profil →
                  </span>
                </article>
              </Link>
            ))}
          </div>
        )}

        {/* Pagination */}
        {pages > 1 && (
          <nav
            aria-label="Pagination"
            style={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 16,
              marginTop: 35,
            }}
          >
            <Button
              variant="secondary"
              disabled={page <= 1}
              onClick={() => setParam('page', String(page - 1))}
            >
              Page précédente
            </Button>

            <span style={{ fontSize: 14, color: '#414943' }}>
              Page {page} sur {pages}
            </span>

            <Button
              variant="secondary"
              disabled={page >= pages}
              onClick={() => setParam('page', String(page + 1))}
            >
              Page suivante
            </Button>
          </nav>
        )}

      </section>
    </div>
  );
}


export function DirectoryDetailPage() {
  const { organizationId } = useParams();

  const q = useQuery({
    queryKey: ['directory', organizationId],
    queryFn: () => api.directoryOrganization(organizationId!),
    enabled: !!organizationId,
    retry: false,
  });

  usePageTitle(q.data?.denomination ?? 'Organisation');

  if (q.isLoading) {
    return (
      <div className="container" style={{ padding: '40px 20px' }}>
        <Spinner />
      </div>
    );
  }

  if (q.isError || !q.data) {
    return (
      <div className="container container--narrow" style={{ paddingTop: 40 }}>
        <PageHero
          title="Organisation introuvable"
          subtitle="Cette organisation n’existe pas ou n’apparaît pas dans l’annuaire."
          breadcrumbs={[
            { label: 'Adhérer', page: 'adhesion' },
            { label: 'Annuaire', page: 'annuaire' },
          ]}
        />
        <LinkButton to={pagePath('oph')} variant="secondary">
          Retour à l’annuaire
        </LinkButton>
      </div>
    );
  }

  const o = q.data;
  const hasContact = o.email || o.telephone || o.adresse;

  const sectionTitle: React.CSSProperties = {
    fontSize: 21,
    fontWeight: 750,
    color: '#202522',
    margin: '0 0 16px',
  };

  const labelStyle: React.CSSProperties = {
    display: 'block',
    fontSize: 14,
    color: '#555e58',
    marginBottom: 7,
  };

  const infoCard: React.CSSProperties = {
    background: '#f3f5f4',
    border: '1px solid #e6eae7',
    borderRadius: 14,
    padding: 20,
    minWidth: 0,
  };

  const greenValue: React.CSSProperties = {
    color: '#075637',
    fontSize: 16,
    fontWeight: 750,
    margin: 0,
    overflowWrap: 'anywhere',
  };

  return (
    <div style={{ background: '#fff', }}>
      <PageHero
        title={o.denomination ?? 'Organisation'}
        subtitle={[
          o.sigle,
          o.ville,
        ].filter(Boolean).join(' · ')}
        breadcrumbs={[
          { label: 'Adhérer', page: 'adhesion' },
       { label: 'Annuaire des OPH', page: 'oph' },
          { label: o.denomination ?? 'Organisation' },
        ]}
      />

      <main
        className="container"
        style={{
          maxWidth: 1450,
          margin: '0 auto',
          padding: '52px 20px 55px',
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 550px), 1fr))',
            gap: 45,
            alignItems: 'start',
          }}
        >
          {/* COLONNE GAUCHE : PROFIL */}
          <div style={{ minWidth: 0 }}>
            {/* Identité de l'organisation */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 22,
                marginBottom: 35,
                flexWrap: 'wrap',
              }}
            >
              <div
                style={{
                  width: 80,
                  height: 80,
                  flexShrink: 0,
                  borderRadius: 15,
                  background: '#fff4e8',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                }}
              >
                {o.logoUrl ? (
                  <img
                    src={o.logoUrl}
                    alt={`Logo de ${o.denomination ?? 'l’organisation'}`}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'contain',
                      padding: 6,
                    }}
                  />
                ) : (
                  <span
                    style={{
                      color: '#98430b',
                      fontWeight: 800,
                      fontSize: 19,
                    }}
                  >
                    {(o.sigle || o.denomination || 'OPH')
                      .slice(0, 4)
                      .toUpperCase()}
                  </span>
                )}
              </div>

              <div style={{ minWidth: 0 }}>
                <h2
                  style={{
                    fontSize: 23,
                    fontWeight: 750,
                    color: '#075637',
                    margin: '0 0 10px',
                  }}
                >
                  Profil de l’organisation
                </h2>

                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: 9,
                  }}
                >
                  {o.typesHandicap.map((type) => (
                    <span
                      key={type.id}
                      style={{
                        background: '#e9f6ee',
                        color: '#075637',
                        borderRadius: 20,
                        padding: '6px 13px',
                        fontSize: 12,
                        fontWeight: 700,
                      }}
                    >
                      {type.libelle}
                    </span>
                  ))}

                  {o.membreHonoraire && (
                    <span
                      style={{
                        background: '#edf0ee',
                        color: '#3d4942',
                        borderRadius: 20,
                        padding: '6px 13px',
                        fontSize: 12,
                        fontWeight: 700,
                      }}
                    >
                      Membre honoraire
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* À propos */}
            <section style={{ marginBottom: 35 }}>
              <h2 style={sectionTitle}>À propos</h2>

              <p
                style={{
                  fontSize: 16,
                  lineHeight: 1.8,
                  color: '#414943',
                  margin: 0,
                  whiteSpace: 'pre-line',
                }}
              >
                {o.description || 'Aucune présentation disponible pour cette organisation.'}
              </p>
            </section>

            {/* Domaine d'intervention */}
            <section style={{ marginBottom: 35 }}>
              <h2 style={sectionTitle}>
                Domaine et zone d’intervention
              </h2>

              <p
                style={{
                  fontSize: 16,
                  lineHeight: 1.8,
                  color: '#414943',
                  margin: 0,
                }}
              >
                {o.domaineZoneIntervention || 'Non précisé.'}
              </p>
            </section>

            {/* Informations générales */}
            <section
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                gap: 16,
                marginBottom: 35,
              }}
            >
              <div style={infoCard}>
                <span style={labelStyle}>Ville</span>
                <p style={greenValue}>{o.ville || 'Non précisée'}</p>
              </div>

              <div style={infoCard}>
                <span style={labelStyle}>Région</span>
                <p style={greenValue}>
                  {o.region?.libelle || 'Non précisée'}
                </p>
              </div>

              <div style={infoCard}>
                <span style={labelStyle}>Date d’adhésion</span>
                <p style={greenValue}>
                  {o.dateAdhesion
                    ? new Date(o.dateAdhesion).toLocaleDateString('fr-FR', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })
                    : 'Non précisée'}
                </p>
              </div>
            </section>

            {/* Délégations */}
            <section style={{ marginBottom: 30 }}>
              <h2 style={sectionTitle}>Délégations associées</h2>

              {o.delegationsOph.length > 0 ? (
                <ul
                  style={{
                    paddingLeft: 22,
                    margin: 0,
                    color: '#414943',
                    lineHeight: 2,
                    fontSize: 16,
                  }}
                >
                  {o.delegationsOph.map((delegation) => (
                    <li key={delegation.id}>{delegation.nom}</li>
                  ))}
                </ul>
              ) : (
                <p style={{ color: '#68756d', fontSize: 14 }}>
                  Aucune délégation associée.
                </p>
              )}
            </section>
          </div>

          {/* COLONNE DROITE : CONTACT */}
          <aside style={{ minWidth: 0 }}>
            <section
              style={{
                background: '#f3f5f4',
                border: '1px solid #e6eae7',
                borderRadius: 16,
                padding: 26,
              }}
            >
              <h2
                style={{
                  fontSize: 21,
                  fontWeight: 750,
                  color: '#202522',
                  margin: '0 0 15px',
                }}
              >
                Coordonnées
              </h2>

              {hasContact ? (
                <div>
                  {o.telephone && (
                    <div style={{ marginBottom: 18 }}>
                      <strong
                        style={{
                          display: 'block',
                          fontSize: 14,
                          color: '#202522',
                          marginBottom: 5,
                        }}
                      >
                        Téléphone
                      </strong>

                      <a
                        href={`tel:${o.telephone.replace(/[^+\d]/g, '')}`}
                        style={{
                          color: '#414943',
                          fontSize: 15,
                          textDecoration: 'none',
                        }}
                      >
                        {o.telephone}
                      </a>
                    </div>
                  )}

                  {o.email && (
                    <div style={{ marginBottom: 18 }}>
                      <strong
                        style={{
                          display: 'block',
                          fontSize: 14,
                          color: '#202522',
                          marginBottom: 5,
                        }}
                      >
                        E-mail
                      </strong>

                      <a
                        href={`mailto:${o.email}`}
                        style={{
                          color: '#414943',
                          fontSize: 15,
                          textDecoration: 'none',
                          overflowWrap: 'anywhere',
                        }}
                      >
                        {o.email}
                      </a>
                    </div>
                  )}

                  {o.adresse && (
                    <div>
                      <strong
                        style={{
                          display: 'block',
                          fontSize: 14,
                          color: '#202522',
                          marginBottom: 5,
                        }}
                      >
                        Adresse
                      </strong>

                      <p
                        style={{
                          color: '#414943',
                          fontSize: 15,
                          lineHeight: 1.6,
                          margin: 0,
                        }}
                      >
                        {o.adresse}
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <p style={{ color: '#68756d', fontSize: 14 }}>
                  Cette organisation n’a pas publié de coordonnées.
                </p>
              )}
            </section>

            <div style={{ marginTop: 25 }}>
              <Link
                to="/annuaire"
                style={{
                  color: '#087a45',
                  fontWeight: 750,
                  fontSize: 14,
                  textDecoration: 'none',
                }}
              >
                ← Retour à l’annuaire
              </Link>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}



