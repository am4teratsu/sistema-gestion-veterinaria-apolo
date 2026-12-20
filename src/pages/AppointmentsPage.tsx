import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { HubConnection } from '@microsoft/signalr';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CalendarPlus,
  Check,
  CheckCircle2,
  Radio,
  Search,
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
import {
  createAppointmentRealtimeConnection,
  publishAppointmentChange,
  stopAppointmentRealtimeConnection,
  type RealtimeConnectionStatus,
} from '../services/signalRService';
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

interface AppointmentFormState {
  client_id: string;
  pet_id: string;
  veterinarian_id: string;
  appointment_date: string;
  appointment_time: string;
  reason: string;
}

const EMPTY_FORM: AppointmentFormState = {
  client_id: '',
  pet_id: '',
  veterinarian_id: '',
  appointment_date: '',
  appointment_time: '',
  reason: '',
};

const STATUS_BADGE_CLASS: Record<AppointmentStatus, string> = {
  Programada: 'badge--blue',
  Atendida: 'badge--green',
  Cancelada: 'badge--red',
};

export function AppointmentsPage() {
  const { role } = useAuth();
  const [appointments, setAppointments] = useState<AppointmentWithDetails[]>(
    []
  );
  const [clients, setClients] = useState<Client[]>([]);
  const [pets, setPets] = useState<PetWithOwner[]>([]);
  const [activeVeterinarians, setActiveVeterinarians] = useState<
    Veterinarian[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const [form, setForm] = useState<AppointmentFormState>(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<Partial<AppointmentFormState>>(
    {}
  );
  const [submitting, setSubmitting] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const realtimeConnectionRef = useRef<HubConnection | null>(null);
  const [realtimeStatus, setRealtimeStatus] =
    useState<RealtimeConnectionStatus>('connecting');
  const [realtimeMessage, setRealtimeMessage] = useState<string | null>(null);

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
                : 'Error al cargar los datos de citas.',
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

  useEffect(() => {
    let disposed = false;

    void createAppointmentRealtimeConnection(
      async (event) => {
        try {
          const refreshedAppointments = await getAppointments();
          if (!disposed) {
            setAppointments(refreshedAppointments);
            setRealtimeMessage(
              event.action === 'created'
                ? `Nueva cita de ${event.petName || 'una mascota'} recibida en tiempo real.`
                : `La cita de ${event.petName || 'una mascota'} cambió a ${event.status}.`
            );
          }
        } catch {
          if (!disposed) {
            setRealtimeMessage(
              'Se recibió una notificación, pero no se pudo actualizar el listado.'
            );
          }
        }
      },
      (status) => {
        if (!disposed) setRealtimeStatus(status);
      }
    )
      .then((connection) => {
        if (disposed) {
          void stopAppointmentRealtimeConnection(connection);
          return;
        }
        realtimeConnectionRef.current = connection;
      })
      .catch(() => {
        if (!disposed) setRealtimeStatus('disconnected');
      });

    return () => {
      disposed = true;
      const connection = realtimeConnectionRef.current;
      realtimeConnectionRef.current = null;
      if (connection) {
        void stopAppointmentRealtimeConnection(connection);
      }
    };
  }, []);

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
    const errors: Partial<AppointmentFormState> = {};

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
      errors.veterinarian_id = 'Selecciona un veterinario activo.';
    }

    if (!form.appointment_date) {
      errors.appointment_date = 'La fecha de la cita es obligatoria.';
    } else if (isPastDate(form.appointment_date)) {
      errors.appointment_date = 'No se permiten citas en fechas pasadas.';
    }
    if (!form.appointment_time) {
      errors.appointment_time = 'La hora de la cita es obligatoria.';
    }
    if (!form.reason.trim()) {
      errors.reason = 'El motivo de la cita es obligatorio.';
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
          'El veterinario ya tiene una cita activa en esa fecha y hora.';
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
        reason: form.reason,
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
        message: 'Cita agendada correctamente con estado Programada.',
      });
      void publishAppointmentChange(realtimeConnectionRef.current, {
        appointmentId: created.id,
        action: 'created',
        status: created.status,
        petName:
          created.pet?.name ||
          pets.find((pet) => pet.id === created.pet_id)?.name ||
          '',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'No se pudo agendar la cita.',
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
        message: `Cita actualizada a estado ${nextStatus}.`,
      });
      void publishAppointmentChange(realtimeConnectionRef.current, {
        appointmentId: updated.id,
        action: 'status-updated',
        status: updated.status,
        petName: updated.pet?.name || '',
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

  const filteredAppointments = appointments.filter((appt) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    const vetLabel = getAppointmentVetLabel(appt).toLowerCase();
    return (
      vetLabel.includes(q) ||
      appt.reason.toLowerCase().includes(q) ||
      appt.status.toLowerCase().includes(q) ||
      appt.appointment_date.includes(q) ||
      (appt.pet?.name.toLowerCase().includes(q) ?? false) ||
      (appt.pet?.owner?.full_name.toLowerCase().includes(q) ?? false)
    );
  });

  const todayISO = getTodayLocalISO();

  return (
    <div className="module-page">
      <div
        className={`alert ${
          realtimeStatus === 'connected' ? 'alert--success' : 'alert--error'
        }`}
        role="status"
      >
        <Radio size={18} aria-hidden="true" />
        <span>
          SignalR:{' '}
          {realtimeStatus === 'connected'
            ? 'conectado; las citas se actualizarán en tiempo real.'
            : realtimeStatus === 'connecting'
              ? 'conectando...'
              : realtimeStatus === 'reconnecting'
                ? 'reconectando...'
                : 'desconectado; las operaciones continúan sin notificaciones.'}
        </span>
      </div>

      {realtimeMessage && (
        <div className="alert alert--success" role="status">
          <Radio size={18} aria-hidden="true" />
          <span>{realtimeMessage}</span>
        </div>
      )}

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
            <h2 className="panel__title">Agendar cita veterinaria</h2>
            <p className="panel__subtitle">
              Selecciona el cliente, su mascota, veterinario, fecha, hora y
              motivo.
            </p>
          </div>
        </div>

        {!loading && (clients.length === 0 || pets.length === 0) ? (
          <div className="state-box">
            Para agendar citas necesitas tener al menos un cliente y una mascota
            registrados.{' '}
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
            No hay veterinarios activos disponibles para agendar citas.{' '}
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
                <label htmlFor="appt-client" className="form__label">
                  Cliente<span className="form__required">*</span>
                </label>
                <select
                  id="appt-client"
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
                <label htmlFor="appt-pet" className="form__label">
                  Mascota<span className="form__required">*</span>
                </label>
                <select
                  id="appt-pet"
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
                <label htmlFor="appt-vet" className="form__label">
                  Veterinario<span className="form__required">*</span>
                </label>
                <select
                  id="appt-vet"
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
                  <option value="">Selecciona un veterinario...</option>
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
                <label htmlFor="appt-date" className="form__label">
                  Fecha<span className="form__required">*</span>
                </label>
                <input
                  id="appt-date"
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
                <label htmlFor="appt-time" className="form__label">
                  Hora<span className="form__required">*</span>
                </label>
                <input
                  id="appt-time"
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

              <div className="form__field form__field--full">
                <label htmlFor="appt-reason" className="form__label">
                  Motivo de la cita<span className="form__required">*</span>
                </label>
                <input
                  id="appt-reason"
                  type="text"
                  className={`form__input ${
                    fieldErrors.reason ? 'form__input--error' : ''
                  }`}
                  placeholder="Ej. Control general, revisión por síntomas..."
                  value={form.reason}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, reason: e.target.value }))
                  }
                  disabled={submitting}
                />
                {fieldErrors.reason && (
                  <span className="form__error">{fieldErrors.reason}</span>
                )}
              </div>
            </div>

            <div className="form__actions">
              <button
                type="submit"
                className="btn btn--primary"
                disabled={submitting}
              >
                <CalendarPlus size={16} aria-hidden="true" />
                <span>{submitting ? 'Agendando...' : 'Programar cita'}</span>
              </button>
            </div>
          </form>
        )}
      </section>

      <section className="panel">
        <div className="panel__header">
          <div>
            <h2 className="panel__title">Citas registradas</h2>
            <p className="panel__subtitle">
              Ordenadas cronológicamente por fecha y hora ({appointments.length}{' '}
              en total).
            </p>
          </div>

          <div className="search-box">
            <Search size={16} className="search-box__icon" aria-hidden="true" />
            <input
              type="search"
              className="search-box__input"
              placeholder="Buscar por mascota, cliente, veterinario o fecha..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              aria-label="Buscar citas"
            />
          </div>
        </div>

        {loading ? (
          <div className="state-box">Cargando citas...</div>
        ) : filteredAppointments.length === 0 ? (
          <div className="state-box">
            {searchTerm.trim()
              ? 'No se encontraron citas que coincidan con la búsqueda.'
              : 'Aún no hay citas programadas.'}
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
                  <th>Veterinario</th>
                  <th>Motivo</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredAppointments.map((appt) => (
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
                    <td>{appt.reason}</td>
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
