import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { NavIcon } from '../components/NavIcon';
import type { NavItem, PetWithOwner, Veterinarian } from '../types';
import { getPets } from '../services/petService';
import { getVeterinarians } from '../services/veterinarianService';
import {
  createConsultation,
  createPetAllergy,
  getAllergiesByPet,
  getConsultationsByPet,
  type ConsultationRecord,
  type PetAllergyRecord,
} from '../services/medicalHistoryService';
import {
  createVaccination,
  getVaccinationAlerts,
  getVaccinationsByPet,
  type VaccinationAlertItem,
  type VaccinationAlertStatus,
  type VaccinationRecord,
} from '../services/vaccinationService';
import './ModulePlaceholderPage.css';

interface ModulePlaceholderPageProps {
  title: string;
  storyRef: string;
  iconName: NavItem['iconName'];
}

function getTodayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

function getAlertBadgeLabel(status: VaccinationAlertStatus): string {
  if (status === 'overdue') return 'Vencida';
  if (status === 'upcoming') return 'Próxima a vencer (≤ 15 días)';
  return 'Al día';
}

function getAlertTimingText(daysDiff: number): string {
  if (daysDiff < 0) {
    const overdueDays = Math.abs(daysDiff);
    return `Vencida hace ${overdueDays} ${overdueDays === 1 ? 'día' : 'días'}`;
  }
  if (daysDiff === 0) return 'Vence hoy';
  return `Vence en ${daysDiff} ${daysDiff === 1 ? 'día' : 'días'}`;
}

