import { useEffect, useState } from 'react';
import { AlertCircle, ArrowRight, Globe, KeyRound } from 'lucide-react';
import { motion } from 'motion/react';
import { redeemPass, validatePass, type PassPreview } from '../services/passService';
import { setSessionToken } from '../services/apiSession';

interface Props {
  initialCode?: string | null;
  reason?: string | null;
  onSuccess: (role: string, email: string) => void;
}

export function PassRenewalScreen({ initialCode, reason, onSuccess }: Props) {
  const [code, setCode] = useState(initialCode || '');
  const [email, setEmail] = useState(localStorage.getItem('teclingo_user_email') || '');
  const [name, setName] = useState(localStorage.getItem('teclingo_user_name') || '');
  const [preview, setPreview] = useState<PassPreview | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!initialCode) return;
    validatePass(initialCode)
      .then(setPreview)
      .catch((err: Error) => setError(err.message));
  }, [initialCode]);

  const checkCode = async () => {
    setError('');
    setPreview(null);
    if (!code.trim()) return;
    try {
      setPreview(await validatePass(code.trim().toUpperCase()));
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleRedeem = async () => {
    if (!code.trim() || !email.trim()) {
      setError('Ingresa el código y tu correo electrónico.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await redeemPass(code.trim().toUpperCase(), email.trim(), name);
      setSessionToken(res.token);
      localStorage.setItem('tecnolingo_session', res.perfil.rolUi);
      localStorage.setItem('teclingo_user_email', res.perfil.email);
      localStorage.setItem('teclingo_user_name', res.perfil.name || name);
      localStorage.setItem('teclingo_is_pass_user', 'true');
      localStorage.removeItem('teclingo_pass_expired');
      onSuccess(res.perfil.rolUi, res.perfil.email);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[300] bg-[#061a1a] flex items-center justify-center p-5 overflow-y-auto custom-scrollbar">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-xl neo-glass rounded-[2.5rem] border border-[#DEFF9A]/20 p-7 md:p-10 space-y-7"
      >
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#DEFF9A]/10 border border-[#DEFF9A]/20 flex items-center justify-center text-[#DEFF9A]">
            <KeyRound size={26} />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-black uppercase italic tracking-tighter text-white">
              ACCESO <span className="text-[#DEFF9A]">TEMPORAL</span>
            </h1>
            <p className="text-[9px] font-black uppercase tracking-[0.25em] text-white/40">Teclingo Pass</p>
          </div>
        </div>

        {reason && (
          <div className="rounded-2xl border border-orange-400/20 bg-orange-400/10 px-4 py-3 text-[10px] font-bold text-orange-200">
            {reason}
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label className="text-[9px] font-black uppercase tracking-widest text-white/40">Código de acceso</label>
            <div className="mt-2 flex gap-2">
              <input
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                onBlur={checkCode}
                placeholder="TL-XXXX-XXXX-XXXX"
                className="flex-1 min-w-0 rounded-2xl bg-black/40 border border-white/10 px-4 py-3 font-mono text-xs tracking-widest text-[#DEFF9A] placeholder-white/20 outline-none focus:border-[#DEFF9A]/40"
              />
              <button
                onClick={checkCode}
                className="rounded-2xl border border-white/10 px-4 text-[9px] font-black uppercase tracking-widest text-white/50 hover:text-[#DEFF9A]"
              >
                Verificar
              </button>
            </div>
          </div>
          <div>
            <label className="text-[9px] font-black uppercase tracking-widest text-white/40">Correo electrónico</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tu@correo.com"
              className="mt-2 w-full rounded-2xl bg-black/40 border border-white/10 px-4 py-3 text-xs font-bold text-white placeholder-white/20 outline-none focus:border-[#DEFF9A]/40"
            />
          </div>
          {!localStorage.getItem('teclingo_user_email') && (
            <div>
              <label className="text-[9px] font-black uppercase tracking-widest text-white/40">Nombre (opcional)</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-2 w-full rounded-2xl bg-black/40 border border-white/10 px-4 py-3 text-xs font-bold text-white outline-none focus:border-[#DEFF9A]/40"
              />
            </div>
          )}
        </div>

        {preview && (
          <div className="rounded-2xl border border-[#DEFF9A]/20 bg-[#DEFF9A]/5 px-4 py-3 text-[10px] font-bold text-white/70 space-y-1">
            <p>PERFIL: <span className="text-[#DEFF9A]">{preview.roleUi}</span></p>
            <p>VIGENCIA: {new Date(preview.expiresAt).toLocaleDateString('es-MX', { dateStyle: 'long' })}</p>
            <p>USOS DISPONIBLES: {preview.usesLeft}</p>
            {preview.label && <p>CAMPAÑA: {preview.label}</p>}
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2 rounded-2xl border border-red-400/20 bg-red-400/10 px-4 py-3 text-[10px] font-bold text-red-300">
            <AlertCircle size={14} /> {error}
          </div>
        )}

        <button
          onClick={handleRedeem}
          disabled={loading}
          className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[#DEFF9A] text-[#061a1a] py-4 text-[10px] font-black uppercase tracking-widest hover:scale-[1.02] transition-all disabled:opacity-50"
        >
          <Globe size={14} /> {loading ? 'Validando...' : 'Activar acceso'} <ArrowRight size={14} />
        </button>
      </motion.div>
    </div>
  );
}
