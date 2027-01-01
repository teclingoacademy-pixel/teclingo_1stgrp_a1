import React, { useEffect, useState } from 'react';
import { scheduleService } from '../services/scheduleService';
import type { ScheduleShift, ScheduleDay, ScheduleBreak } from '../types/schedule';
import { DAY_LABELS } from '../types/schedule';

const DAY_ORDER = [0, 1, 2, 3, 4, 5, 6];

export const HorariosConfig: React.FC<{ readOnly?: boolean }> = ({ readOnly = false }) => {
  const [shifts, setShifts] = useState<ScheduleShift[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState<string | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await scheduleService.getSchedule();
      setShifts(data);
    } catch (e: any) {
      setError(e?.message || 'Error cargando horarios');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const replaceDay = (dayId: string, next: ScheduleDay) => {
    setShifts((prev) => prev.map((s) => ({
      ...s,
      days: s.days.map((d) => (d.id === dayId ? { ...d, ...next } : d)),
    })));
  };

  const onDayField = async (day: ScheduleDay, patch: Partial<Pick<ScheduleDay, 'enabled' | 'startTime' | 'endTime'>>) => {
    setSaving(day.id);
    try {
      const updated = await scheduleService.updateDay(day.id, patch);
      replaceDay(day.id, updated);
    } catch (e: any) {
      alert(e?.message || 'No se pudo actualizar el día');
    } finally {
      setSaving(null);
    }
  };

  const onAddBreak = async (day: ScheduleDay) => {
    setSaving(day.id);
    try {
      const brk = await scheduleService.addBreak(day.id, { label: 'Receso', startTime: '09:30', endTime: '10:00' });
      setShifts((prev) => prev.map((s) => ({
        ...s,
        days: s.days.map((d) => (d.id === day.id ? { ...d, breaks: [...d.breaks, brk] } : d)),
      })));
    } catch (e: any) {
      alert(e?.message || 'No se pudo agregar el receso');
    } finally {
      setSaving(null);
    }
  };

  const onDeleteBreak = async (day: ScheduleDay, brk: ScheduleBreak) => {
    setSaving(day.id);
    try {
      await scheduleService.deleteBreak(brk.id);
      setShifts((prev) => prev.map((s) => ({
        ...s,
        days: s.days.map((d) => (d.id === day.id ? { ...d, breaks: d.breaks.filter((b) => b.id !== brk.id) } : d)),
      })));
    } catch (e: any) {
      alert(e?.message || 'No se pudo eliminar el receso');
    } finally {
      setSaving(null);
    }
  };

  const onRenameShift = async (shift: ScheduleShift, name: string) => {
    if (name === shift.name) return;
    setSaving(shift.id);
    try {
      const updated = await scheduleService.updateShift(shift.id, { name });
      setShifts((prev) => prev.map((s) => (s.id === shift.id ? { ...s, ...updated } : s)));
    } catch (e: any) {
      alert(e?.message || 'No se pudo renombrar el turno');
    } finally {
      setSaving(null);
    }
  };

  const onDeleteShift = async (shift: ScheduleShift) => {
    if (shift.preset) { alert('Un turno preset no se puede eliminar'); return; }
    if (!confirm(`¿Eliminar el turno "${shift.name}"?`)) return;
    setSaving(shift.id);
    try {
      await scheduleService.deleteShift(shift.id);
      setShifts((prev) => prev.filter((s) => s.id !== shift.id));
    } catch (e: any) {
      alert(e?.message || 'No se pudo eliminar el turno');
    } finally {
      setSaving(null);
    }
  };

  const onAddShift = async () => {
    const name = prompt('Nombre del nuevo turno (ej. NOCTURNO):')?.trim().toUpperCase();
    if (!name) return;
    setSaving('new');
    try {
      const template = shifts[0];
      const days = DAY_ORDER.map((dow) => ({
        dayOfWeek: dow,
        enabled: dow <= 4, // L-V por default
        startTime: '08:00',
        endTime: '15:00',
        breaks: [] as Array<Omit<ScheduleBreak, 'id' | 'dayId' | 'sortOrder'>>,
      }));
      const created = await scheduleService.createShift({ name, days });
      setShifts((prev) => [...prev, created]);
    } catch (e: any) {
      alert(e?.message || 'No se pudo crear el turno');
    } finally {
      setSaving(null);
    }
  };

  if (loading) return <div className="text-white/60 text-sm">Cargando horarios…</div>;
  if (error) return <div className="text-red-400 text-sm">{error}</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-white font-black uppercase tracking-tight">Horarios por Turno</h3>
        {!readOnly && (
          <button
            onClick={onAddShift}
            disabled={saving === 'new'}
            className="px-4 py-2 rounded-xl bg-[#DEFF9A]/10 border border-[#DEFF9A]/30 text-[#DEFF9A] text-xs font-black uppercase disabled:opacity-40"
          >
            {saving === 'new' ? 'Creando…' : '+ Agregar turno'}
          </button>
        )}
      </div>

      {shifts.map((shift) => (
        <div key={shift.id} className="rounded-2xl border border-white/10 bg-white/[0.02] p-4">
          <div className="flex items-center gap-3 mb-4">
            <input
              defaultValue={shift.name}
              readOnly={readOnly}
              onBlur={(e) => { if (!readOnly) onRenameShift(shift, e.target.value.trim().toUpperCase()); }}
              className="bg-transparent border-b border-white/20 text-white font-black uppercase text-sm px-1 focus:outline-none focus:border-[#DEFF9A]"
            />
            {shift.preset && <span className="text-[10px] text-white/40 uppercase">preset</span>}
            {!readOnly && !shift.preset && (
              <button onClick={() => onDeleteShift(shift)} disabled={saving === shift.id} className="text-red-400 text-xs disabled:opacity-40">✕</button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {[...shift.days].sort((a, b) => a.dayOfWeek - b.dayOfWeek).map((day) => (
              <div key={day.id} className="rounded-xl border border-white/10 p-3">
                <div className="flex items-center gap-2 mb-2">
                  <input
                    type="checkbox"
                    checked={day.enabled}
                    onChange={(e) => { if (!readOnly) onDayField(day, { enabled: e.target.checked }); }}
                    disabled={readOnly || saving === day.id}
                  />
                  <span className="text-white text-xs font-black uppercase">{DAY_LABELS[day.dayOfWeek]}</span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="time"
                    value={day.startTime}
                    onChange={(e) => { if (!readOnly) onDayField(day, { startTime: e.target.value }); }}
                    disabled={readOnly || saving === day.id || !day.enabled}
                    className="bg-black/40 border border-white/10 rounded-lg px-2 py-1 text-white text-xs disabled:opacity-50"
                  />
                  <span className="text-white/40 text-xs">→</span>
                  <input
                    type="time"
                    value={day.endTime}
                    onChange={(e) => { if (!readOnly) onDayField(day, { endTime: e.target.value }); }}
                    disabled={readOnly || saving === day.id || !day.enabled}
                    className="bg-black/40 border border-white/10 rounded-lg px-2 py-1 text-white text-xs disabled:opacity-50"
                  />
                </div>
                <div className="mt-2 space-y-1">
                  {day.breaks.map((brk) => (
                    <div key={brk.id} className="flex items-center gap-1">
                      <span className="text-[11px] text-white/70 w-24 truncate">{brk.label}</span>
                      <input
                        type="time"
                        value={brk.startTime}
                        onChange={async (e) => {
                          // el API no tiene updateBreak; borrar+crear o dejar solo lectura en receso
                          // por ahora solo mostramos; editar receso = borrar y volver a agregar
                          void e;
                        }}
                        readOnly
                        className="bg-black/40 border border-white/10 rounded px-1 py-1 text-white text-[11px]"
                      />
                      <span className="text-white/40 text-[11px]">→</span>
                      <input
                        type="time"
                        value={brk.endTime}
                        readOnly
                        className="bg-black/40 border border-white/10 rounded px-1 py-1 text-white text-[11px]"
                      />
                      {!readOnly && (
                        <button
                          onClick={() => onDeleteBreak(day, brk)}
                          disabled={saving === day.id}
                          className="text-red-400 text-[11px] disabled:opacity-40"
                        >✕</button>
                      )}
                    </div>
                  ))}
                  {!readOnly && (
                    <button
                      onClick={() => onAddBreak(day)}
                      disabled={saving === day.id}
                      className="text-[10px] text-[#DEFF9A] uppercase font-black disabled:opacity-40"
                    >
                      + Receso
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};
