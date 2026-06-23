'use client';

import { useEffect, useState } from 'react';
import { 
  BarChart3, 
  Clock, 
  Percent, 
  Map, 
  AlertTriangle 
} from 'lucide-react';

interface Report {
  id: number;
  title: string;
  category: string;
  status: string;
  latitude: number;
  longitude: number;
  created_at: string;
  resolved_at: string | null;
}

interface RTILog {
  id: number;
  department: string;
  filed: number;
  generated_at: string;
  filed_at: string | null;
}

export default function Analytics() {
  const [reports, setReports] = useState<Report[]>([]);
  const [rtiLogs, setRtiLogs] = useState<RTILog[]>([]);
  const [avgResolutionTime, setAvgResolutionTime] = useState<string>('N/A');
  const [filingRatio, setFilingRatio] = useState<number>(0);
  const [repeatOffenders, setRepeatOffenders] = useState<{ category: string; count: number }[]>([]);

  const fetchStats = async () => {
    try {
      const reportsRes = await fetch('/api/reports');
      const reportsData = await reportsRes.json();
      if (Array.isArray(reportsData)) setReports(reportsData);

      const rtiRes = await fetch('/api/rti');
      const rtiData = await rtiRes.json();
      if (Array.isArray(rtiData)) setRtiLogs(rtiData);
    } catch (e) {
      console.error('Error fetching analytics stats:', e);
    }
  };

  useEffect(() => {
    fetchStats();
    // Refresh stats every 10 seconds for real-time monitoring
    const interval = setInterval(fetchStats, 10000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    // 1. Calculate Average Resolution Time
    const resolvedReports = reports.filter(r => r.status === 'resolved' && r.resolved_at);
    if (resolvedReports.length > 0) {
      const totalMs = resolvedReports.reduce((acc, r) => {
        const start = new Date(r.created_at).getTime();
        const end = new Date(r.resolved_at!).getTime();
        return acc + (end - start);
      }, 0);
      const avgMs = totalMs / resolvedReports.length;
      
      const minutes = Math.floor(avgMs / 60000);
      if (minutes < 60) {
        setAvgResolutionTime(`${minutes}m`);
      } else {
        const hours = Math.floor(minutes / 60);
        if (hours < 24) {
          setAvgResolutionTime(`${hours}h ${minutes % 60}m`);
        } else {
          const days = Math.floor(hours / 24);
          setAvgResolutionTime(`${days}d ${hours % 24}h`);
        }
      }
    } else {
      setAvgResolutionTime('N/A (No resolved cases)');
    }

    // 2. Calculate Generation-to-Filing Ratio
    if (rtiLogs.length > 0) {
      const filedCount = rtiLogs.filter(l => l.filed === 1).length;
      const ratio = (filedCount / rtiLogs.length) * 100;
      setFilingRatio(Math.round(ratio));
    } else {
      setFilingRatio(0);
    }

    // 3. Repeat Offender Frequency Heatmap Data
    const categoryCounts: Record<string, number> = {};
    reports.forEach(r => {
      categoryCounts[r.category] = (categoryCounts[r.category] || 0) + 1;
    });
    const offenders = Object.keys(categoryCounts)
      .map(cat => ({ category: cat, count: categoryCounts[cat] }))
      .sort((a, b) => b.count - a.count);
    setRepeatOffenders(offenders);

  }, [reports, rtiLogs]);

  const getOffenderColor = (index: number) => {
    if (index === 0) return 'bg-rose-500/20 text-rose-400 border border-rose-500/30';
    if (index === 1) return 'bg-amber-500/20 text-amber-400 border border-amber-500/30';
    return 'bg-violet-500/20 text-violet-400 border border-violet-500/30';
  };

  return (
    <div className="glass p-6 rounded-2xl space-y-6">
      <h3 className="text-lg font-bold text-white flex items-center gap-2">
        <BarChart3 className="h-5 w-5 text-violet-400" />
        Macro Ward Audit & Analytics
      </h3>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Filing Ratio Tracker */}
        <div className="glass p-4 rounded-xl flex flex-col justify-between space-y-3 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">
              RTI Filing Ratio
            </span>
            <Percent className="h-5 w-5 text-violet-400" />
          </div>
          <div>
            <div className="text-3xl font-extrabold text-white">{filingRatio}%</div>
            <p className="text-[11px] text-gray-400 mt-1">
              {rtiLogs.filter(l => l.filed === 1).length} filed out of {rtiLogs.length} generated applications
            </p>
          </div>
          {/* Filing Ratio progress bar */}
          <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden">
            <div 
              className="bg-gradient-to-r from-violet-500 to-fuchsia-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${filingRatio}%` }}
            />
          </div>
        </div>

        {/* Resolution Speed Timer */}
        <div className="glass p-4 rounded-xl flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">
              Avg Resolution Time
            </span>
            <Clock className="h-5 w-5 text-emerald-400" />
          </div>
          <div>
            <div className="text-2xl font-extrabold text-white">{avgResolutionTime}</div>
            <p className="text-[11px] text-gray-400 mt-1">
              Time from initial report drop to official &apos;resolved&apos; switch.
            </p>
          </div>
          <div className="text-[10px] text-emerald-400 flex items-center gap-1">
            <span>● Live tracking enabled</span>
          </div>
        </div>

        {/* Repeat Offender Hotspots */}
        <div className="glass p-4 rounded-xl flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">
              Department Alerts
            </span>
            <AlertTriangle className="h-5 w-5 text-rose-400 animate-pulse" />
          </div>
          <div className="space-y-2">
            {repeatOffenders.slice(0, 2).map((item, idx) => (
              <div 
                key={item.category} 
                className={`flex items-center justify-between text-xs px-2.5 py-1 rounded-lg uppercase font-bold tracking-wider ${getOffenderColor(idx)}`}
              >
                <span>{item.category}</span>
                <span>{item.count} reports</span>
              </div>
            ))}
            {repeatOffenders.length === 0 && (
              <span className="text-[11px] text-gray-500">No active complaints logged yet.</span>
            )}
          </div>
          <span className="text-[10px] text-gray-500 uppercase font-semibold">
            Primary failure indicators
          </span>
        </div>
      </div>
    </div>
  );
}
