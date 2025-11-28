
import React, { useMemo } from 'react';
import { DailySchedule } from '../database/models';
import { TEACHERS, SUBJECTS } from '../database/data';

interface AnalyticsDashboardProps {
  schedule: DailySchedule[];
}

export const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({ schedule }) => {
  const productivityScore = useMemo(() => {
    let score = 0;
    let totalClasses = 0;
    schedule.forEach(day => {
      day.slots.forEach(slot => {
        const sub = SUBJECTS.find(s => s.code === slot.subjectCode);
        if (sub && sub.code !== 'LIB') {
          totalClasses++;
          score += sub.difficulty === 'HARD' ? (slot.periodIndex < 2 ? 10 : 5) : sub.difficulty === 'MEDIUM' ? 8 : 6;
        }
      });
    });
    return totalClasses === 0 ? 0 : Math.round(score / totalClasses * 10);
  }, [schedule]);

  const teacherLoad = useMemo(() => {
    const load: Record<string, number> = {};
    TEACHERS.forEach(t => load[t.id] = 0);
    schedule.forEach(day => day.slots.forEach(slot => { if (slot.teacherId !== 'NONE') load[slot.teacherId] = (load[slot.teacherId] || 0) + 1; }));
    return load;
  }, [schedule]);

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-8 rounded-2xl shadow-xl border border-slate-100 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-green-50 rounded-full -mr-16 -mt-16 transition-transform group-hover:scale-110"></div>
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4 relative z-10">AI Efficiency Score</h3>
          <div className="flex items-baseline gap-2 relative z-10">
            <span className="text-6xl font-black text-slate-800 tracking-tighter">{productivityScore}%</span>
            <span className="text-sm font-bold text-green-600 bg-green-50 px-2 py-1 rounded-lg">↑ Optimized</span>
          </div>
          <p className="text-xs text-slate-400 mt-4 font-medium relative z-10">High focus subjects allocated to morning slots.</p>
        </div>

        <div className="bg-gradient-to-br from-indigo-600 to-violet-700 p-8 rounded-2xl shadow-xl text-white relative overflow-hidden">
          <h3 className="text-xs font-bold text-indigo-200 uppercase tracking-widest mb-3 flex items-center gap-2">AI Insight</h3>
          <p className="font-medium text-lg leading-relaxed text-indigo-50 relative z-10">"Lecturer 2 (DMS) has a balanced load, but Monday morning is heavy on Hard subjects."</p>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-xl border border-slate-100 flex flex-col justify-center gap-4">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Actions</h3>
          <button className="w-full py-3 bg-white hover:bg-slate-50 text-slate-600 hover:text-indigo-600 rounded-xl text-sm font-bold border border-slate-200 transition-all">📄 Download Report</button>
          <button className="w-full py-3 bg-white hover:bg-slate-50 text-slate-600 hover:text-indigo-600 rounded-xl text-sm font-bold border border-slate-200 transition-all">🔔 Notify Lecturers</button>
        </div>
      </div>

      <div className="bg-white p-8 rounded-2xl shadow-xl border border-slate-100">
        <h3 className="text-lg font-bold text-slate-800 mb-8">Lecturer Workload Distribution</h3>
        <div className="space-y-6">
          {TEACHERS.map((teacher, idx) => {
            const count = teacherLoad[teacher.id];
            const percentage = (count / 20) * 100;
            return (
              <div key={teacher.id} className="group">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-3">
                     <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold ${teacher.color}`}>{teacher.name.replace('Lecturer ', '')}</div>
                     <span className="text-sm font-bold text-slate-700">{teacher.name}</span>
                  </div>
                  <span className="text-sm font-bold text-slate-600">{count} hrs</span>
                </div>
                <div className="h-4 bg-slate-100 rounded-full overflow-hidden shadow-inner relative">
                  <div className={`h-full rounded-full transition-all duration-1000 ease-out bg-gradient-to-r from-blue-400 to-indigo-500`} style={{ width: `${Math.min(percentage, 100)}%` }}></div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
