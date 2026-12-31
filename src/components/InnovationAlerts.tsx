/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { MessageSquare, Bell, Zap, User } from 'lucide-react';
import { GlassCard } from './GlassCard';
import { apiUrl } from '../services/apiConfig';

interface DirectorAlert {
  student: string;
  email: string;
  group?: string;
  risk: 'High' | 'Medium';
  riskStatus: string;
  reason: string;
}

export function InnovationAlerts() {
  const [alerts, setAlerts] = useState<DirectorAlert[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadAlerts = async () => {
      const email = localStorage.getItem('teclingo_user_email') || '';
      if (!email) { setLoading(false); return; }
      try {
        const resp = await fetch(`${apiUrl('/api/director/alerts')}?email=${encodeURIComponent(email)}`);
        const json = await resp.json();
        if (json?.ok && Array.isArray(json.data)) {
          setAlerts(json.data);
        }
      } catch (err) {
        console.warn('[InnovationAlerts] Error loading alerts:', err);
      } finally {
        setLoading(false);
      }
    };
    loadAlerts();
  }, []);

  return (
    <div className="space-y-6">
      <GlassCard title="The Bridge" icon={MessageSquare} accent="cyan" delay={0.4}>
        <div className="space-y-4">
          <div className="flex gap-3">
             <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center text-[10px] font-bold text-white/40">AI</div>
             <div className="flex-1 p-3 rounded-2xl bg-white/5 border border-white/10">
               <p className="text-white/80 text-[10px] leading-relaxed">System integration complete. Pánuco Link established.</p>
             </div>
          </div>
          <div className="flex gap-3 flex-row-reverse">
             <div className="w-8 h-8 rounded-full bg-[#DEFF9A] flex items-center justify-center text-[10px] font-bold text-black">DR</div>
             <div className="flex-1 p-3 rounded-2xl bg-[#DEFF9A]/10 border border-[#DEFF9A]/20">
               <p className="text-[#DEFF9A] text-[10px] leading-relaxed">Proceed with Group A1-104 roleplay activation.</p>
             </div>
          </div>
        </div>
      </GlassCard>

      <GlassCard title="Alertas Tempranas" icon={Bell} accent="orange" delay={0.45}>
        <div className="space-y-3">
          {loading && (
            <p className="text-white/40 text-[10px] text-center py-4">Cargando alertas…</p>
          )}
          {!loading && alerts.length === 0 && (
            <p className="text-white/40 text-[10px] text-center py-4">Sin alertas tempranas.</p>
          )}
          {!loading && alerts.map((alert, idx) => (
            <div key={idx} className="p-3 rounded-2xl bg-white/[0.02] border border-white/5 flex items-center gap-3">
              <div className={`w-1 h-8 rounded-full ${alert.risk === 'High' ? 'bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)]' : 'bg-[#F59E0B]'}`} />
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className="text-white text-xs font-bold">{alert.student}</span>
                  <span className={`text-[8px] font-bold uppercase ${alert.risk === 'High' ? 'text-red-500' : 'text-[#F59E0B]'}`}>{alert.risk} Risk</span>
                </div>
                <p className="text-white/40 text-[9px] uppercase tracking-tighter mt-1">{alert.reason}</p>
              </div>
            </div>
          ))}
        </div>
      </GlassCard>
    </div>
  );
}
