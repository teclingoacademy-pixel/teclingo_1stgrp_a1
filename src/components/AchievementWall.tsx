/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { HelpButton } from './HelpButton';
import { 
  Trophy, 
  Star, 
  Award, 
  Zap, 
  Leaf, 
  History, 
  Medal,
  Sparkles
} from 'lucide-react';
import { motion } from 'motion/react';
import { GlassCard } from './GlassCard';
import { obtenerLogrosDelAlumno } from '../services/achievementService';
import { useAppContext } from '../context/AppContext';

interface Achievement {
  id: string;
  category: 'TEACHER' | 'PLANET' | 'HISTORY' | 'STUDENT';
  title: string;
  description: string;
  value: string;
  icon: any;
  accent: 'green' | 'cyan' | 'orange' | 'purple';
  isLeader?: boolean;
  studentName?: string;
  grantedByEmail?: string;
  createdAt?: string;
}

function iconFromName(name: string) {
  if (name === 'Zap') return Zap;
  if (name === 'Star') return Star;
  if (name === 'Trophy') return Trophy;
  if (name === 'Leaf') return Leaf;
  if (name === 'Medal') return Medal;
  if (name === 'Sparkles') return Sparkles;
  if (name === 'History') return History;
  return Award;
}

export function AchievementWall() {
  const { userEmail } = useAppContext();
  const [list, setList] = useState<Achievement[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let active = true;

    const loadAchievements = async () => {
      setLoading(true);
      try {
        if (!userEmail) {
          if (active) {
            setList([]);
            setLoadError('No se pudo identificar la cuenta del alumno.');
          }
          return;
        }

        const records = await obtenerLogrosDelAlumno(userEmail);
        if (active) {
          setLoadError('');
          setList(records.map((item) => ({
            ...item,
            icon: iconFromName(item.iconName),
          })));
        }
      } catch (e) {
        console.error('[AchievementWall] Error loading:', e);
        if (active) {
          setList([]);
          setLoadError('No se pudieron cargar los logros. Intenta de nuevo más tarde.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadAchievements();
    return () => { active = false; };
  }, [userEmail]);

  const recent = list.slice(0, 3);
  const leader = list.find((item) => item.isLeader) || list[0];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="grid grid-cols-12 gap-8 pb-32 text-left"
    >
      <div className="col-span-12 lg:col-span-9 space-y-8">
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <h2 className="text-[#DEFF9A] text-[10px] font-black uppercase tracking-[0.4em] mb-2">Reconocimiento Institucional</h2>
            <h1 className="text-4xl font-black tracking-tighter text-white bevel-text uppercase tracking-tight leading-none mb-1">Muro de Logros</h1>
{/* Help */}
<HelpButton target="logros" />
            <p className="text-white/40 text-[10px] font-bold uppercase tracking-widest leading-relaxed">Cada hito es una medalla digital 3D grabada en tu perfil.</p>
          </div>
          
          <div className="flex items-center gap-6 p-6 rounded-[2rem] bg-white/5 border border-white/10">
             <div className="text-right">
                <p className="text-white/20 text-[8px] font-black uppercase tracking-widest mb-1">Total Impacto</p>
                <div className="flex items-baseline gap-2">
                   <p className="text-3xl font-black text-[#DEFF9A] leading-none">{list.length}</p>
                   <p className="text-[10px] font-black text-white/40 uppercase tracking-widest">Alcanzados</p>
                </div>
             </div>
             <Trophy size={40} className="text-[#F59E0B] shadow-[0_0_30px_#F59E0B] opacity-50" />
          </div>
        </header>

        {loading ? (
          <div className="py-24 text-center rounded-[2.5rem] border border-dashed border-white/10 bg-white/[0.01]">
            <p className="text-white/40 text-xs font-bold uppercase tracking-widest">Cargando logros desde PostgreSQL...</p>
          </div>
        ) : loadError ? (
          <div className="py-24 text-center rounded-[2.5rem] border border-dashed border-red-400/20 bg-red-400/[0.03]">
            <p className="text-red-200/70 text-xs font-bold uppercase tracking-widest">{loadError}</p>
          </div>
        ) : list.length === 0 ? (
          <div className="py-24 text-center rounded-[2.5rem] border border-dashed border-white/10 bg-white/[0.01]">
            <p className="text-white/40 text-xs font-bold uppercase tracking-widest">No hay medallas asignadas actualmente</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {list.map((item) => (
              <motion.div
                key={item.id}
                whileHover={{ y: -5 }}
                className={`relative group rounded-[2.5rem] p-8 border overflow-hidden transition-all duration-500 ${
                  item.isLeader 
                    ? 'bg-gradient-to-br from-white/[0.08] to-white/0 border-[#DEFF9A]/30 shadow-[0_20px_50px_rgba(222,255,154,0.05)]' 
                    : 'bg-white/[0.02] border-white/10'
                }`}
              >
                {item.isLeader && (
                  <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-[#DEFF9A]/5 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000 ease-in-out" />
                )}
                
                <div className="relative z-10">
                  <div className="flex justify-between items-start mb-8">
                    <div className={`p-4 rounded-2xl ${item.accent === 'green' ? 'bg-[#4ADE80]/10 text-[#4ADE80]' : item.accent === 'cyan' ? 'bg-[#22D3EE]/10 text-[#22D3EE]' : item.accent === 'orange' ? 'bg-[#F59E0B]/10 text-[#F59E0B]' : 'bg-purple-500/10 text-purple-400'}`}>
                      {item.icon ? <item.icon size={32} /> : <Award size={32} />}
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em] mb-1">Métrica</p>
                      <p className={`text-xl font-black ${item.accent === 'green' ? 'text-[#DEFF9A]' : item.accent === 'cyan' ? 'text-[#22D3EE]' : item.accent === 'orange' ? 'text-[#F59E0B]' : 'text-purple-400'} bevel-text`}>
                        {item.value || 'LOGRO'}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-[#DEFF9A]/10 text-[#DEFF9A] text-[8px] font-mono leading-none tracking-wider uppercase font-black">
                        {item.studentName || 'TECLINGO'}
                      </span>
                      {item.createdAt && (
                        <span className="text-white/20 text-[8px] font-bold uppercase">{item.createdAt}</span>
                      )}
                    </div>
                    <h3 className="text-xl font-bold text-white tracking-tight uppercase">{item.title}</h3>
                    <p className="text-white/40 text-xs font-medium leading-relaxed">{item.description}</p>
                  </div>

                  <div className="mt-8 pt-6 border-t border-white/5 flex items-center justify-between gap-3">
                    <span className="text-[8px] font-black uppercase tracking-widest text-white/30 truncate">
                      Otorgado por {item.grantedByEmail || 'TECLINGO'}
                    </span>
                    <span className="text-[8px] font-black uppercase tracking-widest text-white/20 shrink-0">
                      {item.category}
                    </span>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      <div className="col-span-12 lg:col-span-3 space-y-8">
        <GlassCard title="Últimos Logros" icon={Sparkles} accent="green">
          <div className="space-y-6">
            {loading ? (
              <p className="py-8 text-center text-[9px] font-black uppercase tracking-widest text-white/30">Cargando...</p>
            ) : loadError ? (
              <p className="py-8 text-center text-[9px] font-black uppercase tracking-widest text-red-200/60">No se pudieron cargar los logros</p>
            ) : recent.length === 0 ? (
              <p className="py-8 text-center text-[9px] font-black uppercase tracking-widest text-white/30">Aún no hay logros recientes</p>
            ) : (
              recent.map((log) => (
                <motion.div
                  key={log.id}
                  initial={{ x: 20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  className="relative p-4 rounded-2xl bg-white/[0.02] border border-white/5 group hover:border-[#DEFF9A]/20 transition-all overflow-hidden"
                >
                  <div className="flex items-center justify-between mb-2 gap-2">
                     <span className="text-[10px] font-black text-[#DEFF9A] uppercase tracking-[0.1em] truncate">{log.studentName || 'TECLINGO'}</span>
                     <span className="text-[8px] font-bold text-white/20 uppercase tracking-widest shrink-0">{log.createdAt}</span>
                  </div>
                  <p className="text-[11px] text-white/60 font-medium leading-snug">{log.title}</p>
                  <div className="absolute inset-0 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity">
                     <div className="absolute top-0 left-1/4 w-1 h-1 bg-[#DEFF9A] rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                     <div className="absolute top-2 left-3/4 w-1 h-1 bg-[#22D3EE] rounded-full animate-bounce" style={{ animationDelay: '0.3s' }} />
                     <div className="absolute bottom-4 left-1/2 w-1 h-1 bg-[#F59E0B] rounded-full animate-bounce" style={{ animationDelay: '0.5s' }} />
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </GlassCard>

        {leader && (
          <div className="p-8 rounded-3xl bg-gradient-to-br from-[#DEFF9A]/20 to-transparent border border-[#DEFF9A]/20 text-center space-y-4">
             <div className="w-16 h-16 rounded-full bg-[#DEFF9A] shadow-[0_0_30px_#DEFF9A80] mx-auto flex items-center justify-center text-[#061a1a]">
                <Trophy size={32} />
             </div>
             <h4 className="text-white text-lg font-black uppercase tracking-tighter">{leader.isLeader ? 'Reconocimiento Destacado' : 'Último Reconocimiento'}</h4>
             <p className="text-white/60 text-[10px] font-bold uppercase tracking-widest">{leader.title}</p>
             <p className="text-[10px] text-[#DEFF9A] font-black uppercase tracking-widest">{leader.value || 'LOGRO'}</p>
          </div>
        )}
      </div>
    </motion.div>
  );
}
