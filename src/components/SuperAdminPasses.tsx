import { useEffect, useState } from 'react';
import { HelpButton } from './HelpButton';
import QRCode from 'qrcode';
import { Ban, Check, Copy, KeyRound, Link2, Plus, RefreshCw, Shield } from 'lucide-react';
import { GlassCard } from './GlassCard';
import {
  createPass,
  extendPass,
  listPasses,
  revokePass,
  type CreatedPass,
  type PassRole,
  type PassSummary,
} from '../services/passService';

const STATUS_STYLE: Record<PassSummary['status'], string> = {
  ACTIVO: 'bg-[#DEFF9A]/10 text-[#DEFF9A] border-[#DEFF9A]/20',
  AGOTADO: 'bg-orange-400/10 text-orange-300 border-orange-400/20',
  EXPIRADO: 'bg-white/5 text-white/40 border-white/10',
  REVOCADO: 'bg-red-400/10 text-red-300 border-red-400/20',
};

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('es-MX', { dateStyle: 'medium' });
}

export function SuperAdminPasses() {
  const [passes, setPasses] = useState<PassSummary[]>([]);
  const [role, setRole] = useState<PassRole>('STUDENT');
  const [durationDays, setDurationDays] = useState(7);
  const [maxUses, setMaxUses] = useState(1);
  const [label, setLabel] = useState('');
  const [created, setCreated] = useState<CreatedPass | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const load = () => {
    listPasses()
      .then((res) => setPasses(res.data || []))
      .catch((err: Error) => setError(err.message));
  };

  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (!created) { setQr(null); return; }
    const link = created.link.startsWith('http') ? created.link : `${window.location.origin}/${created.link.replace(/^\//, '')}`;
    QRCode.toDataURL(link, { width: 220, margin: 1, color: { dark: '#061a1aff', light: '#ffffffff' } })
      .then(setQr)
      .catch(() => setQr(null));
  }, [created]);

  const copy = async (value: string, key: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      setTimeout(() => setCopied(null), 1600);
    } catch {
      setError('No se pudo copiar. Selecciona el texto manualmente.');
    }
  };

  const handleCreate = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await createPass({ role, durationDays, maxUses, label });
      setCreated(res.pass);
      load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleRevoke = async (id: string) => {
    try {
      await revokePass(id);
      load();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleExtend = async (id: string) => {
    try {
      await extendPass(id, 7);
      load();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div className="space-y-6 md:space-y-8">
      <header>
        <h2 className="text-[#DEFF9A] text-[10px] font-black uppercase tracking-[0.4em] mb-2 md:mb-3">Solo Super Admin</h2>
        <h1 className="text-3xl md:text-5xl font-black text-white uppercase tracking-tighter italic">
          PASES DE <span className="text-[#DEFF9A]">ACCESO</span>
        </h1>
{/* Help */}
<HelpButton target="super-admin-passes" />
      </header>

      {error && (
        <div className="rounded-2xl border border-red-400/20 bg-red-400/10 px-5 py-3 text-[10px] font-black uppercase tracking-wider text-red-300">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-5">
          <GlassCard title="Emitir nuevo pase" icon={KeyRound}>
            <div className="space-y-4">
              <div>
                <label className="text-[9px] font-black uppercase tracking-widest text-white/40">Perfil que otorga</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as PassRole)}
                  className="mt-2 w-full rounded-2xl bg-black/40 border border-white/10 px-4 py-3 text-xs font-bold text-white outline-none focus:border-[#DEFF9A]/40"
                >
                  <option value="STUDENT">Alumno</option>
                  <option value="TEACHER">Docente</option>
                  <option value="ADMIN">Directivo</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[9px] font-black uppercase tracking-widest text-white/40">Días</label>
                  <input
                    type="number"
                    min={1}
                    max={365}
                    value={durationDays}
                    onChange={(e) => setDurationDays(Number(e.target.value))}
                    className="mt-2 w-full rounded-2xl bg-black/40 border border-white/10 px-4 py-3 text-xs font-bold text-white outline-none focus:border-[#DEFF9A]/40"
                  />
                </div>
                <div>
                  <label className="text-[9px] font-black uppercase tracking-widest text-white/40">Usos máximos</label>
                  <input
                    type="number"
                    min={1}
                    max={1000}
                    value={maxUses}
                    onChange={(e) => setMaxUses(Number(e.target.value))}
                    className="mt-2 w-full rounded-2xl bg-black/40 border border-white/10 px-4 py-3 text-xs font-bold text-white outline-none focus:border-[#DEFF9A]/40"
                  />
                </div>
              </div>
              <div>
                <label className="text-[9px] font-black uppercase tracking-widest text-white/40">Campaña o nota</label>
                <input
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="Ej. Promo agosto 2026"
                  className="mt-2 w-full rounded-2xl bg-black/40 border border-white/10 px-4 py-3 text-xs font-bold text-white placeholder-white/20 outline-none focus:border-[#DEFF9A]/40"
                />
              </div>
              <button
                onClick={handleCreate}
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[#DEFF9A] text-[#061a1a] py-3.5 text-[10px] font-black uppercase tracking-widest hover:scale-[1.02] transition-all disabled:opacity-50"
              >
                <Plus size={14} /> {loading ? 'Generando...' : 'Generar código'}
              </button>
            </div>
          </GlassCard>

          {created && (
            <div className="mt-6">
              <GlassCard title="Llave generada" icon={Shield} accent="orange">
                <div className="flex flex-col sm:flex-row gap-5 items-center">
                  {qr && <img src={qr} alt="QR del pase" className="w-28 h-28 rounded-xl bg-white p-1" />}
                  <div className="flex-1 min-w-0 space-y-3">
                    <div className="rounded-2xl bg-black/50 border border-[#DEFF9A]/20 px-4 py-3 font-mono text-sm tracking-widest text-[#DEFF9A] break-all">
                      {created.code}
                    </div>
                    <button
                      onClick={() => copy(created.code, 'code')}
                      className="flex items-center gap-2 text-[9px] font-black uppercase tracking-widest text-white/60 hover:text-[#DEFF9A]"
                    >
                      {copied === 'code' ? <Check size={12} /> : <Copy size={12} />}
                      {copied === 'code' ? 'Copiado' : 'Copiar código'}
                    </button>
                    <button
                      onClick={() => copy(created.link.startsWith('http') ? created.link : `${window.location.origin}/${created.link.replace(/^\//, '')}`, 'link')}
                      className="flex items-center gap-2 text-[9px] font-black uppercase tracking-widest text-white/60 hover:text-[#DEFF9A]"
                    >
                      {copied === 'link' ? <Check size={12} /> : <Link2 size={12} />}
                      {copied === 'link' ? 'Copiado' : 'Copiar enlace'}
                    </button>
                    <p className="text-[9px] text-white/30 uppercase tracking-wider">
                      Vigente hasta {formatDate(created.expiresAt)} · {created.maxUses} uso(s)
                    </p>
                  </div>
                </div>
              </GlassCard>
            </div>
          )}
        </div>

        <div className="xl:col-span-7">
          <GlassCard title="Pases emitidos" icon={KeyRound} accent="cyan">
            <div className="overflow-x-auto custom-scrollbar">
              <table className="w-full text-left border-collapse text-[10px]">
                <thead>
                  <tr className="border-b border-white/10 text-white/30 uppercase tracking-widest">
                    <th className="py-3 pr-3">Código / campaña</th>
                    <th className="py-3 pr-3">Perfil</th>
                    <th className="py-3 pr-3">Usos</th>
                    <th className="py-3 pr-3">Vence</th>
                    <th className="py-3 pr-3">Estado</th>
                    <th className="py-3">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {passes.map((pass) => (
                    <tr key={pass.id} className="text-white/70">
                      <td className="py-3 pr-3 font-mono text-[#DEFF9A]">{pass.label || pass.id.slice(0, 8)}</td>
                      <td className="py-3 pr-3 uppercase font-black">{pass.roleUi}</td>
                      <td className="py-3 pr-3">{pass.uses}/{pass.maxUses}</td>
                      <td className="py-3 pr-3">{formatDate(pass.expiresAt)}</td>
                      <td className="py-3 pr-3">
                        <span className={`inline-block rounded-full border px-2 py-1 text-[8px] font-black uppercase tracking-wider ${STATUS_STYLE[pass.status]}`}>
                          {pass.status}
                        </span>
                      </td>
                      <td className="py-3 flex gap-2">
                        <button onClick={() => handleExtend(pass.id)} title="Extender 7 días" className="text-white/40 hover:text-[#DEFF9A]"><RefreshCw size={13} /></button>
                        <button onClick={() => handleRevoke(pass.id)} title="Revocar" className="text-white/40 hover:text-red-300"><Ban size={13} /></button>
                      </td>
                    </tr>
                  ))}
                  {passes.length === 0 && (
                    <tr><td colSpan={6} className="py-10 text-center text-white/30 uppercase tracking-widest">Sin pases emitidos</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}
