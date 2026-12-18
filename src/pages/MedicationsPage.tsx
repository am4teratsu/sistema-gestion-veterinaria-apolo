import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowDownUp,
  CheckCircle2,
  PackagePlus,
  Search,
} from 'lucide-react';
import {
  createMedication,
  getMedications,
  getRecentMedicationMovements,
  registerMedicationMovement,
  type Medication,
  type MedicationMovement,
  type MovementType,
} from '../services/medicationService';

export function MedicationsPage() {
  const [medications, setMedications] = useState<Medication[]>([]);
  const [movements, setMovements] = useState<MedicationMovement[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const [name, setName] = useState('');
  const [presentation, setPresentation] = useState('');
  const [unit, setUnit] = useState('Frascos');
  const [initialStock, setInitialStock] = useState('0');
  const [minStock, setMinStock] = useState('5');
  const [savingMed, setSavingMed] = useState(false);

  const [selectedMedId, setSelectedMedId] = useState('');
  const [movementType, setMovementType] = useState<MovementType>('entrada');
  const [quantity, setQuantity] = useState('1');
  const [reason, setReason] = useState('');
  const [savingMovement, setSavingMovement] = useState(false);

  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  async function loadInventory() {
    const [medsData, movesData] = await Promise.all([
      getMedications(),
      getRecentMedicationMovements(25),
    ]);
    setMedications(medsData);
    setMovements(movesData);
    if (medsData.length > 0 && !selectedMedId) {
      setSelectedMedId(medsData[0].id);
    }
  }

  useEffect(() => {
    let active = true;
    loadInventory()
      .catch((err) => {
        if (active) {
          setFeedback({
            type: 'error',
            message:
              err instanceof Error
                ? err.message
                : 'Error al cargar el inventario.',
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

  async function handleCreateMedication(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback(null);

    const parsedInitial = Number.parseInt(initialStock, 10);
    const parsedMin = Number.parseInt(minStock, 10);

    if (!name.trim() || !presentation.trim() || !unit.trim()) {
      setFeedback({
        type: 'error',
        message: 'Completa nombre, presentación y unidad.',
      });
      return;
    }
    if (Number.isNaN(parsedInitial) || parsedInitial < 0) {
      setFeedback({
        type: 'error',
        message: 'El stock inicial debe ser 0 o mayor.',
      });
      return;
    }
    if (Number.isNaN(parsedMin) || parsedMin < 0) {
      setFeedback({
        type: 'error',
        message: 'El stock mínimo debe ser 0 o mayor.',
      });
      return;
    }

    setSavingMed(true);
    try {
      const created = await createMedication({
        name,
        presentation,
        unit,
        current_stock: parsedInitial,
        min_stock: parsedMin,
      });
      setMedications((prev) =>
        [...prev, created].sort((a, b) => a.name.localeCompare(b.name))
      );
      if (!selectedMedId) setSelectedMedId(created.id);
      setName('');
      setPresentation('');
      setInitialStock('0');
      setMinStock('5');
      setFeedback({
        type: 'success',
        message: `Medicamento "${created.name}" registrado correctamente.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'No se pudo registrar el medicamento.',
      });
    } finally {
      setSavingMed(false);
    }
  }

  async function handleRegisterMovement(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback(null);

    const parsedQty = Number.parseInt(quantity, 10);
    if (!selectedMedId) {
      setFeedback({ type: 'error', message: 'Selecciona un medicamento.' });
      return;
    }
    if (Number.isNaN(parsedQty) || parsedQty <= 0) {
      setFeedback({
        type: 'error',
        message: 'La cantidad debe ser un entero mayor a 0.',
      });
      return;
    }

    const targetMed = medications.find((m) => m.id === selectedMedId);
    if (
      targetMed &&
      (movementType === 'salida' || movementType === 'merma') &&
      targetMed.current_stock < parsedQty
    ) {
      setFeedback({
        type: 'error',
        message: `Stock insuficiente: solo hay ${targetMed.current_stock} ${targetMed.unit} disponibles.`,
      });
      return;
    }

    setSavingMovement(true);
    try {
      await registerMedicationMovement({
        medicationId: selectedMedId,
        movementType,
        quantity: parsedQty,
        reason,
      });
      await loadInventory();
      setQuantity('1');
      setReason('');
      setFeedback({
        type: 'success',
        message: `Movimiento de ${movementType} registrado y stock actualizado.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'No se pudo registrar el movimiento.',
      });
    } finally {
      setSavingMovement(false);
    }
  }

  const filteredMedications = medications.filter((med) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      med.name.toLowerCase().includes(q) ||
      med.presentation.toLowerCase().includes(q) ||
      med.unit.toLowerCase().includes(q)
    );
  });

  const criticalCount = medications.filter(
    (m) => m.current_stock <= m.min_stock
  ).length;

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
            <h2 className="panel__title">Registrar medicamento (PB-04)</h2>
            <p className="panel__subtitle">
              Alta de insumos y fármacos con stock inicial y umbral de stock
              mínimo.
            </p>
          </div>
        </div>

        <form className="form" onSubmit={handleCreateMedication} noValidate>
          <div className="form__grid">
            <div className="form__field">
              <label htmlFor="med-name" className="form__label">
                Medicamento<span className="form__required">*</span>
              </label>
              <input
                id="med-name"
                type="text"
                className="form__input"
                placeholder="Ej. Amoxicilina 250mg"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={savingMed}
              />
            </div>

            <div className="form__field">
              <label htmlFor="med-presentation" className="form__label">
                Presentación<span className="form__required">*</span>
              </label>
              <input
                id="med-presentation"
                type="text"
                className="form__input"
                placeholder="Ej. Caja x 20 tabletas / Frasco 100ml"
                value={presentation}
                onChange={(e) => setPresentation(e.target.value)}
                disabled={savingMed}
              />
            </div>

            <div className="form__field">
              <label htmlFor="med-unit" className="form__label">
                Unidad<span className="form__required">*</span>
              </label>
              <input
                id="med-unit"
                type="text"
                className="form__input"
                placeholder="Ej. Cajas, Frascos, Dosis, Tabletas"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                disabled={savingMed}
              />
            </div>

            <div className="form__field">
              <label htmlFor="med-initial" className="form__label">
                Stock inicial<span className="form__required">*</span>
              </label>
              <input
                id="med-initial"
                type="number"
                min="0"
                step="1"
                className="form__input"
                value={initialStock}
                onChange={(e) => setInitialStock(e.target.value)}
                disabled={savingMed}
              />
            </div>

            <div className="form__field">
              <label htmlFor="med-min" className="form__label">
                Stock mínimo<span className="form__required">*</span>
              </label>
              <input
                id="med-min"
                type="number"
                min="0"
                step="1"
                className="form__input"
                value={minStock}
                onChange={(e) => setMinStock(e.target.value)}
                disabled={savingMed}
              />
            </div>
          </div>

          <div className="form__actions">
            <button
              type="submit"
              className="btn btn--primary"
              disabled={savingMed}
            >
              <PackagePlus size={16} aria-hidden="true" />
              <span>
                {savingMed ? 'Registrando...' : 'Registrar medicamento'}
              </span>
            </button>
          </div>
        </form>
      </section>

      <section className="panel">
        <div className="panel__header">
          <div>
            <h2 className="panel__title">
              Registrar movimiento de inventario
            </h2>
            <p className="panel__subtitle">
              Entradas, salidas o mermas con actualización atómica y validación
              de existencias.
            </p>
          </div>
        </div>

        <form className="form" onSubmit={handleRegisterMovement} noValidate>
          <div className="form__grid">
            <div className="form__field">
              <label htmlFor="mov-med" className="form__label">
                Medicamento<span className="form__required">*</span>
              </label>
              <select
                id="mov-med"
                className="form__select"
                value={selectedMedId}
                onChange={(e) => setSelectedMedId(e.target.value)}
                disabled={savingMovement || medications.length === 0}
              >
                {medications.length === 0 ? (
                  <option value="">Registra primero un medicamento...</option>
                ) : (
                  medications.map((med) => (
                    <option key={med.id} value={med.id}>
                      {med.name} ({med.presentation}) — Stock:{' '}
                      {med.current_stock} {med.unit}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="form__field">
              <label htmlFor="mov-type" className="form__label">
                Tipo de movimiento<span className="form__required">*</span>
              </label>
              <select
                id="mov-type"
                className="form__select"
                value={movementType}
                onChange={(e) =>
                  setMovementType(e.target.value as MovementType)
                }
                disabled={savingMovement}
              >
                <option value="entrada">Entrada (ingreso de stock)</option>
                <option value="salida">Salida (consumo / entrega)</option>
                <option value="merma">Merma (vencimiento / daño)</option>
              </select>
            </div>

            <div className="form__field">
              <label htmlFor="mov-qty" className="form__label">
                Cantidad<span className="form__required">*</span>
              </label>
              <input
                id="mov-qty"
                type="number"
                min="1"
                step="1"
                className="form__input"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                disabled={savingMovement}
              />
            </div>

            <div className="form__field form__field--full">
              <label htmlFor="mov-reason" className="form__label">
                Motivo / Observación (opcional)
              </label>
              <input
                id="mov-reason"
                type="text"
                className="form__input"
                placeholder="Ej. Compra proveedor, atención consulta, frasco vencido..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                disabled={savingMovement}
              />
            </div>
          </div>

          <div className="form__actions">
            <button
              type="submit"
              className="btn btn--secondary"
              disabled={savingMovement || medications.length === 0}
            >
              <ArrowDownUp size={16} aria-hidden="true" />
              <span>
                {savingMovement ? 'Procesando...' : 'Registrar movimiento'}
              </span>
            </button>
          </div>
        </form>
      </section>

      <section className="panel">
        <div className="panel__header">
          <div>
            <h2 className="panel__title">Inventario actual</h2>
            <p className="panel__subtitle">
              {medications.length} medicamentos registrados ·{' '}
              <strong>{criticalCount} en stock crítico</strong>.
            </p>
          </div>

          <div className="search-box">
            <Search size={16} className="search-box__icon" aria-hidden="true" />
            <input
              type="search"
              className="search-box__input"
              placeholder="Buscar medicamento, presentación o unidad..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div className="state-box">Cargando inventario...</div>
        ) : filteredMedications.length === 0 ? (
          <div className="state-box">
            No se encontraron medicamentos registrados.
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Medicamento</th>
                  <th>Presentación</th>
                  <th>Unidad</th>
                  <th>Stock actual</th>
                  <th>Stock mínimo</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {filteredMedications.map((med) => {
                  const isCritical = med.current_stock <= med.min_stock;
                  return (
                    <tr
                      key={med.id}
                      style={
                        isCritical
                          ? { backgroundColor: 'rgba(220, 38, 38, 0.06)' }
                          : undefined
                      }
                    >
                      <td className="table__primary">{med.name}</td>
                      <td>{med.presentation}</td>
                      <td>{med.unit}</td>
                      <td>
                        <strong>{med.current_stock}</strong>
                      </td>
                      <td>{med.min_stock}</td>
                      <td>
                        {isCritical ? (
                          <span className="badge badge--red">
                            <AlertTriangle
                              size={12}
                              style={{ marginRight: '4px' }}
                            />
                            Stock crítico
                          </span>
                        ) : (
                          <span className="badge badge--green">Normal</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="panel">
        <div className="panel__header">
          <div>
            <h2 className="panel__title">Últimos movimientos</h2>
            <p className="panel__subtitle">
              Trazabilidad de entradas, salidas y mermas recientes.
            </p>
          </div>
        </div>

        {movements.length === 0 ? (
          <div className="state-box">Aún no hay movimientos registrados.</div>
        ) : (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Medicamento</th>
                  <th>Tipo</th>
                  <th>Cantidad</th>
                  <th>Observación</th>
                </tr>
              </thead>
              <tbody>
                {movements.map((mov) => (
                  <tr key={mov.id}>
                    <td>
                      {new Date(mov.created_at).toLocaleString('es-PE', {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                    </td>
                    <td className="table__primary">
                      {mov.medication
                        ? `${mov.medication.name} (${mov.medication.presentation})`
                        : '—'}
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          mov.movement_type === 'entrada'
                            ? 'badge--green'
                            : mov.movement_type === 'merma'
                              ? 'badge--red'
                              : 'badge--blue'
                        }`}
                      >
                        {mov.movement_type.toUpperCase()}
                      </span>
                    </td>
                    <td>
                      {mov.movement_type === 'entrada' ? '+' : '-'}
                      {mov.quantity}
                    </td>
                    <td>{mov.reason || '—'}</td>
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