import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CalendarPlus,
  Check,
  CheckCircle2,
  Search,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  createAppointment,
  getAppointments,
  getClients,
  getPets,
  getVeterinarians,
  updateAppointmentStatus,
} from '../services';
import type {
  AppointmentStatus,
  AppointmentWithDetails,
  Client,
  PetWithOwner,
  Veterinarian,
} from '../types';
import {
  formatTimeShort,
  getTodayLocalISO,
  isPastDate,
} from '../utils/validators';

const GROOMING_PREFIX = '[Grooming]';

const GROOMING_SERVICES = [
  'Baño sanitario',
  'Baño y corte',
  'Corte de raza / estilismo',
  'Baño medicado',
  'Higiene (uñas, oídos y glándulas)',
] as const;

interface GroomingFormState {
  client_id: string;
  pet_id: string;
  veterinarian_id: string;
  appointment_date: string;
  appointment_time: string;
  service_type: string;
  notes: string;
}

const EMPTY_FORM: GroomingFormState = {
  client_id: '',
  pet_id: '',
  veterinarian_id: '',
  appointment_date: '',
  appointment_time: '',
  service_type: GROOMING_SERVICES[0],
  notes: '',
};

const STATUS_BADGE_CLASS: Record<AppointmentStatus, string> = {
  Programada: 'badge--blue',
  Atendida: 'badge--green',
  Cancelada: 'badge--red',
};

function isGroomingAppointment(reason: string): boolean {
  return reason.trim().toLowerCase().startsWith(GROOMING_PREFIX.toLowerCase());
}

function buildGroomingReason(serviceType: string, notes: string): string {
  const cleanService = serviceType.trim();
  const cleanNotes = notes.trim();
  const summary = cleanNotes ? `${cleanService} — ${cleanNotes}` : cleanService;
  return `${GROOMING_PREFIX} ${summary}`;
}

function formatGroomingReasonDisplay(reason: string): string {
  return reason.replace(/^\[grooming\]\s*/i, '').trim() || reason;
}

