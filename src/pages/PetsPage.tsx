import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  PawPrint,
  Pencil,
  Search,
  X,
} from 'lucide-react';
import {
  OTHER_SPECIES_OPTION,
  SPECIES_OPTIONS,
  getBreedsForSpecies,
  isBreedValidForSpecies,
  isPredefinedSpecies,
} from '../constants/catalogs';
import { createPet, getClients, getPets, updatePet } from '../services';
import type { Client, PetWithOwner } from '../types';

interface PetFormState {
  owner_id: string;
  name: string;
  species: string;
  custom_species: string;
  breed: string;
  age_years: string;
  sex: string;
}

const EMPTY_FORM: PetFormState = {
  owner_id: '',
  name: '',
  species: '',
  custom_species: '',
  breed: '',
  age_years: '',
  sex: '',
};

export function PetsPage() {
  const [pets, setPets] = useState<PetWithOwner[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const [form, setForm] = useState<PetFormState>(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<Partial<PetFormState>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [selectedPet, setSelectedPet] = useState<PetWithOwner | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([getPets(), getClients()])
      .then(([petsData, clientsData]) => {
        if (active) {
          setPets(petsData);
          setClients(clientsData);
        }
      })
      .catch((err) => {
        if (active) {
          setFeedback({
            type: 'error',
            message:
              err instanceof Error
                ? err.message
                : 'Error al cargar los datos de mascotas.',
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

  const availableBreeds = getBreedsForSpecies(form.species);
  const isOtherSpecies = form.species === OTHER_SPECIES_OPTION;

  function handleSpeciesChange(nextSpecies: string) {
    setForm((prev) => ({
      ...prev,
      species: nextSpecies,
      custom_species:
        nextSpecies === OTHER_SPECIES_OPTION ? prev.custom_species : '',
      breed: '',
    }));
    setFieldErrors((prev) => ({
      ...prev,
      species: undefined,
      custom_species: undefined,
      breed: undefined,
    }));
  }

  function validateForm(): boolean {
    const errors: Partial<PetFormState> = {};

    const validOwner = clients.some((c) => c.id === form.owner_id);
    if (!form.owner_id || !validOwner) {
      errors.owner_id = 'Debes seleccionar un propietario válido.';
    }
    if (!form.name.trim()) {
      errors.name = 'El nombre de la mascota es obligatorio.';
    }
    if (!form.species) {
      errors.species = 'La especie es obligatoria.';
    } else if (isOtherSpecies && !form.custom_species.trim()) {
      errors.custom_species = 'Debes especificar el nombre de la especie.';
    }
    if (form.breed.trim() && !isBreedValidForSpecies(form.species, form.breed)) {
      errors.breed = 'La raza seleccionada no corresponde a la especie.';
    }
    if (form.age_years.trim() !== '') {
      const parsedAge = Number(form.age_years);
      if (!Number.isInteger(parsedAge) || parsedAge < 0) {
        errors.age_years = 'La edad debe ser un número entero mayor o igual a 0.';
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);

    if (!validateForm()) return;

    const resolvedSpecies = isOtherSpecies
      ? form.custom_species.trim()
      : form.species;
    const ageValue =
      form.age_years.trim() === '' ? null : Number(form.age_years.trim());

    setSubmitting(true);
    try {
      const payload = {
        owner_id: form.owner_id,
        name: form.name,
        species: resolvedSpecies,
        breed: form.breed.trim() || null,
        age_years: ageValue,
        sex: form.sex || null,
      };

      if (editingId) {
        const updated = await updatePet(editingId, payload);
        setPets((prev) =>
          prev.map((item) => (item.id === editingId ? updated : item))
        );
        if (selectedPet?.id === editingId) {
          setSelectedPet(updated);
        }
        setFeedback({
          type: 'success',
          message: 'Mascota actualizada correctamente.',
        });
      } else {
        const created = await createPet(payload);
        setPets((prev) => [created, ...prev]);
        setFeedback({
          type: 'success',
          message: 'Mascota registrada y vinculada al propietario correctamente.',
        });
      }
      resetForm();
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'No se pudo guardar la información de la mascota.',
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

  function handleEdit(pet: PetWithOwner) {
    const predefined = isPredefinedSpecies(pet.species);
    setEditingId(pet.id);
    setForm({
      owner_id: pet.owner_id,
      name: pet.name,
      species: predefined ? pet.species : OTHER_SPECIES_OPTION,
      custom_species: predefined ? '' : pet.species,
      breed: pet.breed ?? '',
      age_years: pet.age_years !== null ? String(pet.age_years) : '',
      sex: pet.sex ?? '',
    });
    setFieldErrors({});
    setFeedback(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const filteredPets = pets.filter((pet) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      pet.name.toLowerCase().includes(q) ||
      pet.species.toLowerCase().includes(q) ||
      (pet.breed?.toLowerCase().includes(q) ?? false) ||
      (pet.owner?.full_name.toLowerCase().includes(q) ?? false) ||
      (pet.owner?.document_number.toLowerCase().includes(q) ?? false)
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
              {editingId ? 'Editar mascota' : 'Registrar nueva mascota'}
            </h2>
            <p className="panel__subtitle">
              Registro de paciente vinculado a un cliente existente.
            </p>
          </div>
        </div>

        {!loading && clients.length === 0 ? (
          <div className="state-box">
            No hay clientes registrados.{' '}
            <Link
              to="/tutores"
              style={{ color: 'var(--color-accent)', fontWeight: 600 }}
            >
              Registra primero un cliente
            </Link>{' '}
            para poder vincular una mascota.
          </div>
        ) : (
          <form className="form" onSubmit={handleSubmit} noValidate>
            <div className="form__grid">
              <div className="form__field">
                <label htmlFor="pet-owner" className="form__label">
                  Propietario (Cliente)<span className="form__required">*</span>
                </label>
                <select
                  id="pet-owner"
                  className={`form__select ${
                    fieldErrors.owner_id ? 'form__select--error' : ''
                  }`}
                  value={form.owner_id}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, owner_id: e.target.value }))
                  }
                  disabled={submitting || loading}
                >
                  <option value="">Selecciona un propietario...</option>
                  {clients.map((client) => (
                    <option key={client.id} value={client.id}>
                      {client.full_name} ({client.document_number})
                    </option>
                  ))}
                </select>
                {fieldErrors.owner_id && (
                  <span className="form__error">{fieldErrors.owner_id}</span>
                )}
              </div>

              <div className="form__field">
                <label htmlFor="pet-name" className="form__label">
                  Nombre de la mascota<span className="form__required">*</span>
                </label>
                <input
                  id="pet-name"
                  type="text"
                  className={`form__input ${
                    fieldErrors.name ? 'form__input--error' : ''
                  }`}
                  placeholder="Ej. Luna"
                  value={form.name}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, name: e.target.value }))
                  }
                  disabled={submitting}
                />
                {fieldErrors.name && (
                  <span className="form__error">{fieldErrors.name}</span>
                )}
              </div>

              <div className="form__field">
                <label htmlFor="pet-species" className="form__label">
                  Especie<span className="form__required">*</span>
                </label>
                <select
                  id="pet-species"
                  className={`form__select ${
                    fieldErrors.species ? 'form__select--error' : ''
                  }`}
                  value={form.species}
                  onChange={(e) => handleSpeciesChange(e.target.value)}
                  disabled={submitting}
                >
                  <option value="">Selecciona una especie...</option>
                  {SPECIES_OPTIONS.map((speciesOption) => (
                    <option key={speciesOption} value={speciesOption}>
                      {speciesOption}
                    </option>
                  ))}
                </select>
                {fieldErrors.species && (
                  <span className="form__error">{fieldErrors.species}</span>
                )}
              </div>

              {isOtherSpecies && (
                <div className="form__field">
                  <label htmlFor="pet-custom-species" className="form__label">
                    Especificar especie<span className="form__required">*</span>
                  </label>
                  <input
                    id="pet-custom-species"
                    type="text"
                    className={`form__input ${
                      fieldErrors.custom_species ? 'form__input--error' : ''
                    }`}
                    placeholder="Ej. Ave, Hámster"
                    value={form.custom_species}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        custom_species: e.target.value,
                      }))
                    }
                    disabled={submitting}
                  />
                  {fieldErrors.custom_species && (
                    <span className="form__error">
                      {fieldErrors.custom_species}
                    </span>
                  )}
                </div>
              )}

              <div className="form__field">
                <label htmlFor="pet-breed" className="form__label">
                  Raza
                </label>
                {isOtherSpecies ? (
                  <input
                    id="pet-breed"
                    type="text"
                    className={`form__input ${
                      fieldErrors.breed ? 'form__input--error' : ''
                    }`}
                    placeholder="Opcional: Ej. Mestizo"
                    value={form.breed}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, breed: e.target.value }))
                    }
                    disabled={submitting}
                  />
                ) : (
                  <select
                    id="pet-breed"
                    className={`form__select ${
                      fieldErrors.breed ? 'form__select--error' : ''
                    }`}
                    value={form.breed}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, breed: e.target.value }))
                    }
                    disabled={submitting || !form.species}
                  >
                    <option value="">
                      {!form.species
                        ? 'Primero selecciona una especie...'
                        : 'Seleccionar (opcional)'}
                    </option>
                    {availableBreeds.map((breedOption) => (
                      <option key={breedOption} value={breedOption}>
                        {breedOption}
                      </option>
                    ))}
                  </select>
                )}
                {fieldErrors.breed && (
                  <span className="form__error">{fieldErrors.breed}</span>
                )}
              </div>

              <div className="form__field">
                <label htmlFor="pet-age" className="form__label">
                  Edad (años)
                </label>
                <input
                  id="pet-age"
                  type="number"
                  min={0}
                  step={1}
                  className={`form__input ${
                    fieldErrors.age_years ? 'form__input--error' : ''
                  }`}
                  placeholder="Opcional: Ej. 3"
                  value={form.age_years}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, age_years: e.target.value }))
                  }
                  disabled={submitting}
                />
                {fieldErrors.age_years && (
                  <span className="form__error">{fieldErrors.age_years}</span>
                )}
              </div>

              <div className="form__field">
                <label htmlFor="pet-sex" className="form__label">
                  Sexo
                </label>
                <select
                  id="pet-sex"
                  className="form__select"
                  value={form.sex}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, sex: e.target.value }))
                  }
                  disabled={submitting}
                >
                  <option value="">Seleccionar (opcional)</option>
                  <option value="Macho">Macho</option>
                  <option value="Hembra">Hembra</option>
                </select>
              </div>
            </div>

            <div className="form__actions">
              <button
                type="submit"
                className="btn btn--primary"
                disabled={submitting}
              >
                <PawPrint size={16} aria-hidden="true" />
                <span>
                  {submitting
                    ? 'Guardando...'
                    : editingId
                      ? 'Guardar cambios'
                      : 'Registrar mascota'}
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
        )}
      </section>

      {selectedPet && (
        <section className="panel" aria-label="Detalle de mascota">
          <div className="panel__header">
            <div>
              <h2 className="panel__title">
                Detalle de mascota: {selectedPet.name}
              </h2>
              <p className="panel__subtitle">
                Información general y datos del propietario vinculado.
              </p>
            </div>
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={() => setSelectedPet(null)}
            >
              <X size={15} aria-hidden="true" />
              <span>Cerrar</span>
            </button>
          </div>

          <div className="detail-grid">
            <div className="detail-item">
              <span className="detail-item__label">Nombre</span>
              <span className="detail-item__value">{selectedPet.name}</span>
            </div>
            <div className="detail-item">
              <span className="detail-item__label">Especie</span>
              <span className="detail-item__value">{selectedPet.species}</span>
            </div>
            <div className="detail-item">
              <span className="detail-item__label">Raza</span>
              <span className="detail-item__value">
                {selectedPet.breed || 'No registrada'}
              </span>
            </div>
            <div className="detail-item">
              <span className="detail-item__label">Edad</span>
              <span className="detail-item__value">
                {selectedPet.age_years !== null
                  ? `${selectedPet.age_years} años`
                  : 'No registrada'}
              </span>
            </div>
            <div className="detail-item">
              <span className="detail-item__label">Sexo</span>
              <span className="detail-item__value">
                {selectedPet.sex || 'No registrado'}
              </span>
            </div>
            <div className="detail-item">
              <span className="detail-item__label">Propietario</span>
              <span className="detail-item__value">
                {selectedPet.owner
                  ? `${selectedPet.owner.full_name} (${selectedPet.owner.document_number})`
                  : 'No disponible'}
              </span>
            </div>
            <div className="detail-item">
              <span className="detail-item__label">Teléfono del tutor</span>
              <span className="detail-item__value">
                {selectedPet.owner?.phone || '—'}
              </span>
            </div>
          </div>
        </section>
      )}

      <section className="panel">
        <div className="panel__header">
          <div>
            <h2 className="panel__title">Listado de mascotas</h2>
            <p className="panel__subtitle">
              {pets.length} mascota(s) registrada(s).
            </p>
          </div>

          <div className="search-box">
            <Search size={16} className="search-box__icon" aria-hidden="true" />
            <input
              type="search"
              className="search-box__input"
              placeholder="Buscar por mascota, especie o propietario..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              aria-label="Buscar mascotas"
            />
          </div>
        </div>

        {loading ? (
          <div className="state-box">Cargando mascotas...</div>
        ) : filteredPets.length === 0 ? (
          <div className="state-box">
            {searchTerm.trim()
              ? 'No se encontraron mascotas que coincidan con la búsqueda.'
              : 'Aún no hay mascotas registradas.'}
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
                  <th>Propietario</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredPets.map((pet) => (
                  <tr key={pet.id}>
                    <td className="table__primary">{pet.name}</td>
                    <td>{pet.species}</td>
                    <td>{pet.breed || '—'}</td>
                    <td>
                      {pet.age_years !== null ? `${pet.age_years} años` : '—'}
                    </td>
                    <td>
                      {pet.owner
                        ? `${pet.owner.full_name} (${pet.owner.document_number})`
                        : '—'}
                    </td>
                    <td>
                      <div className="table__actions">
                        <button
                          type="button"
                          className="btn btn--secondary btn--sm"
                          onClick={() => setSelectedPet(pet)}
                        >
                          <Eye size={14} aria-hidden="true" />
                          <span>Detalle</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn--secondary btn--sm"
                          onClick={() => handleEdit(pet)}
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
