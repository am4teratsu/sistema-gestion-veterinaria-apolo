import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Pencil,
  Power,
  Search,
  Stethoscope,
} from 'lucide-react';
import {
  createVeterinarian,
  getVeterinarians,
  setVeterinarianActiveStatus,
  updateVeterinarian,
} from '../services';
import type { Veterinarian } from '../types';

interface VeterinarianFormState {
  full_name: string;
  specialty: string;
  is_active: 'true' | 'false';
}

const EMPTY_FORM: VeterinarianFormState = {
  full_name: '',
  specialty: '',
  is_active: 'true',
};

export function VeterinariansPage() {
  const [veterinarians, setVeterinarians] = useState<Veterinarian[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const [form, setForm] = useState<VeterinarianFormState>(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<keyof VeterinarianFormState, string>>
  >({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    getVeterinarians(false)
      .then((data) => {
        if (active) setVeterinarians(data);
      })
      .catch((err) => {
        if (active) {
          setFeedback({
            type: 'error',
            message:
              err instanceof Error
                ? err.message
                : 'Error al cargar la lista de veterinarios.',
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
    const errors: Partial<Record<keyof VeterinarianFormState, string>> = {};
    const trimmedName = form.full_name.trim();

    if (!trimmedName) {
      errors.full_name = 'El nombre completo del veterinario es obligatorio.';
    } else {
      const duplicate = veterinarians.find(
        (vet) =>
          vet.full_name.trim().toLowerCase() === trimmedName.toLowerCase() &&
          vet.id !== editingId
      );
      if (duplicate) {
        errors.full_name = 'Ya existe un veterinario registrado con ese nombre.';
      }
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
      const payload = {
        full_name: form.full_name,
        specialty: form.specialty || null,
        is_active: form.is_active === 'true',
      };

      if (editingId) {
        const updated = await updateVeterinarian(editingId, payload);
        setVeterinarians((prev) =>
          prev
            .map((item) => (item.id === editingId ? updated : item))
            .sort((a, b) => a.full_name.localeCompare(b.full_name))
        );
        setFeedback({
          type: 'success',
          message: 'Veterinario actualizado correctamente.',
        });
      } else {
        const created = await createVeterinarian(payload);
        setVeterinarians((prev) =>
          [...prev, created].sort((a, b) =>
            a.full_name.localeCompare(b.full_name)
          )
        );
        setFeedback({
          type: 'success',
          message: 'Veterinario registrado correctamente.',
        });
      }

      resetForm();
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'No se pudo guardar la información del veterinario.',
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

  function handleEdit(vet: Veterinarian) {
    setEditingId(vet.id);
    setForm({
      full_name: vet.full_name,
      specialty: vet.specialty ?? '',
      is_active: vet.is_active ? 'true' : 'false',
    });
    setFieldErrors({});
    setFeedback(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleToggleActive(vet: Veterinarian) {
    setFeedback(null);
    setTogglingId(vet.id);
    try {
      const updated = await setVeterinarianActiveStatus(vet.id, !vet.is_active);
      setVeterinarians((prev) =>
        prev.map((item) => (item.id === vet.id ? updated : item))
      );
      if (editingId === vet.id) {
        setForm((prev) => ({
          ...prev,
          is_active: updated.is_active ? 'true' : 'false',
        }));
      }
      setFeedback({
        type: 'success',
        message: updated.is_active
          ? `Veterinario ${updated.full_name} activado.`
          : `Veterinario ${updated.full_name} desactivado.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'No se pudo actualizar el estado del veterinario.',
      });
    } finally {
      setTogglingId(null);
    }
  }

  const filteredVeterinarians = veterinarians.filter((vet) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      vet.full_name.toLowerCase().includes(q) ||
      (vet.specialty?.toLowerCase().includes(q) ?? false)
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
              {editingId ? 'Editar veterinario' : 'Registrar nuevo veterinario'}
            </h2>
            <p className="panel__subtitle">
              Catálogo de profesionales disponibles para el agendamiento de
              citas.
            </p>
          </div>
        </div>

        <form className="form" onSubmit={handleSubmit} noValidate>
          <div className="form__grid">
            <div className="form__field">
              <label htmlFor="vet-name" className="form__label">
                Nombre completo<span className="form__required">*</span>
              </label>
              <input
                id="vet-name"
                type="text"
                className={`form__input ${
                  fieldErrors.full_name ? 'form__input--error' : ''
                }`}
                placeholder="Ej. Dra. Elena Vargas"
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
              <label htmlFor="vet-specialty" className="form__label">
                Especialidad
              </label>
              <input
                id="vet-specialty"
                type="text"
                className="form__input"
                placeholder="Opcional: Ej. Medicina general"
                value={form.specialty}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, specialty: e.target.value }))
                }
                disabled={submitting}
              />
            </div>

            <div className="form__field">
              <label htmlFor="vet-status" className="form__label">
                Estado
              </label>
              <select
                id="vet-status"
                className="form__select"
                value={form.is_active}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    is_active: e.target.value as 'true' | 'false',
                  }))
                }
                disabled={submitting}
              >
                <option value="true">Activo</option>
                <option value="false">Inactivo</option>
              </select>
            </div>
          </div>

          <div className="form__actions">
            <button
              type="submit"
              className="btn btn--primary"
              disabled={submitting}
            >
              <Stethoscope size={16} aria-hidden="true" />
              <span>
                {submitting
                  ? 'Guardando...'
                  : editingId
                    ? 'Guardar cambios'
                    : 'Registrar veterinario'}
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

      <section className="panel">
        <div className="panel__header">
          <div>
            <h2 className="panel__title">Listado de veterinarios</h2>
            <p className="panel__subtitle">
              {veterinarians.length} profesional(es) registrado(s).
            </p>
          </div>

          <div className="search-box">
            <Search size={16} className="search-box__icon" aria-hidden="true" />
            <input
              type="search"
              className="search-box__input"
              placeholder="Buscar por nombre o especialidad..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              aria-label="Buscar veterinarios"
            />
          </div>
        </div>

        {loading ? (
          <div className="state-box">Cargando veterinarios...</div>
        ) : filteredVeterinarians.length === 0 ? (
          <div className="state-box">
            {searchTerm.trim()
              ? 'No se encontraron veterinarios que coincidan con la búsqueda.'
              : 'Aún no hay veterinarios registrados.'}
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th>Especialidad</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredVeterinarians.map((vet) => (
                  <tr key={vet.id}>
                    <td className="table__primary">{vet.full_name}</td>
                    <td>{vet.specialty || '—'}</td>
                    <td>
                      <span
                        className={`badge ${
                          vet.is_active ? 'badge--green' : 'badge--gray'
                        }`}
                      >
                        {vet.is_active ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td>
                      <div className="table__actions">
                        <button
                          type="button"
                          className="btn btn--secondary btn--sm"
                          onClick={() => handleEdit(vet)}
                        >
                          <Pencil size={14} aria-hidden="true" />
                          <span>Editar</span>
                        </button>
                        <button
                          type="button"
                          className={`btn btn--sm ${
                            vet.is_active ? 'btn--danger' : 'btn--secondary'
                          }`}
                          disabled={togglingId === vet.id}
                          onClick={() => void handleToggleActive(vet)}
                        >
                          <Power size={14} aria-hidden="true" />
                          <span>
                            {vet.is_active ? 'Desactivar' : 'Activar'}
                          </span>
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