export function GroomingPage() {
  const { role } = useAuth();
  const [appointments, setAppointments] = useState<AppointmentWithDetails[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [pets, setPets] = useState<PetWithOwner[]>([]);
  const [activeVeterinarians, setActiveVeterinarians] = useState<Veterinarian[]>(
    []
  );
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const [form, setForm] = useState<GroomingFormState>(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<Partial<GroomingFormState>>(
    {}
  );
  const [submitting, setSubmitting] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      getAppointments(),
      getClients(),
      getPets(),
      getVeterinarians(true),
    ])
      .then(([appointmentsData, clientsData, petsData, vetsData]) => {
        if (active) {
          setAppointments(appointmentsData);
          setClients(clientsData);
          setPets(petsData);
          setActiveVeterinarians(vetsData);
        }
      })
      .catch((err) => {
        if (active) {
          setFeedback({
            type: 'error',
            message:
              err instanceof Error
                ? err.message
                : 'Error al cargar los datos de grooming.',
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

  const groomingAppointments = appointments.filter((appt) =>
    isGroomingAppointment(appt.reason)
  );

  const clientPets = form.client_id
    ? pets.filter((pet) => pet.owner_id === form.client_id)
    : [];

  function handleClientChange(clientId: string) {
    setForm((prev) => ({
      ...prev,
      client_id: clientId,
      pet_id: '',
    }));
    setFieldErrors((prev) => ({
      ...prev,
      client_id: undefined,
      pet_id: undefined,
    }));
  }

  function validateForm(): boolean {
    const errors: Partial<GroomingFormState> = {};

    if (!form.client_id) {
      errors.client_id = 'Selecciona un cliente.';
    }
    if (!form.pet_id || !clientPets.some((p) => p.id === form.pet_id)) {
      errors.pet_id = 'Selecciona una mascota perteneciente al cliente.';
    }

    const selectedVet = activeVeterinarians.find(
      (vet) => vet.id === form.veterinarian_id
    );
    if (!form.veterinarian_id || !selectedVet) {
      errors.veterinarian_id = 'Selecciona un responsable o veterinario activo.';
    }

    if (!form.appointment_date) {
      errors.appointment_date = 'La fecha de la cita es obligatoria.';
    } else if (isPastDate(form.appointment_date)) {
      errors.appointment_date = 'No se permiten citas en fechas pasadas.';
    }

    if (!form.appointment_time) {
      errors.appointment_time = 'La hora de la cita es obligatoria.';
    }

    if (!form.service_type.trim()) {
      errors.service_type = 'Selecciona o indica el servicio de grooming.';
    }

    if (selectedVet && form.appointment_date && form.appointment_time) {
      const timeNormalized = formatTimeShort(form.appointment_time);

      const conflict = appointments.find(
        (appt) =>
          appt.status !== 'Cancelada' &&
          appt.veterinarian_id === selectedVet.id &&
          appt.appointment_date === form.appointment_date &&
          formatTimeShort(appt.appointment_time) === timeNormalized
      );

      if (conflict) {
        errors.appointment_time =
          'El responsable ya tiene una cita activa en esa fecha y hora.';
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);

    if (!validateForm()) return;

    const selectedVet = activeVeterinarians.find(
      (vet) => vet.id === form.veterinarian_id
    );
    if (!selectedVet) return;

    setSubmitting(true);
    try {
      const created = await createAppointment({
        pet_id: form.pet_id,
        veterinarian_id: selectedVet.id,
        veterinarian_name: selectedVet.full_name,
        appointment_date: form.appointment_date,
        appointment_time: form.appointment_time,
        reason: buildGroomingReason(form.service_type, form.notes),
      });

      setAppointments((prev) =>
        [...prev, created].sort((a, b) => {
          const dateCmp = a.appointment_date.localeCompare(b.appointment_date);
          if (dateCmp !== 0) return dateCmp;
          return a.appointment_time.localeCompare(b.appointment_time);
        })
      );
      setForm(EMPTY_FORM);
      setFieldErrors({});
      setFeedback({
        type: 'success',
        message: 'Cita de grooming agendada correctamente con estado Programada.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'No se pudo agendar la cita de grooming.',
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStatusChange(id: string, nextStatus: AppointmentStatus) {
    setFeedback(null);
    setUpdatingId(id);
    try {
      const updated = await updateAppointmentStatus(id, nextStatus);
      setAppointments((prev) =>
        prev.map((item) => (item.id === id ? updated : item))
      );
      setFeedback({
        type: 'success',
        message: `Cita de grooming actualizada a estado ${nextStatus}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'No se pudo actualizar el estado de la cita.',
      });
    } finally {
      setUpdatingId(null);
    }
  }

  function getAppointmentVetLabel(appt: AppointmentWithDetails): string {
    return appt.veterinarian?.full_name || appt.veterinarian_name;
  }

  const filteredGrooming = groomingAppointments.filter((appt) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    const vetLabel = getAppointmentVetLabel(appt).toLowerCase();
    const serviceDisplay = formatGroomingReasonDisplay(appt.reason).toLowerCase();
    return (
      vetLabel.includes(q) ||
      serviceDisplay.includes(q) ||
      appt.status.toLowerCase().includes(q) ||
      appt.appointment_date.includes(q) ||
      (appt.pet?.name.toLowerCase().includes(q) ?? false) ||
      (appt.pet?.owner?.full_name.toLowerCase().includes(q) ?? false)
    );
  });

  const todayISO = getTodayLocalISO();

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
              <Sparkles
                size={18}
                style={{ marginRight: '8px', verticalAlign: 'text-bottom' }}
                aria-hidden="true"
              />
              Agendar cita de grooming (PB-05A)
            </h2>
            <p className="panel__subtitle">
              Programa servicios de baño, corte o higiene para una mascota
              registrada.
            </p>
          </div>
        </div>

        {!loading && (clients.length === 0 || pets.length === 0) ? (
          <div className="state-box">
            Para agendar citas de grooming necesitas tener al menos un cliente y
            una mascota registrados.{' '}
            <Link
              to="/mascotas"
              style={{ color: 'var(--color-accent)', fontWeight: 600 }}
            >
              Ir al módulo de Mascotas
            </Link>
            .
          </div>
        ) : !loading && activeVeterinarians.length === 0 ? (
          <div className="state-box">
            No hay personal/veterinarios activos disponibles para asignar citas.{' '}
            {role === 'admin' && (
              <Link
                to="/veterinarios"
                style={{ color: 'var(--color-accent)', fontWeight: 600 }}
              >
                Administrar veterinarios
              </Link>
            )}
          </div>
        ) : (
          <form className="form" onSubmit={handleSubmit} noValidate>
            <div className="form__grid">
              <div className="form__field">
                <label htmlFor="grooming-client" className="form__label">
                  Cliente<span className="form__required">*</span>
                </label>
                <select
                  id="grooming-client"
                  className={`form__select ${
                    fieldErrors.client_id ? 'form__select--error' : ''
                  }`}
                  value={form.client_id}
                  onChange={(e) => handleClientChange(e.target.value)}
                  disabled={submitting || loading}
                >
                  <option value="">Selecciona un cliente...</option>
                  {clients.map((client) => (
                    <option key={client.id} value={client.id}>
                      {client.full_name} ({client.document_number})
                    </option>
                  ))}
                </select>
                {fieldErrors.client_id && (
                  <span className="form__error">{fieldErrors.client_id}</span>
                )}
              </div>

              <div className="form__field">
                <label htmlFor="grooming-pet" className="form__label">
                  Mascota<span className="form__required">*</span>
                </label>
                <select
                  id="grooming-pet"
                  className={`form__select ${
                    fieldErrors.pet_id ? 'form__select--error' : ''
                  }`}
                  value={form.pet_id}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, pet_id: e.target.value }))
                  }
                  disabled={
                    submitting || !form.client_id || clientPets.length === 0
                  }
                >
                  <option value="">
                    {!form.client_id
                      ? 'Primero selecciona un cliente...'
                      : clientPets.length === 0
                        ? 'Este cliente no tiene mascotas'
                        : 'Selecciona una mascota...'}
                  </option>
                  {clientPets.map((pet) => (
                    <option key={pet.id} value={pet.id}>
                      {pet.name} ({pet.species})
                    </option>
                  ))}
                </select>
                {fieldErrors.pet_id && (
                  <span className="form__error">{fieldErrors.pet_id}</span>
                )}
              </div>

              <div className="form__field">
                <label htmlFor="grooming-vet" className="form__label">
                  Encargado / Veterinario
                  <span className="form__required">*</span>
                </label>
                <select
                  id="grooming-vet"
                  className={`form__select ${
                    fieldErrors.veterinarian_id ? 'form__select--error' : ''
                  }`}
                  value={form.veterinarian_id}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      veterinarian_id: e.target.value,
                    }))
                  }
                  disabled={submitting || loading}
                >
                  <option value="">Selecciona un encargado activo...</option>
                  {activeVeterinarians.map((vet) => (
                    <option key={vet.id} value={vet.id}>
                      {vet.full_name}
                      {vet.specialty ? ` · ${vet.specialty}` : ''}
                    </option>
                  ))}
                </select>
                {fieldErrors.veterinarian_id && (
                  <span className="form__error">
                    {fieldErrors.veterinarian_id}
                  </span>
                )}
              </div>

              <div className="form__field">
                <label htmlFor="grooming-date" className="form__label">
                  Fecha<span className="form__required">*</span>
                </label>
                <input
                  id="grooming-date"
                  type="date"
                  min={todayISO}
                  className={`form__input ${
                    fieldErrors.appointment_date ? 'form__input--error' : ''
                  }`}
                  value={form.appointment_date}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      appointment_date: e.target.value,
                    }))
                  }
                  disabled={submitting}
                />
                {fieldErrors.appointment_date && (
                  <span className="form__error">
                    {fieldErrors.appointment_date}
                  </span>
                )}
              </div>

              <div className="form__field">
                <label htmlFor="grooming-time" className="form__label">
                  Hora<span className="form__required">*</span>
                </label>
                <input
                  id="grooming-time"
                  type="time"
                  className={`form__input ${
                    fieldErrors.appointment_time ? 'form__input--error' : ''
                  }`}
                  value={form.appointment_time}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      appointment_time: e.target.value,
                    }))
                  }
                  disabled={submitting}
                />
                {fieldErrors.appointment_time && (
                  <span className="form__error">
                    {fieldErrors.appointment_time}
                  </span>
                )}
              </div>

              <div className="form__field">
                <label htmlFor="grooming-service" className="form__label">
                  Servicio de grooming<span className="form__required">*</span>
                </label>
                <select
                  id="grooming-service"
                  className={`form__select ${
                    fieldErrors.service_type ? 'form__select--error' : ''
                  }`}
                  value={form.service_type}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      service_type: e.target.value,
                    }))
                  }
                  disabled={submitting}
                >
                  {GROOMING_SERVICES.map((service) => (
                    <option key={service} value={service}>
                      {service}
                    </option>
                  ))}
                </select>
                {fieldErrors.service_type && (
                  <span className="form__error">{fieldErrors.service_type}</span>
                )}
              </div>

              <div className="form__field form__field--full">
                <label htmlFor="grooming-notes" className="form__label">
                  Observaciones o preferencias (opcional)
                </label>
                <input
                  id="grooming-notes"
                  type="text"
                  className="form__input"
                  placeholder="Ej. Pelaje enredado, piel sensible, shampoo hipoalergénico..."
                  value={form.notes}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, notes: e.target.value }))
                  }
                  disabled={submitting}
                />
              </div>
            </div>

            <div className="form__actions">
              <button
                type="submit"
                className="btn btn--primary"
                disabled={submitting}
              >
                <CalendarPlus size={16} aria-hidden="true" />
                <span>
                  {submitting ? 'Agendando...' : 'Programar cita de grooming'}
                </span>
              </button>
            </div>
          </form>
        )}
      </section>

      <section className="panel">
        <div className="panel__header">
          <div>
            <h2 className="panel__title">Citas de grooming programadas</h2>
            <p className="panel__subtitle">
              Ordenadas cronológicamente por fecha y hora (
              {groomingAppointments.length} en total).
            </p>
          </div>

          <div className="search-box">
            <Search size={16} className="search-box__icon" aria-hidden="true" />
            <input
              type="search"
              className="search-box__input"
              placeholder="Buscar por mascota, cliente, servicio o fecha..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              aria-label="Buscar citas de grooming"
            />
          </div>
        </div>

        {loading ? (
          <div className="state-box">Cargando citas de grooming...</div>
        ) : filteredGrooming.length === 0 ? (
          <div className="state-box">
            {searchTerm.trim()
              ? 'No se encontraron citas de grooming que coincidan con la búsqueda.'
              : 'Aún no hay citas de grooming programadas.'}
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Hora</th>
                  <th>Cliente</th>
                  <th>Mascota</th>
                  <th>Encargado</th>
                  <th>Servicio / Detalle</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredGrooming.map((appt) => (
                  <tr key={appt.id}>
                    <td className="table__primary">{appt.appointment_date}</td>
                    <td>{formatTimeShort(appt.appointment_time)}</td>
                    <td>{appt.pet?.owner?.full_name || '—'}</td>
                    <td>
                      {appt.pet
                        ? `${appt.pet.name} (${appt.pet.species})`
                        : '—'}
                    </td>
                    <td>{getAppointmentVetLabel(appt)}</td>
                    <td>{formatGroomingReasonDisplay(appt.reason)}</td>
                    <td>
                      <span
                        className={`badge ${STATUS_BADGE_CLASS[appt.status]}`}
                      >
                        {appt.status}
                      </span>
                    </td>
                    <td>
                      {appt.status === 'Programada' ? (
                        <div className="table__actions">
                          <button
                            type="button"
                            className="btn btn--secondary btn--sm"
                            disabled={updatingId === appt.id}
                            onClick={() =>
                              void handleStatusChange(appt.id, 'Atendida')
                            }
                          >
                            <Check size={14} aria-hidden="true" />
                            <span>Atendida</span>
                          </button>
                          <button
                            type="button"
                            className="btn btn--danger btn--sm"
                            disabled={updatingId === appt.id}
                            onClick={() =>
                              void handleStatusChange(appt.id, 'Cancelada')
                            }
                          >
                            <XCircle size={14} aria-hidden="true" />
                            <span>Cancelar</span>
                          </button>
                        </div>
                      ) : (
                        <span style={{ color: 'var(--color-text-muted)' }}>
                          —
                        </span>
                      )}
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