'use client';

import { useEffect, useState } from 'react';
import { 
  FileText, 
  Calendar, 
  User, 
  Clock, 
  AlertOctagon, 
  ChevronDown, 
  ChevronUp, 
  Hourglass 
} from 'lucide-react';

interface RTILog {
  id: number;
  department: string;
  applicant_name: string;
  queries: string;
  filed: number;
  generated_at: string;
  filed_at: string | null;
}

export default function RtiTracker() {
  const [filedRtis, setFiledRtis] = useState<RTILog[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedLogId, setExpandedLogId] = useState<number | null>(null);

  const fetchFiledRtis = async () => {
    try {
      const res = await fetch('/api/rti');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          // Filter for only officially filed RTIs
          const filed = data.filter((log: RTILog) => log.filed === 1);
          setFiledRtis(filed);
        }
      }
    } catch (e) {
      console.error('Error fetching filed RTIs:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFiledRtis();
    const interval = setInterval(fetchFiledRtis, 10000); // refresh every 10s
    return () => clearInterval(interval);
  }, []);

  const calculateTimeline = (filedAtStr: string | null) => {
    if (!filedAtStr) return { daysElapsed: 0, daysLeft: 30, isOverdue: false, percentProgress: 0 };
    
    const filedDate = new Date(filedAtStr);
    const currentDate = new Date();
    
    // Calculate difference in days
    const diffTime = currentDate.getTime() - filedDate.getTime();
    const daysElapsed = Math.max(0, Math.floor(diffTime / (1000 * 60 * 60 * 24)));
    const daysLeft = 30 - daysElapsed;
    const isOverdue = daysElapsed > 30;
    const percentProgress = Math.min(100, Math.max(0, (daysElapsed / 30) * 100));

    return {
      daysElapsed,
      daysLeft: Math.abs(daysLeft),
      isOverdue,
      percentProgress
    };
  };

  const toggleExpand = (id: number) => {
    if (expandedLogId === id) {
      setExpandedLogId(null);
    } else {
      setExpandedLogId(id);
    }
  };

  if (loading) {
    return (
      <div className="glass p-6 rounded-2xl space-y-4">
        <h3 className="text-lg font-bold text-white flex items-center gap-2">
          <Clock className="h-5 w-5 text-violet-400" />
          Statutory RTI Timeline Tracker
        </h3>
        <div className="h-20 bg-white/5 animate-pulse rounded-xl" />
      </div>
    );
  }

  return (
    <div className="glass p-6 rounded-2xl space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold text-white flex items-center gap-2">
          <FileText className="h-5 w-5 text-violet-400" />
          Statutory RTI Timeline Tracker
        </h3>
        <span className="text-[10px] uppercase font-bold text-violet-400 bg-violet-500/10 border border-violet-500/20 px-2 py-0.5 rounded-full">
          RTI Act Sec 7(1): 30-Day SLA
        </span>
      </div>

      {filedRtis.length === 0 ? (
        <div className="text-center py-8 text-gray-500 text-sm">
          No officially filed RTI applications tracked yet.
        </div>
      ) : (
        <div className="space-y-4 max-h-[500px] overflow-y-auto pr-1">
          {filedRtis.map((log) => {
            const { daysElapsed, daysLeft, isOverdue, percentProgress } = calculateTimeline(log.filed_at);
            const isExpanded = expandedLogId === log.id;

            return (
              <div 
                key={log.id} 
                className={`glass p-4 rounded-xl space-y-3 transition-all border ${
                  isOverdue 
                    ? 'border-rose-500/30 bg-rose-950/10' 
                    : 'border-white/10 hover:border-violet-500/30'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="font-bold text-white text-sm sm:text-base flex items-center gap-1.5 flex-wrap">
                      <span>{log.department}</span>
                      {isOverdue && (
                        <span className="text-[9px] uppercase font-black px-2 py-0.5 rounded-full bg-rose-500 text-white animate-pulse flex items-center gap-0.5">
                          <AlertOctagon className="h-2.5 w-2.5" /> Overdue
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-4 text-xs text-gray-400">
                      <span className="flex items-center gap-1">
                        <User className="h-3 w-3 text-violet-400" />
                        {log.applicant_name}
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3 text-violet-400" />
                        Filed: {log.filed_at ? new Date(log.filed_at).toLocaleDateString('en-IN') : 'N/A'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      {isOverdue ? (
                        <div className="text-rose-400 text-xs font-bold">
                          SLA breached by {daysLeft} days
                        </div>
                      ) : (
                        <div className="text-amber-400 text-xs font-bold flex items-center gap-1">
                          <Hourglass className="h-3.5 w-3.5 animate-spin-slow" />
                          {daysLeft} days remaining
                        </div>
                      )}
                      <div className="text-[10px] text-gray-500">
                        {daysElapsed} of 30 days elapsed
                      </div>
                    </div>
                    
                    <button 
                      onClick={() => toggleExpand(log.id)}
                      className="p-1.5 rounded-lg bg-white/5 border border-white/10 hover:border-violet-500/30 text-gray-400 hover:text-white transition-all cursor-pointer"
                    >
                      {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="space-y-1">
                  <div className="w-full bg-white/5 h-2 rounded-full overflow-hidden border border-white/5">
                    <div 
                      className={`h-full rounded-full transition-all duration-500 ${
                        isOverdue 
                          ? 'bg-rose-500' 
                          : percentProgress > 80 
                            ? 'bg-amber-500' 
                            : 'bg-gradient-to-r from-violet-500 to-emerald-500'
                      }`}
                      style={{ width: `${percentProgress}%` }}
                    />
                  </div>
                </div>

                {/* Expanded Details showing queries */}
                {isExpanded && (
                  <div className="pt-3 border-t border-white/5 animate-fadeIn">
                    <h4 className="text-[10px] uppercase font-bold text-gray-400 tracking-widest mb-1.5">
                      Submitted Queries / Request Details
                    </h4>
                    <pre className="font-mono text-xs text-gray-300 bg-white/5 p-3 rounded-lg overflow-x-auto whitespace-pre-wrap leading-relaxed border border-white/5">
                      {log.queries}
                    </pre>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
