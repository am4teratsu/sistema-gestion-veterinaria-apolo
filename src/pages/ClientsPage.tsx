import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  Pencil,
  Search,
  UserPlus,
  X,
} from 'lucide-react';
import {
  createClient,
  getClients,
  getPetsByOwner,
  updateClient,
} from '../services';
import type { Client, Pet } from '../types';
import { isValidEmail } from '../utils/validators';

interface ClientFormState {
  full_name: string;
  document_number: string;
  phone: string;
  email: string;
}

const EMPTY_FORM: ClientFormState = {
  full_name: '',
  document_number: '',
  phone: '',
  email: '',
};

export function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const [form, setForm] = useState<ClientFormState>(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<Partial<ClientFormState>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [ownerPets, setOwnerPets] = useState<Pet[]>([]);
  const [loadingOwnerPets, setLoadingOwnerPets] = useState(false);

  useEffect(() => {
    let active = true;
    getClients()
      .then((data) => {
        if (active) setClients(data);
      })
      .catch((err) => {
        if (active) {
          setFeedback({
            type: 'error',
            message:
              err instanceof Error
                ? err.message
                : 'Error al cargar la lista de clientes.',
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  function validateForm(): boolean {
    const errors: Partial<ClientFormState> = {};
    const trimmedDoc = form.document_number.trim();

    if (!form.full_name.trim()) {
      errors.full_name = 'El nombre completo es obligatorio.';
    }
    if (!trimmedDoc) {
      errors.document_number = 'El número de documento es obligatorio.';
    } else {
      const duplicate = clients.find(
        (c) =>
          c.document_number.trim().toLowerCase() === trimmedDoc.toLowerCase() &&
          c.id !== editingId
      );
      if (duplicate) {
        errors.document_number =
          'Ya existe un cliente registrado con este número de documento.';
      }
    }
    if (!form.phone.trim()) {
      errors.phone = 'El teléfono es obligatorio.';
    }
    if (form.email.trim() && !isValidEmail(form.email)) {
      errors.email = 'El formato del correo electrónico no es válido.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);

    if (!validateForm()) return;

    setSubmitting(true);
    try {
      if (editingId) {
        const updated = await updateClient(editingId, form);
        setClients((prev) =>
          prev
            .map((item) => (item.id === editingId ? updated : item))
            .sort((a, b) => a.full_name.localeCompare(b.full_name))
        );
        if (selectedClient?.id === editingId) {
          setSelectedClient(updated);
        }
        setFeedback({
          type: 'success',
          message: 'Cliente actualizado correctamente.',
        });
      } else {
        const created = await createClient(form);
        setClients((prev) =>
          [...prev, created].sort((a, b) =>
            a.full_name.localeCompare(b.full_name)
          )
        );
        setFeedback({
          type: 'success',
          message: 'Cliente registrado correctamente.',
        });
      }
      resetForm();
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'No se pudo guardar la información del cliente.',
      });
    } finally {
      setSubmitting(false);
    }
  }

  function resetForm() {
    setForm(EMPTY_FORM);
    setFieldErrors({});
    setEditingId(null);
  }

  function handleEdit(client: Client) {
    setEditingId(client.id);
    setForm({
      full_name: client.full_name,
      document_number: client.document_number,
      phone: client.phone,
      email: client.email ?? '',
    });
    setFieldErrors({});
    setFeedback(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleViewProfile(client: Client) {
    setSelectedClient(client);
    setLoadingOwnerPets(true);
    try {
      const pets = await getPetsByOwner(client.id);
      setOwnerPets(pets);
    } catch (err) {
      setOwnerPets([]);
      setFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'No se pudieron cargar las mascotas del cliente.',
      });
    } finally {
      setLoadingOwnerPets(false);
    }
  }

  const filteredClients = clients.filter((client) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      client.full_name.toLowerCase().includes(q) ||
      client.document_number.toLowerCase().includes(q) ||
      client.phone.toLowerCase().includes(q) ||
      (client.email?.toLowerCase().includes(q) ?? false)
    );
  });

  return (
    <div className="module-page">
      {feedback && (
        <div
          className={`alert ${
            feedback.type === 'success' ? 'alert--success' : 'alert--error'
          }`}
          role="alert"
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 size={18} aria-hidden="true" />
          ) : (
            <AlertCircle size={18} aria-hidden="true" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      <section className="panel">
        <div className="panel__header">
          <div>
            <h2 className="panel__title">
              {editingId ? 'Editar cliente' : 'Registrar nuevo cliente'}
            </h2>
            <p className="panel__subtitle">
              Datos personales y de contacto del tutor.
            </p>
          </div>
        </div>

        <form className="form" onSubmit={handleSubmit} noValidate>
          <div className="form__grid">
            <div className="form__field">
              <label htmlFor="client-name" className="form__label">
                Nombre completo<span className="form__required">*</span>
              </label>
              <input
                id="client-name"
                type="text"
                className={`form__input ${
                  fieldErrors.full_name ? 'form__input--error' : ''
                }`}
                placeholder="Ej. María Gómez"
                value={form.full_name}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, full_name: e.target.value }))
                }
                disabled={submitting}
              />
              {fieldErrors.full_name && (
                <span className="form__error">{fieldErrors.full_name}</span>
              )}
            </div>

            <div className="form__field">
              <label htmlFor="client-doc" className="form__label">
                Documento<span className="form__required">*</span>
              </label>
              <input
                id="client-doc"
                type="text"
                className={`form__input ${
                  fieldErrors.document_number ? 'form__input--error' : ''
                }`}
                placeholder="Ej. 10203040"
                value={form.document_number}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    document_number: e.target.value,
                  }))
                }
                disabled={submitting}
              />
              {fieldErrors.document_number && (
                <span className="form__error">
                  {fieldErrors.document_number}
                </span>
              )}
            </div>

            <div className="form__field">
              <label htmlFor="client-phone" className="form__label">
                Teléfono<span className="form__required">*</span>
              </label>
              <input
                id="client-phone"
                type="tel"
                className={`form__input ${
                  fieldErrors.phone ? 'form__input--error' : ''
                }`}
                placeholder="Ej. 3001234567"
                value={form.phone}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, phone: e.target.value }))
                }
                disabled={submitting}
              />
              {fieldErrors.phone && (
                <span className="form__error">{fieldErrors.phone}</span>
              )}
            </div>

            <div className="form__field">
              <label htmlFor="client-email" className="form__label">
                Correo electrónico
              </label>
              <input
                id="client-email"
                type="email"
                className={`form__input ${
                  fieldErrors.email ? 'form__input--error' : ''
                }`}
                placeholder="Opcional: correo@ejemplo.com"
                value={form.email}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, email: e.target.value }))
                }
                disabled={submitting}
              />
              {fieldErrors.email && (
                <span className="form__error">{fieldErrors.email}</span>
              )}
            </div>
          </div>

          <div className="form__actions">
            <button
              type="submit"
              className="btn btn--primary"
              disabled={submitting}
            >
              <UserPlus size={16} aria-hidden="true" />
              <span>
                {submitting
                  ? 'Guardando...'
                  : editingId
                    ? 'Guardar cambios'
                    : 'Registrar cliente'}
              </span>
            </button>

            {editingId && (
              <button
                type="button"
                className="btn btn--secondary"
                onClick={resetForm}
                disabled={submitting}
              >
                Cancelar edición
              </button>
            )}
          </div>
        </form>
      </section>

      {selectedClient && (
        <section className="panel" aria-label="Perfil del propietario">
          <div className="panel__header">
            <div>
              <h2 className="panel__title">
                Perfil del propietario: {selectedClient.full_name}
              </h2>
              <p className="panel__subtitle">
                Mascotas vinculadas a este cliente.
              </p>
            </div>
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={() => setSelectedClient(null)}
            >
              <X size={15} aria-hidden="true" />
              <span>Cerrar</span>
            </button>
          </div>

          <div className="detail-grid">
            <div className="detail-item">
              <span className="detail-item__label">Documento</span>
              <span className="detail-item__value">
                {selectedClient.document_number}
              </span>
            </div>
            <div className="detail-item">
              <span className="detail-item__label">Teléfono</span>
              <span className="detail-item__value">{selectedClient.phone}</span>
            </div>
            <div className="detail-item">
              <span className="detail-item__label">Correo</span>
              <span className="detail-item__value">
                {selectedClient.email || 'No registrado'}
              </span>
            </div>
          </div>

          {loadingOwnerPets ? (
            <div className="state-box">Cargando mascotas del propietario...</div>
          ) : ownerPets.length === 0 ? (
            <div className="state-box">
              Este cliente aún no tiene mascotas registradas.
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
                  {ownerPets.map((pet) => (
                    <tr key={pet.id}>
                      <td className="table__primary">{pet.name}</td>
                      <td>{pet.species}</td>
                      <td>{pet.breed || '—'}</td>
                      <td>
                        {pet.age_years !== null ? `${pet.age_years} años` : '—'}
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

      <section className="panel">
        <div className="panel__header">
          <div>
            <h2 className="panel__title">Listado de clientes</h2>
            <p className="panel__subtitle">
              {clients.length} cliente(s) registrado(s).
            </p>
          </div>

          <div className="search-box">
            <Search size={16} className="search-box__icon" aria-hidden="true" />
            <input
              type="search"
              className="search-box__input"
              placeholder="Buscar por nombre, documento o teléfono..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              aria-label="Buscar clientes"
            />
          </div>
        </div>

        {loading ? (
          <div className="state-box">Cargando clientes...</div>
        ) : filteredClients.length === 0 ? (
          <div className="state-box">
            {searchTerm.trim()
              ? 'No se encontraron clientes que coincidan con la búsqueda.'
              : 'Aún no hay clientes registrados.'}
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Nombre completo</th>
                  <th>Documento</th>
                  <th>Teléfono</th>
                  <th>Correo</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredClients.map((client) => (
                  <tr key={client.id}>
                    <td className="table__primary">{client.full_name}</td>
                    <td>{client.document_number}</td>
                    <td>{client.phone}</td>
                    <td>{client.email || '—'}</td>
                    <td>
                      <div className="table__actions">
                        <button
                          type="button"
                          className="btn btn--secondary btn--sm"
                          onClick={() => void handleViewProfile(client)}
                        >
                          <Eye size={14} aria-hidden="true" />
                          <span>Perfil</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn--secondary btn--sm"
                          onClick={() => handleEdit(client)}
                        >
                          <Pencil size={14} aria-hidden="true" />
                          <span>Editar</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
