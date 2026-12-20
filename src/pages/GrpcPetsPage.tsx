import { useEffect, useState } from 'react';
import { Network, Search } from 'lucide-react';
import { getClients } from '../services/clientService';
import {
  getPetsByOwnerGrpc,
  type GrpcPetsResponse,
} from '../services/grpcPetService';
import type { Client } from '../types';

export function GrpcPetsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [ownerId, setOwnerId] = useState('');
  const [result, setResult] = useState<GrpcPetsResponse | null>(null);
  const [loadingClients, setLoadingClients] = useState(true);
  const [querying, setQuerying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getClients()
      .then(setClients)
      .catch((loadError: unknown) => {
        setError(
          loadError instanceof Error
            ? loadError.message
            : 'No se pudieron cargar los tutores.'
        );
      })
      .finally(() => setLoadingClients(false));
  }, []);

  async function handleQuery() {
    if (!ownerId) {
      setError('Selecciona un tutor para realizar la consulta gRPC.');
      return;
    }

    setQuerying(true);
    setError(null);
    setResult(null);
    try {
      setResult(await getPetsByOwnerGrpc(ownerId));
    } catch (queryError) {
      setError(
        queryError instanceof Error
          ? queryError.message
          : 'No se pudo completar la consulta gRPC.'
      );
    } finally {
      setQuerying(false);
    }
  }

  return (
    <div className="module-page">
      {error && (
        <div className="alert alert--error" role="alert">
          {error}
        </div>
      )}

      <section className="panel">
        <div className="panel__header">
          <div>
            <h2 className="panel__title">
              <Network
                size={18}
                style={{ marginRight: '8px', verticalAlign: 'text-bottom' }}
                aria-hidden="true"
              />
              Consulta de mascotas mediante gRPC
            </h2>
            <p className="panel__subtitle">
              Recupera las mascotas de un tutor usando Protocol Buffers y un
              servicio gRPC protegido por la sesión actual.
            </p>
          </div>
        </div>

        <div className="form">
          <div className="form__field">
            <label className="form__label" htmlFor="grpc-owner">
              Tutor
            </label>
            <select
              id="grpc-owner"
              className="form__select"
              value={ownerId}
              onChange={(event) => {
                setOwnerId(event.target.value);
                setResult(null);
              }}
              disabled={loadingClients || querying}
            >
              <option value="">
                {loadingClients
                  ? 'Cargando tutores...'
                  : 'Selecciona un tutor...'}
              </option>
              {clients.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.full_name} ({client.document_number})
                </option>
              ))}
            </select>
          </div>

          <div className="form__actions">
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => void handleQuery()}
              disabled={!ownerId || querying}
            >
              <Search size={16} aria-hidden="true" />
              {querying ? 'Consultando gRPC...' : 'Consultar mascotas'}
            </button>
          </div>
        </div>
      </section>

      {result && (
        <section className="panel" aria-live="polite">
          <div className="panel__header">
            <div>
              <h2 className="panel__title">
                Mascotas de {result.owner.fullName}
              </h2>
              <p className="panel__subtitle">
                Respuesta recuperada del método gRPC ListPetsByOwner.
              </p>
            </div>
          </div>

          {result.pets.length === 0 ? (
            <div className="state-box">
              El tutor seleccionado no tiene mascotas registradas.
            </div>
          ) : (
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th>Nombre</th>
                    <th>Especie</th>
                    <th>Raza</th>
                    <th>Edad</th>
                    <th>Sexo</th>
                  </tr>
                </thead>
                <tbody>
                  {result.pets.map((pet) => (
                    <tr key={pet.id}>
                      <td className="table__primary">{pet.name}</td>
                      <td>{pet.species}</td>
                      <td>{pet.breed || '—'}</td>
                      <td>
                        {pet.ageYears === undefined
                          ? '—'
                          : `${pet.ageYears} año(s)`}
                      </td>
                      <td>{pet.sex || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