export function ModulePlaceholderPage({
  title,
  storyRef,
  iconName,
}: ModulePlaceholderPageProps) {
  const isMedicalHistory =
    storyRef === 'HU-04' || storyRef === 'Consultas médicas';
  const isVaccination =
    storyRef === 'HU-05' ||
    storyRef === 'PB-03A' ||
    storyRef === 'Registro de vacunas' ||
    title.toLowerCase().includes('vacun');
  const usesPetModule = isMedicalHistory || isVaccination;

  const [pets, setPets] = useState<PetWithOwner[]>([]);
  const [veterinarians, setVeterinarians] = useState<Veterinarian[]>([]);
  const [selectedPetId, setSelectedPetId] = useState<string>('');
  const [consultations, setConsultations] = useState<ConsultationRecord[]>([]);
  const [allergies, setAllergies] = useState<PetAllergyRecord[]>([]);
  const [vaccinations, setVaccinations] = useState<VaccinationRecord[]>([]);
  const [vaccinationAlerts, setVaccinationAlerts] = useState<
    VaccinationAlertItem[]
  >([]);
  const [alertFilter, setAlertFilter] = useState<'all' | VaccinationAlertStatus>(
    'all'
  );
  const [loadingPets, setLoadingPets] = useState<boolean>(false);
  const [loadingHistory, setLoadingHistory] = useState<boolean>(false);
  const [loadingVaccinations, setLoadingVaccinations] = useState<boolean>(false);
  const [savingConsultation, setSavingConsultation] = useState<boolean>(false);
  const [savingAllergy, setSavingAllergy] = useState<boolean>(false);
  const [savingVaccination, setSavingVaccination] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Estado del formulario de nueva consulta
  const [consultationDate, setConsultationDate] = useState<string>(
    getTodayDateString()
  );
  const [weightKg, setWeightKg] = useState<string>('');
  const [veterinarianName, setVeterinarianName] = useState<string>('');
  const [symptoms, setSymptoms] = useState<string>('');
  const [diagnosis, setDiagnosis] = useState<string>('');
  const [treatment, setTreatment] = useState<string>('');
  const [observations, setObservations] = useState<string>('');

  // Estado del formulario de nueva alergia
  const [allergyName, setAllergyName] = useState<string>('');
  const [allergyObservations, setAllergyObservations] = useState<string>('');
  const [allergyActive, setAllergyActive] = useState<boolean>(true);

  // Estado del formulario de nueva vacunación (HU-05)
  const [vaccineName, setVaccineName] = useState<string>('');
  const [batchOrObservation, setBatchOrObservation] = useState<string>('');
  const [applicationDate, setApplicationDate] = useState<string>(
    getTodayDateString()
  );
  const [nextDoseDate, setNextDoseDate] = useState<string>('');

  useEffect(() => {
    if (!usesPetModule) return;

    let active = true;
    setLoadingPets(true);
    setErrorMsg(null);

    Promise.all([
      getPets(),
      isMedicalHistory ? getVeterinarians(true) : Promise.resolve([]),
    ])
      .then(([petsData, vetsData]) => {
        if (!active) return;
        setPets(petsData);
        if (petsData.length > 0) {
          setSelectedPetId((prev) => prev || petsData[0].id);
        }
        if (isMedicalHistory) {
          setVeterinarians(vetsData);
        }
      })
      .catch((err: unknown) => {
        if (!active) return;
        setErrorMsg(
          err instanceof Error
            ? err.message
            : 'Error al cargar datos del módulo.'
        );
      })
      .finally(() => {
        if (active) setLoadingPets(false);
      });

    return () => {
      active = false;
    };
  }, [usesPetModule, isMedicalHistory]);

  async function refreshHistory(petId: string) {
    setLoadingHistory(true);
    setErrorMsg(null);
    try {
      const [consults, petAllergies] = await Promise.all([
        getConsultationsByPet(petId),
        getAllergiesByPet(petId),
      ]);
      setConsultations(consults);
      setAllergies(petAllergies);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Error al cargar el historial clínico.'
      );
    } finally {
      setLoadingHistory(false);
    }
  }

  async function refreshVaccinations(petId: string) {
    setLoadingVaccinations(true);
    setErrorMsg(null);
    try {
      const [records, alerts] = await Promise.all([
        getVaccinationsByPet(petId),
        getVaccinationAlerts(),
      ]);
      setVaccinations(records);
      setVaccinationAlerts(alerts);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Error al cargar el registro de vacunación.'
      );
    } finally {
      setLoadingVaccinations(false);
    }
  }

  useEffect(() => {
    if (!selectedPetId) return;
    if (isMedicalHistory) {
      void refreshHistory(selectedPetId);
    }
    if (isVaccination) {
      void refreshVaccinations(selectedPetId);
    }
  }, [isMedicalHistory, isVaccination, selectedPetId]);

  async function handleCreateConsultation(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSuccessMsg(null);
    setErrorMsg(null);

    if (!selectedPetId) {
      setErrorMsg('Selecciona una mascota antes de registrar la consulta.');
      return;
    }

    if (!diagnosis.trim()) {
      setErrorMsg('Ingresa un diagnóstico para registrar la consulta.');
      return;
    }

    const parsedWeight =
      weightKg.trim() === ''
        ? null
        : Number.parseFloat(weightKg.replace(',', '.'));

    if (
      parsedWeight !== null &&
      (Number.isNaN(parsedWeight) || parsedWeight <= 0)
    ) {
      setErrorMsg('Ingresa un peso válido en kg mayor que 0.');
      return;
    }

    setSavingConsultation(true);
    try {
      await createConsultation({
        pet_id: selectedPetId,
        consultation_date: consultationDate || getTodayDateString(),
        weight_kg: parsedWeight,
        veterinarian_name: veterinarianName,
        symptoms,
        diagnosis,
        treatment,
        observations,
      });

      setWeightKg('');
      setVeterinarianName('');
      setSymptoms('');
      setDiagnosis('');
      setTreatment('');
      setObservations('');
      setSuccessMsg('Consulta médica registrada correctamente.');
      await refreshHistory(selectedPetId);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : 'No se pudo guardar la consulta.'
      );
    } finally {
      setSavingConsultation(false);
    }
  }

  async function handleCreateAllergy(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSuccessMsg(null);
    setErrorMsg(null);

    if (!selectedPetId) {
      setErrorMsg('Selecciona una mascota antes de registrar la alergia.');
      return;
    }

    if (!allergyName.trim()) {
      setErrorMsg('Ingresa el nombre de la alergia.');
      return;
    }

    setSavingAllergy(true);
    try {
      await createPetAllergy({
        pet_id: selectedPetId,
        allergy_name: allergyName,
        observations: allergyObservations,
        is_active: allergyActive,
      });

      setAllergyName('');
      setAllergyObservations('');
      setAllergyActive(true);
      setSuccessMsg('Alergia registrada correctamente.');
      await refreshHistory(selectedPetId);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : 'No se pudo guardar la alergia.'
      );
    } finally {
      setSavingAllergy(false);
    }
  }

  async function handleCreateVaccination(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSuccessMsg(null);
    setErrorMsg(null);

    if (!selectedPetId) {
      setErrorMsg('Selecciona una mascota antes de registrar la vacuna.');
      return;
    }

    if (!vaccineName.trim()) {
      setErrorMsg('Ingresa el nombre de la vacuna.');
      return;
    }

    const applied = applicationDate || getTodayDateString();
    if (nextDoseDate && nextDoseDate < applied) {
      setErrorMsg(
        'La fecha de próxima dosis no puede ser anterior a la fecha de aplicación.'
      );
      return;
    }

    setSavingVaccination(true);
    try {
      await createVaccination({
        pet_id: selectedPetId,
        vaccine_name: vaccineName,
        batch_or_observation: batchOrObservation,
        application_date: applied,
        next_dose_date: nextDoseDate,
      });

      setVaccineName('');
      setBatchOrObservation('');
      setApplicationDate(getTodayDateString());
      setNextDoseDate('');
      setSuccessMsg('Vacunación registrada correctamente.');
      await refreshVaccinations(selectedPetId);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : 'No se pudo guardar la vacuna.'
      );
    } finally {
      setSavingVaccination(false);
    }
  }

  const overdueCount = vaccinationAlerts.filter(
    (item) => item.status === 'overdue'
  ).length;
  const upcomingCount = vaccinationAlerts.filter(
    (item) => item.status === 'upcoming'
  ).length;
  const upToDateCount = vaccinationAlerts.filter(
    (item) => item.status === 'up_to_date'
  ).length;

  const filteredAlerts =
    alertFilter === 'all'
      ? vaccinationAlerts
      : vaccinationAlerts.filter((item) => item.status === alertFilter);

  if (!usesPetModule) {
    return (
      <section className="placeholder-card">
        <div className="placeholder-card__icon">
          <NavIcon name={iconName} size={24} />
        </div>
        <span className="placeholder-card__tag">{storyRef}</span>
        <h2 className="placeholder-card__title">Módulo de {title}</h2>
        <p className="placeholder-card__text">
          Esta vista corresponde a la estructura inicial de navegación. La
          integración con Supabase y los formularios funcionales de este módulo
          se implementarán en las siguientes etapas.
        </p>
        <Link to="/" className="placeholder-card__back">
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Volver al inicio</span>
        </Link>
      </section>
    );
  }

  return (
    <section className="placeholder-card" style={{ maxWidth: '960px' }}>
      <div className="placeholder-card__icon">
        <NavIcon name={iconName} size={24} />
      </div>
      <span className="placeholder-card__tag">{storyRef}</span>
      <h2 className="placeholder-card__title">Módulo de {title}</h2>

      <div style={{ width: '100%', marginTop: '8px' }}>
        <label
          htmlFor="pet-module-select"
          style={{ display: 'block', marginBottom: '6px', fontWeight: 600 }}
        >
          Seleccionar mascota:
        </label>
        <select
          id="pet-module-select"
          value={selectedPetId}
          onChange={(e) => {
            setSuccessMsg(null);
            setSelectedPetId(e.target.value);
          }}
          disabled={loadingPets || pets.length === 0}
          style={{
            padding: '8px 12px',
            borderRadius: '6px',
            minWidth: '260px',
          }}
        >
          {pets.length === 0 ? (
            <option value="">
              {loadingPets
                ? 'Cargando mascotas...'
                : 'No hay mascotas registradas'}
            </option>
          ) : (
            pets.map((pet) => (
              <option key={pet.id} value={pet.id}>
                {pet.name} ({pet.species})
              </option>
            ))
          )}
        </select>
      </div>

      {errorMsg && (
        <p style={{ color: '#b91c1c', marginTop: '8px', fontWeight: 500 }}>
          {errorMsg}
        </p>
      )}

      {successMsg && (
        <p style={{ color: '#15803d', marginTop: '8px', fontWeight: 600 }}>
          {successMsg}
        </p>
      )}

      {isVaccination && (
        <>
          <form
            onSubmit={handleCreateVaccination}
            style={{
              width: '100%',
              marginTop: '12px',
              padding: '16px',
              border: '1px solid #d1d5db',
              borderRadius: '8px',
              display: 'grid',
              gap: '12px',
            }}
          >
            <h3 style={{ margin: 0 }}>Registrar nueva vacuna</h3>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                gap: '10px',
              }}
            >
              <label style={{ display: 'grid', gap: '4px', fontSize: '0.9rem' }}>
                <span>Nombre de vacuna *</span>
                <input
                  type="text"
                  required
                  placeholder="Ej. Antirrábica o Séxtuple canina"
                  value={vaccineName}
                  onChange={(e) => setVaccineName(e.target.value)}
                  style={{
                    padding: '8px',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                  }}
                />
              </label>

              <label style={{ display: 'grid', gap: '4px', fontSize: '0.9rem' }}>
                <span>Fecha de aplicación *</span>
                <input
                  type="date"
                  required
                  value={applicationDate}
                  onChange={(e) => setApplicationDate(e.target.value)}
                  style={{
                    padding: '8px',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                  }}
                />
              </label>

              <label style={{ display: 'grid', gap: '4px', fontSize: '0.9rem' }}>
                <span>Próxima dosis</span>
                <input
                  type="date"
                  value={nextDoseDate}
                  onChange={(e) => setNextDoseDate(e.target.value)}
                  style={{
                    padding: '8px',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                  }}
                />
              </label>
            </div>

            <label style={{ display: 'grid', gap: '4px', fontSize: '0.9rem' }}>
              <span>Lote u observación</span>
              <input
                type="text"
                placeholder="Ej. LOTE-2026-01 o refuerzo anual"
                value={batchOrObservation}
                onChange={(e) => setBatchOrObservation(e.target.value)}
                style={{
                  padding: '8px',
                  borderRadius: '6px',
                  border: '1px solid #cbd5e1',
                }}
              />
            </label>

            <div>
              <button
                type="submit"
                disabled={savingVaccination || !selectedPetId}
                style={{
                  padding: '9px 16px',
                  borderRadius: '6px',
                  border: 'none',
                  backgroundColor: '#15803d',
                  color: '#ffffff',
                  fontWeight: 600,
                  cursor: savingVaccination ? 'not-allowed' : 'pointer',
                }}
              >
                {savingVaccination ? 'Guardando...' : 'Guardar vacunación'}
              </button>
            </div>
          </form>

          {/* Panel automático de alertas de próxima dosis (PB-03A) */}
          <div
            style={{
              width: '100%',
              marginTop: '16px',
              padding: '16px',
              border: '1px solid #d1d5db',
              borderRadius: '8px',
              display: 'grid',
              gap: '12px',
            }}
          >
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '8px',
              }}
            >
              <h3 style={{ margin: 0 }}>
                Alertas automáticas de vacunación ({vaccinationAlerts.length})
              </h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                <button
                  type="button"
                  onClick={() => setAlertFilter('all')}
                  style={{
                    padding: '5px 10px',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                    backgroundColor: alertFilter === 'all' ? '#0f172a' : '#fff',
                    color: alertFilter === 'all' ? '#fff' : '#0f172a',
                    cursor: 'pointer',
                    fontSize: '0.85rem',
                  }}
                >
                  Todas ({vaccinationAlerts.length})
                </button>
                <button
                  type="button"
                  onClick={() => setAlertFilter('overdue')}
                  style={{
                    padding: '5px 10px',
                    borderRadius: '6px',
                    border: '1px solid #fca5a5',
                    backgroundColor:
                      alertFilter === 'overdue' ? '#b91c1c' : '#fff',
                    color: alertFilter === 'overdue' ? '#fff' : '#b91c1c',
                    cursor: 'pointer',
                    fontSize: '0.85rem',
                  }}
                >
                  Vencidas ({overdueCount})
                </button>
                <button
                  type="button"
                  onClick={() => setAlertFilter('upcoming')}
                  style={{
                    padding: '5px 10px',
                    borderRadius: '6px',
                    border: '1px solid #fcd34d',
                    backgroundColor:
                      alertFilter === 'upcoming' ? '#b45309' : '#fff',
                    color: alertFilter === 'upcoming' ? '#fff' : '#b45309',
                    cursor: 'pointer',
                    fontSize: '0.85rem',
                  }}
                >
                  Próximas ({upcomingCount})
                </button>
                <button
                  type="button"
                  onClick={() => setAlertFilter('up_to_date')}
                  style={{
                    padding: '5px 10px',
                    borderRadius: '6px',
                    border: '1px solid #86efac',
                    backgroundColor:
                      alertFilter === 'up_to_date' ? '#15803d' : '#fff',
                    color: alertFilter === 'up_to_date' ? '#fff' : '#15803d',
                    cursor: 'pointer',
                    fontSize: '0.85rem',
                  }}
                >
                  Al día ({upToDateCount})
                </button>
              </div>
            </div>

            {filteredAlerts.length === 0 ? (
              <p className="placeholder-card__text">
                No hay alertas de vacunación para el filtro seleccionado.
              </p>
            ) : (
              <div style={{ display: 'grid', gap: '8px' }}>
                {filteredAlerts.map((alert) => (
                  <article
                    key={alert.id}
                    style={{
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px',
                      padding: '10px 12px',
                      display: 'grid',
                      gap: '4px',
                    }}
                  >
                    <div>
                      <strong>{getAlertBadgeLabel(alert.status)}</strong> —{' '}
                      {getAlertTimingText(alert.daysDiff)} (
                      {alert.nextDoseDate})
                    </div>
                    <div>
                      <strong>Mascota:</strong> {alert.petName}
                      {alert.petSpecies ? ` (${alert.petSpecies})` : ''} |{' '}
                      <strong>Vacuna:</strong> {alert.vaccineName}
                    </div>
                    <div>
                      <strong>Tutor:</strong> {alert.ownerName}
                      {alert.ownerPhone ? ` | Tel: ${alert.ownerPhone}` : ''}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>

          {loadingVaccinations ? (
            <p className="placeholder-card__text">
              Cargando registro de vacunas...
            </p>
          ) : (
            <div style={{ width: '100%', marginTop: '12px' }}>
              <h3 style={{ marginBottom: '8px' }}>
                Vacunas registradas ({vaccinations.length})
              </h3>
              {vaccinations.length === 0 ? (
                <p className="placeholder-card__text">
                  Sin vacunas registradas para esta mascota.
                </p>
              ) : (
                <div style={{ display: 'grid', gap: '10px' }}>
                  {vaccinations.map((v) => (
                    <article
                      key={v.id}
                      style={{
                        border: '1px solid #d1d5db',
                        borderRadius: '8px',
                        padding: '12px',
                      }}
                    >
                      <div>
                        <strong>Vacuna:</strong> {v.vaccine_name}
                      </div>
                      <div>
                        <strong>Aplicación:</strong> {v.application_date}
                        {v.next_dose_date
                          ? ` | Próxima dosis: ${v.next_dose_date}`
                          : ''}
                      </div>
                      {v.batch_or_observation && (
                        <div>
                          <strong>Lote / Observación:</strong>{' '}
                          {v.batch_or_observation}
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {isMedicalHistory && (
        <>
          {/* Formulario de nueva consulta médica */}
          <form
            onSubmit={handleCreateConsultation}
            style={{
              width: '100%',
              marginTop: '12px',
              padding: '16px',
              border: '1px solid #d1d5db',
              borderRadius: '8px',
              display: 'grid',
              gap: '12px',
            }}
          >
            <h3 style={{ margin: 0 }}>Registrar nueva consulta</h3>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                gap: '10px',
              }}
            >
              <label style={{ display: 'grid', gap: '4px', fontSize: '0.9rem' }}>
                <span>Fecha de consulta *</span>
                <input
                  type="date"
                  required
                  value={consultationDate}
                  onChange={(e) => setConsultationDate(e.target.value)}
                  style={{
                    padding: '8px',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                  }}
                />
              </label>

              <label style={{ display: 'grid', gap: '4px', fontSize: '0.9rem' }}>
                <span>Peso (kg)</span>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="Ej. 4.5"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  style={{
                    padding: '8px',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                  }}
                />
              </label>

              <label style={{ display: 'grid', gap: '4px', fontSize: '0.9rem' }}>
                <span>Veterinario</span>
                <select
                  value={veterinarianName}
                  onChange={(e) => setVeterinarianName(e.target.value)}
                  style={{
                    padding: '8px',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                  }}
                >
                  <option value="">
                    {veterinarians.length === 0
                      ? 'Sin veterinarios activos registrados'
                      : 'Seleccione un veterinario'}
                  </option>
                  {veterinarians.map((vet) => (
                    <option key={vet.id} value={vet.full_name}>
                      {vet.full_name}
                      {vet.specialty ? ` (${vet.specialty})` : ''}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label style={{ display: 'grid', gap: '4px', fontSize: '0.9rem' }}>
              <span>Síntomas</span>
              <input
                type="text"
                placeholder="Ej. Decaimiento y poco apetito"
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
                style={{
                  padding: '8px',
                  borderRadius: '6px',
                  border: '1px solid #cbd5e1',
                }}
              />
            </label>

            <label style={{ display: 'grid', gap: '4px', fontSize: '0.9rem' }}>
              <span>Diagnóstico *</span>
              <input
                type="text"
                required
                placeholder="Ej. Evaluación general"
                value={diagnosis}
                onChange={(e) => setDiagnosis(e.target.value)}
                style={{
                  padding: '8px',
                  borderRadius: '6px',
                  border: '1px solid #cbd5e1',
                }}
              />
            </label>

            <label style={{ display: 'grid', gap: '4px', fontSize: '0.9rem' }}>
              <span>Tratamiento</span>
              <input
                type="text"
                placeholder="Ej. Control y reposo"
                value={treatment}
                onChange={(e) => setTreatment(e.target.value)}
                style={{
                  padding: '8px',
                  borderRadius: '6px',
                  border: '1px solid #cbd5e1',
                }}
              />
            </label>

            <label style={{ display: 'grid', gap: '4px', fontSize: '0.9rem' }}>
              <span>Observaciones</span>
              <textarea
                rows={2}
                placeholder="Notas adicionales..."
                value={observations}
                onChange={(e) => setObservations(e.target.value)}
                style={{
                  padding: '8px',
                  borderRadius: '6px',
                  border: '1px solid #cbd5e1',
                }}
              />
            </label>

            <div>
              <button
                type="submit"
                disabled={savingConsultation || !selectedPetId}
                style={{
                  padding: '9px 16px',
                  borderRadius: '6px',
                  border: 'none',
                  backgroundColor: '#15803d',
                  color: '#ffffff',
                  fontWeight: 600,
                  cursor: savingConsultation ? 'not-allowed' : 'pointer',
                }}
              >
                {savingConsultation ? 'Guardando...' : 'Guardar consulta'}
              </button>
            </div>
          </form>

          {/* Formulario de nueva alergia */}
          <form
            onSubmit={handleCreateAllergy}
            style={{
              width: '100%',
              marginTop: '12px',
              padding: '16px',
              border: '1px solid #d1d5db',
              borderRadius: '8px',
              display: 'grid',
              gap: '12px',
            }}
          >
            <h3 style={{ margin: 0 }}>Registrar nueva alergia</h3>

            <label style={{ display: 'grid', gap: '4px', fontSize: '0.9rem' }}>
              <span>Nombre de la alergia *</span>
              <input
                type="text"
                required
                placeholder="Ej. Alergia alimentaria o a champú"
                value={allergyName}
                onChange={(e) => setAllergyName(e.target.value)}
                style={{
                  padding: '8px',
                  borderRadius: '6px',
                  border: '1px solid #cbd5e1',
                }}
              />
            </label>

            <label style={{ display: 'grid', gap: '4px', fontSize: '0.9rem' }}>
              <span>Observaciones</span>
              <input
                type="text"
                placeholder="Ej. Evitar alimento con pollo o fragancias"
                value={allergyObservations}
                onChange={(e) => setAllergyObservations(e.target.value)}
                style={{
                  padding: '8px',
                  borderRadius: '6px',
                  border: '1px solid #cbd5e1',
                }}
              />
            </label>

            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '0.9rem',
              }}
            >
              <input
                type="checkbox"
                checked={allergyActive}
                onChange={(e) => setAllergyActive(e.target.checked)}
              />
              <span>Alergia activa</span>
            </label>

            <div>
              <button
                type="submit"
                disabled={savingAllergy || !selectedPetId}
                style={{
                  padding: '9px 16px',
                  borderRadius: '6px',
                  border: 'none',
                  backgroundColor: '#1d4ed8',
                  color: '#ffffff',
                  fontWeight: 600,
                  cursor: savingAllergy ? 'not-allowed' : 'pointer',
                }}
              >
                {savingAllergy ? 'Guardando...' : 'Guardar alergia'}
              </button>
            </div>
          </form>

          {loadingHistory ? (
            <p className="placeholder-card__text">
              Cargando historial clínico...
            </p>
          ) : (
            <div
              style={{
                width: '100%',
                display: 'grid',
                gap: '20px',
                marginTop: '12px',
              }}
            >
              <div>
                <h3 style={{ marginBottom: '8px' }}>
                  Alergias registradas ({allergies.length})
                </h3>
                {allergies.length === 0 ? (
                  <p className="placeholder-card__text">
                    Sin alergias registradas para esta mascota.
                  </p>
                ) : (
                  <ul
                    style={{
                      paddingLeft: '18px',
                      display: 'grid',
                      gap: '6px',
                    }}
                  >
                    {allergies.map((item) => (
                      <li key={item.id}>
                        <strong>{item.allergy_name}</strong>{' '}
                        {item.is_active ? '(Activa)' : '(Inactiva)'}
                        {item.observations ? ` — ${item.observations}` : ''}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <h3 style={{ marginBottom: '8px' }}>
                  Consultas médicas ({consultations.length})
                </h3>
                {consultations.length === 0 ? (
                  <p className="placeholder-card__text">
                    Sin consultas registradas para esta mascota.
                  </p>
                ) : (
                  <div style={{ display: 'grid', gap: '10px' }}>
                    {consultations.map((c) => (
                      <article
                        key={c.id}
                        style={{
                          border: '1px solid #d1d5db',
                          borderRadius: '8px',
                          padding: '12px',
                        }}
                      >
                        <div>
                          <strong>Fecha:</strong> {c.consultation_date}
                          {c.weight_kg !== null
                            ? ` | Peso: ${c.weight_kg} kg`
                            : ''}
                          {c.veterinarian_name
                            ? ` | Vet: ${c.veterinarian_name}`
                            : ''}
                        </div>
                        {c.symptoms && (
                          <div>
                            <strong>Síntomas:</strong> {c.symptoms}
                          </div>
                        )}
                        {c.diagnosis && (
                          <div>
                            <strong>Diagnóstico:</strong> {c.diagnosis}
                          </div>
                        )}
                        {c.treatment && (
                          <div>
                            <strong>Tratamiento:</strong> {c.treatment}
                          </div>
                        )}
                        {c.observations && (
                          <div>
                            <strong>Observaciones:</strong> {c.observations}
                          </div>
                        )}
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}

      <Link to="/" className="placeholder-card__back">
        <ArrowLeft size={16} aria-hidden="true" />
        <span>Volver al inicio</span>
      </Link>
    </section>
  );
}