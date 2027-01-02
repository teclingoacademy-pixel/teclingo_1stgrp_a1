/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import type { ChangeEvent } from 'react';
import { HelpButton } from './HelpButton';
import { 
  FileText, 
  Send, 
  Download, 
  User, 
  Calendar as CalendarIcon, 
  Tag, 
  Type,
  CheckCircle2,
  Lock,
  Stamp,
  Users as UsersIcon,
  Image as ImageIcon,
  Upload,
  Trash2
} from 'lucide-react';
import { motion } from 'motion/react';
import { GlassCard } from './GlassCard';
import { useAppContext } from '../context/AppContext';
import { guardarDirectorProfile, obtenerPerfilCompleto, uploadAvatar } from '../services/identityService';

interface FolioData {
  id: string;
  recipientIds: string[];
  recipient: string;
  date: string;
  title: string;
  subject: string;
  body: string;
}

type TeacherOption = { email: string; name: string };

export function FolioConstructor() {
  const { addFolio, userEmail, userName, institutionName, institutionLogo } = useAppContext();
  const [teachers, setTeachers] = useState<TeacherOption[]>([]);
  const [inst, setInst] = useState({ name: '', logo: '', slogan: '', address: '', directorName: '' });
  const [secondaryLogo, setSecondaryLogo] = useState('');
  const [logoAction, setLogoAction] = useState<'primary' | 'secondary' | null>(null);
  
  const [data, setData] = useState<FolioData>({
    id: `TEC-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
    recipientIds: [],
    recipient: '',
    date: new Date().toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' }),
    title: '',
    subject: '',
    body: '',
  });

  const [isProcessing, setIsProcessing] = useState<'NONE' | 'PDF' | 'SEND'>('NONE');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    const loadTeachers = async () => {
      try {
        const base = (import.meta.env.VITE_API_URL as string | undefined)?.trim() || 'http://localhost:3000';
        const res = await fetch(`${base}/api/users-list?filtro=DOCENTE`);
        const json = await res.json();
        if (json?.ok && Array.isArray(json.usuarios)) {
          setTeachers(json.usuarios.map((u: any) => ({ email: u.email, name: u.nombre || u.email })));
        }
      } catch { /* noop */ }
    };
    loadTeachers();
  }, []);

  useEffect(() => {
    const loadInstitution = async () => {
      if (!userEmail) return;
      try {
        const perfil = await obtenerPerfilCompleto({ email: userEmail, rol: 'DIRECTOR' });
        const p: any = perfil || {};
        setInst({
          name: p.institution_name || institutionName || '',
          logo: p.institution_logo || institutionLogo || '',
          slogan: p.slogan || '',
          address: p.address || '',
          directorName: p.nombre || userName || '',
        });
      } catch {
        setInst({ name: institutionName || '', logo: institutionLogo || '', slogan: '', address: '', directorName: userName || '' });
      }
    };
    loadInstitution();
  }, [userEmail, institutionName, institutionLogo, userName]);

  useEffect(() => {
    if (!userEmail) {
      setSecondaryLogo('');
      return;
    }

    setSecondaryLogo(localStorage.getItem(`teclingo_folio_secondary_logo:${userEmail.toLowerCase()}`) || '');
  }, [userEmail]);

  const handleLogoUpload = async (slot: 'primary' | 'secondary', event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!userEmail) {
      setFeedback({ type: 'err', text: 'No se encontró la sesión del director.' });
      return;
    }
    if (!file.type.startsWith('image/')) {
      setFeedback({ type: 'err', text: 'Selecciona un archivo de imagen.' });
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setFeedback({ type: 'err', text: 'El logo no debe exceder 2 MB.' });
      return;
    }

    setLogoAction(slot);
    setFeedback(null);
    try {
      const imageBase64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') resolve(reader.result);
          else reject(new Error('No se pudo leer la imagen.'));
        };
        reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
        reader.readAsDataURL(file);
      });
      const upload = await uploadAvatar(userEmail, imageBase64, file.name, file.type, 'logos');
      if (!upload.ok || !upload.fileUrl) {
        throw new Error(upload.error || 'No se pudo subir el logo.');
      }
      const imageUrl = upload.fileUrl;

      if (slot === 'primary') {
        const saved = await guardarDirectorProfile(userEmail, { institutionLogo: imageUrl });
        if (!saved.ok) throw new Error(saved.error || 'No se pudo guardar el logo institucional.');
        setInst(current => ({ ...current, logo: imageUrl }));
      } else {
        localStorage.setItem(`teclingo_folio_secondary_logo:${userEmail.toLowerCase()}`, imageUrl);
        setSecondaryLogo(imageUrl);
      }
      setFeedback({ type: 'ok', text: 'Logo actualizado.' });
    } catch (error) {
      console.error('[FolioConstructor] Error al actualizar logo:', error);
      setFeedback({
        type: 'err',
        text: error instanceof Error ? error.message : 'No se pudo actualizar el logo.',
      });
    } finally {
      setLogoAction(null);
    }
  };

  const handleLogoRemove = async (slot: 'primary' | 'secondary') => {
    if (!userEmail) {
      setFeedback({ type: 'err', text: 'No se encontró la sesión del director.' });
      return;
    }

    setLogoAction(slot);
    setFeedback(null);
    try {
      if (slot === 'primary') {
        const saved = await guardarDirectorProfile(userEmail, { institutionLogo: '' });
        if (!saved.ok) throw new Error(saved.error || 'No se pudo quitar el logo institucional.');
        setInst(current => ({ ...current, logo: '' }));
      } else {
        localStorage.removeItem(`teclingo_folio_secondary_logo:${userEmail.toLowerCase()}`);
        setSecondaryLogo('');
      }
      setFeedback({ type: 'ok', text: 'Logo quitado.' });
    } catch (error) {
      console.error('[FolioConstructor] Error al quitar logo:', error);
      setFeedback({
        type: 'err',
        text: error instanceof Error ? error.message : 'No se pudo quitar el logo.',
      });
    } finally {
      setLogoAction(null);
    }
  };

  const handleAction = (type: 'PDF' | 'SEND') => {
    if (type === 'SEND') {
      if (!data.title.trim() || !data.subject.trim() || !data.body.trim()) {
        setFeedback({ type: 'err', text: 'Completa título, asunto y cuerpo.' });
        return;
      }
      if (data.recipientIds.length === 0) {
        setFeedback({ type: 'err', text: 'Selecciona al menos un docente destinatario.' });
        return;
      }
    }
    setIsProcessing(type);
    setFeedback(null);
    
    if (type === 'SEND') {
      const newFolio = {
        id: data.id,
        title: data.title.trim(),
        subject: data.subject.trim(),
        content: data.body.trim(),
        date: data.date,
        senderName: userName || 'Dirección',
        senderEmail: userEmail,
        assignedToIds: data.recipientIds,
        signatures: [],
        evidence: [],
        status: 'PENDING' as const
      };
      
      setTimeout(() => {
        addFolio(newFolio);
        setIsProcessing('NONE');
        setFeedback({ type: 'ok', text: `Folio ${data.id} enviado a ${data.recipientIds.length} docente(s).` });
        setData({
          id: `TEC-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
          recipientIds: [],
          recipient: '',
          date: new Date().toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' }),
          title: '',
          subject: '',
          body: '',
        });
      }, 600);
    } else {
      window.print();
      setTimeout(() => setIsProcessing('NONE'), 400);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="grid grid-cols-12 gap-8 pb-24"
    >
      {/* Columna Izquierda: Panel de Control (40%) */}
      <div className="col-span-12 lg:col-span-5 space-y-6">
        <header className="mb-6">
          <h2 className="text-[#DEFF9A] text-[10px] font-bold uppercase tracking-[0.4em] mb-2">Constructor de Documentos</h2>
          <h1 className="text-3xl font-bold tracking-tight text-white bevel-text uppercase underline decoration-[#DEFF9A]/20">Oficios Oficiales</h1>
{/* Help */}
<HelpButton target="folios" />
        </header>

        <div className="space-y-4">
          <GlassCard title="Control de Datos Variables" icon={Type} accent="green">
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[9px] font-bold text-white/30 uppercase tracking-widest ml-1">Folio Único</label>
                  <div className="relative">
                    <Lock size={12} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20" />
                    <input 
                      disabled
                      value={data.id}
                      readOnly
                      className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 pl-10 pr-4 text-xs text-white/40 font-mono focus:outline-none"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[9px] font-bold text-white/30 uppercase tracking-widest ml-1">Fecha Emisión</label>
                  <div className="relative">
                    <CalendarIcon size={12} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#DEFF9A]" />
                    <input 
                      type="text"
                      value={data.date}
                      onChange={(e) => setData({...data, date: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 pl-10 pr-4 text-xs text-white focus:outline-none focus:border-[#DEFF9A]/40 transition-colors"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[9px] font-bold text-white/30 uppercase tracking-widest ml-1">Docente(s) destinatarios (firma requerida)</label>
                <div className="relative">
                  <UsersIcon size={12} className="absolute left-4 top-3 text-[#DEFF9A]" />
                  <select
                    multiple
                    value={data.recipientIds}
                    onChange={(e) => {
                      const ids = Array.from(e.target.selectedOptions).map(o => o.value);
                      const names = teachers.filter(t => ids.includes(t.email)).map(t => t.name);
                      setData({ ...data, recipientIds: ids, recipient: names.join(', ') });
                    }}
                    className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 pl-10 pr-4 text-xs text-white focus:outline-none focus:border-[#DEFF9A]/40 transition-colors min-h-[96px]"
                  >
                    {teachers.length === 0 && <option value="" disabled>Cargando docentes...</option>}
                    {teachers.map(t => (
                      <option key={t.email} value={t.email} className="bg-[#061a1a]">{t.name} ({t.email})</option>
                    ))}
                  </select>
                </div>
                <p className="text-[8px] text-white/30 ml-1">Ctrl/Cmd + clic para selección múltiple. Se enviará para firma a cada docente.</p>
                {data.recipientIds.length > 0 && (
                  <p className="text-[9px] text-[#DEFF9A]/70 ml-1">Seleccionados: {data.recipientIds.length}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-[9px] font-bold text-white/30 uppercase tracking-widest ml-1">Título del documento</label>
                <div className="relative">
                  <FileText size={12} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#DEFF9A]" />
                  <input 
                    type="text"
                    value={data.title}
                    onChange={(e) => setData({...data, title: e.target.value})}
                    placeholder="Ej. Circular de evaluación"
                    className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 pl-10 pr-4 text-xs text-white focus:outline-none focus:border-[#DEFF9A]/40 transition-colors font-bold"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[9px] font-bold text-white/30 uppercase tracking-widest ml-1">Asunto</label>
                <div className="relative">
                  <Tag size={12} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#DEFF9A]" />
                  <input 
                    type="text"
                    value={data.subject}
                    onChange={(e) => setData({...data, subject: e.target.value})}
                    placeholder="Resumen corto del documento"
                    className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 pl-10 pr-4 text-xs text-white focus:outline-none focus:border-[#DEFF9A]/40 transition-colors font-bold"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[9px] font-bold text-white/30 uppercase tracking-widest ml-1">Cuerpo del Oficio</label>
                <textarea 
                  value={data.body}
                  onChange={(e) => setData({...data, body: e.target.value})}
                  rows={6}
                  className="w-full bg-white/5 border border-white/10 rounded-xl p-4 text-xs text-white/80 focus:outline-none focus:border-[#DEFF9A]/40 transition-colors leading-relaxed resize-none"
                />
              </div>
            </div>
          </GlassCard>

          <GlassCard title="Logos del oficio" icon={ImageIcon} accent="green">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {([
                { slot: 'primary', label: 'Logo izquierdo', image: inst.logo },
                { slot: 'secondary', label: 'Logo derecho', image: secondaryLogo },
              ] as const).map(({ slot, label, image }) => (
                <div key={slot} className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                  <div className="mb-3 flex h-20 items-center justify-center rounded-lg bg-white/5">
                    {image
                      ? <img src={image} alt={label} className="max-h-full max-w-full object-contain p-2" />
                      : <span className="text-[9px] font-bold uppercase tracking-widest text-white/30">Sin imagen</span>}
                  </div>
                  <p className="mb-3 text-[9px] font-bold uppercase tracking-widest text-white/60">{label}</p>
                  <div className="flex gap-2">
                    <label className={`flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 py-2 text-[9px] font-bold uppercase tracking-wider transition-colors ${
                      logoAction === slot
                        ? 'cursor-wait border-white/10 text-white/30'
                        : 'border-[#DEFF9A]/20 bg-[#DEFF9A]/5 text-[#DEFF9A] hover:bg-[#DEFF9A]/10'
                    }`}>
                      <Upload size={12} />
                      {logoAction === slot ? 'Subiendo...' : 'Cambiar'}
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        disabled={logoAction !== null}
                        onChange={(event) => void handleLogoUpload(slot, event)}
                      />
                    </label>
                    <button
                      type="button"
                      disabled={!image || logoAction !== null}
                      onClick={() => void handleLogoRemove(slot)}
                      aria-label={`Quitar ${label.toLowerCase()}`}
                      className="rounded-lg border border-white/10 px-3 py-2 text-white/50 transition-colors hover:border-red-400/30 hover:text-red-300 disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[8px] text-white/30">Imágenes de hasta 2 MB. El logo derecho se guarda en este navegador.</p>
          </GlassCard>

          {feedback && (
            <div className={`px-4 py-3 rounded-xl border text-[10px] font-bold uppercase tracking-widest ${feedback.type === 'ok' ? 'bg-[#DEFF9A]/10 border-[#DEFF9A]/30 text-[#DEFF9A]' : 'bg-red-500/10 border-red-500/30 text-red-300'}`}>
              {feedback.text}
            </div>
          )}

          <div className="flex gap-4">
             <button 
              onClick={() => handleAction('PDF')}
              className="flex-1 bg-white/5 border border-white/10 hover:border-white/20 text-white rounded-2xl py-4 flex items-center justify-center gap-3 transition-all relative overflow-hidden group"
             >
                <Download size={18} className="text-white/40 group-hover:text-white transition-colors" />
                <span className="text-[10px] font-black uppercase tracking-widest">Generar PDF</span>
                {isProcessing === 'PDF' && (
                  <motion.div 
                    layoutId="processing" 
                    className="absolute inset-0 bg-[#DEFF9A] flex items-center justify-center text-[#061a1a]"
                  >
                    <CheckCircle2 size={20} className="animate-pulse" />
                  </motion.div>
                )}
             </button>
             <button 
              onClick={() => handleAction('SEND')}
              className="flex-1 bg-[#DEFF9A] text-[#061a1a] rounded-2xl py-4 flex items-center justify-center gap-3 hover:shadow-[0_0_30px_#DEFF9A50] transition-all relative overflow-hidden group"
             >
                <Send size={18} />
                <span className="text-[10px] font-black uppercase tracking-widest">Enviar y Notificar</span>
                {isProcessing === 'SEND' && (
                  <motion.div 
                    layoutId="processing" 
                    className="absolute inset-0 bg-white flex items-center justify-center text-[#061a1a]"
                  >
                    <CheckCircle2 size={20} className="animate-bounce" />
                  </motion.div>
                )}
             </button>
          </div>
        </div>
      </div>

      {/* Columna Derecha: Live Preview (60%) */}
      <div className="col-span-12 lg:col-span-7">
        <div className="sticky top-12">
          <div className="flex items-center justify-between mb-4 px-4">
            <span className="text-white/20 text-[10px] font-bold uppercase tracking-[0.4em]">Vista Previa Real-Time (A4 Format)</span>
            <div className="flex gap-2">
              <div className="w-2 h-2 rounded-full bg-[#DEFF9A]" />
              <div className="w-2 h-2 rounded-full bg-white/10" />
            </div>
          </div>

          <div className="aspect-[1/1.414] w-full bg-white neo-glass !bg-white/95 !border-none rounded-none shadow-2xl overflow-hidden p-12 text-black relative origin-top transform scale-[1.0] lg:scale-[1.0]">
            {/* Encabezado institucional (datos de Configuración > Institución) */}
            <div className="flex justify-between items-start mb-12 border-b-2 border-black/5 pb-8 gap-4">
              <div className="w-24 h-16 bg-black/5 rounded-sm flex items-center justify-center overflow-hidden">
                {inst.logo ? <img src={inst.logo} alt="Logo" className="w-full h-full object-contain p-1" /> : <span className="text-[10px] font-black text-black/20 italic">LOGO</span>}
              </div>
              <div className="text-center flex-1">
                 <h4 className="text-[9px] font-black tracking-tighter text-black/40 mb-1 uppercase">{inst.address || 'Dirección institucional'}</h4>
                 <h3 className="text-[11px] font-black tracking-tight leading-tight uppercase max-w-[320px] mx-auto">{inst.name || institutionName || 'Nombre de la institución'}</h3>
                 {inst.slogan ? <p className="text-[8px] text-black/40 mt-1 italic">{inst.slogan}</p> : null}
              </div>
              <div className="w-24 h-16 bg-black/5 rounded-sm flex items-center justify-center overflow-hidden text-[10px] font-black text-black/25 italic text-center px-1">
                {secondaryLogo
                  ? <img src={secondaryLogo} alt="Logo derecho" className="w-full h-full object-contain p-1" />
                  : 'OFICIAL'}
              </div>
            </div>

            {/* Document Content */}
            <div className="space-y-8 font-serif px-8">
              <div className="text-right space-y-1">
                <p className="text-[10px] font-bold">Oficio No. <span className="font-mono text-[#061a1a]/60">{data.id}</span></p>
                <p className="text-[10px] uppercase font-bold text-black/40">Pánuco, Ver., a {data.date}</p>
              </div>

              <div className="space-y-4">
                <div className="space-y-0.5">
                   <p className="text-[11px] font-black uppercase text-black">{data.recipient || 'DOCENTE(S) ASIGNADO(S)'}</p>
                   <p className="text-[10px] font-bold italic text-black/60">P R E S E N T E  -</p>
                </div>
                <div className="flex gap-4">
                  <span className="text-[10px] font-black uppercase shrink-0">ASUNTO:</span>
                  <span className="text-[10px] font-bold underline underline-offset-4">{data.subject.toUpperCase()}</span>
                </div>
              </div>

              <div className="py-6">
                <p className="text-[11px] leading-[1.8] text-justify whitespace-pre-wrap font-medium text-black/80">
                  {data.body}
                </p>
              </div>

              <div className="pt-12 text-center space-y-12">
                <p className="text-[11px] font-bold tracking-widest italic opacity-60">"{inst.slogan || 'Excelencia en Lenguaje, Futuro sin Papel'}"</p>
                
                <div className="flex flex-col items-center">
                   <p className="text-[10px] font-black uppercase tracking-widest mb-16">A T E N T A M E N T E</p>
                   
                   {/* Signature Space */}
                   <div className="relative flex flex-col items-center justify-center w-64">
                      <div className="absolute -top-12 opacity-80 pointer-events-none">
                         <svg width="200" height="80" viewBox="0 0 200 80">
                            <path d="M 40 60 Q 60 20 100 50 T 170 30" fill="none" stroke="#0000ff" strokeWidth="1.5" strokeLinecap="round" />
                         </svg>
                      </div>
                      <div className="w-full border-t border-black mb-2" />
                      <p className="text-[10px] font-black uppercase">{inst.directorName || userName || 'DIRECTOR(A)'}</p>
                      <p className="text-[8px] font-bold text-black/40 uppercase tracking-widest">Director(a) / Titular Institucional</p>
                   </div>
                </div>
              </div>
            </div>

            {/* Validation Footers */}
            <div className="absolute bottom-12 left-12 right-12 flex justify-between items-end grayscale opacity-20">
               <div className="flex flex-col gap-1 text-[7px] font-bold uppercase">
                  <span>C.c.p. Expediente</span>
                  <span>C.c.p. Archivo</span>
                  <span>C.c.p. Dirección General</span>
               </div>
               <div className="flex gap-8">
                  <Stamp size={48} strokeWidth={1} />
                  <div className="w-16 h-16 rounded-full border-2 border-black flex items-center justify-center border-dashed">
                     <span className="text-[8px] font-black rotate-[-15deg]">VALIDADO</span>
                  </div>
               </div>
            </div>

            {/* AI Watermark Seal */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-[0.03] rotate-[-30deg]">
              <span className="text-[120px] font-black tracking-[0.2em] font-mono select-none">TECNOLINGO</span>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
