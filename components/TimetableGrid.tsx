
import React from 'react';
import { DailySchedule, TimeSlot, Language } from '../database/models';
import { DAYS, PERIODS, TEACHERS, SUBJECTS, ROOMS, TRANSLATIONS } from '../database/data';

interface TimetableGridProps {
  schedule: DailySchedule[];
  filterTeacherId?: string;
  filterDivision?: string; 
  onSlotClick: (slot: TimeSlot) => void;
  lang: Language;
}

export const TimetableGrid: React.FC<TimetableGridProps> = ({ schedule, filterTeacherId, filterDivision, onSlotClick, lang }) => {
  const t = TRANSLATIONS[lang];
  
  const getSlotContent = (dayIndex: number, periodIndex: number) => {
    const dayData = schedule.find(s => s.day === DAYS[dayIndex]);
    if (!dayData) return null;
    if (filterDivision) return dayData.slots.find(s => s.periodIndex === periodIndex && s.division === filterDivision);
    if (filterTeacherId) return dayData.slots.find(s => s.periodIndex === periodIndex && s.teacherId === filterTeacherId);
    return dayData.slots.find(s => s.periodIndex === periodIndex && s.division === 'Div 1'); 
  };

  const getTeacher = (id: string) => TEACHERS.find(t => t.id === id);
  const getSubject = (code: string) => SUBJECTS.find(s => s.code === code) || { name: code, difficulty: 'MEDIUM' };
  const getRoom = (id: string) => ROOMS.find(r => r.id === id);

  const renderLunchColumn = (isHeader: boolean) => (
    <div className={`w-12 shrink-0 flex items-center justify-center writing-vertical-lr rotate-180 select-none ${isHeader ? 'bg-transparent' : 'bg-slate-100/50 border-x border-slate-200/60 text-slate-300 text-[10px] font-black tracking-[0.2em] uppercase rounded-lg mx-1'}`}>
      {isHeader ? '' : t.lunch}
    </div>
  );

  return (
    <div className="overflow-x-auto pb-2 scroll-smooth">
      <div className="min-w-[1000px]">
        <div className="flex gap-3 mb-3 sticky top-0 z-20 bg-white/95 backdrop-blur py-2">
          <div className="w-24 shrink-0 p-3 font-bold text-slate-400 text-xs uppercase tracking-wider text-center bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-center shadow-sm">{t.day}</div>
          {PERIODS.slice(0, 3).map((period, idx) => (
            <div key={idx} className="flex-1 p-3 font-bold text-slate-600 text-xs text-center bg-white border border-slate-200 rounded-xl shadow-sm flex items-center justify-center">{period}</div>
          ))}
          {renderLunchColumn(true)}
          {PERIODS.slice(3).map((period, idx) => (
            <div key={idx + 3} className="flex-1 p-3 font-bold text-slate-600 text-xs text-center bg-white border border-slate-200 rounded-xl shadow-sm flex items-center justify-center">{period}</div>
          ))}
        </div>

        <div className="space-y-3">
          {DAYS.map((day, dIdx) => (
            <div key={day} className="flex gap-3 h-28 group/row">
              <div className="w-24 shrink-0 flex items-center justify-center font-bold text-slate-500 bg-slate-50 border border-slate-100 rounded-xl shadow-sm text-sm group-hover/row:bg-white group-hover/row:border-slate-200 group-hover/row:text-indigo-600 transition-colors">{day.substring(0, 3)}</div>
              {PERIODS.map((_, pIdx) => {
                const slot = getSlotContent(dIdx, pIdx);
                const teacher = slot ? getTeacher(slot.teacherId) : null;
                const subject = slot ? getSubject(slot.subjectCode) : null;
                const room = slot ? getRoom(slot.roomId) : null;
                
                const cell = (!slot || !teacher) ? (
                  <div key={pIdx} className="flex-1 bg-slate-50/50 border border-slate-100 border-dashed rounded-xl flex items-center justify-center text-slate-300 text-xs font-medium italic">{t.free}</div>
                ) : (
                  <div key={pIdx} onClick={() => onSlotClick(slot)} className={`flex-1 p-3 rounded-xl border shadow-sm cursor-pointer transition-all duration-200 hover:-translate-y-1 hover:shadow-md relative overflow-hidden group ${teacher.color} ${slot.isSubstitute ? 'ring-2 ring-red-400 ring-offset-2' : 'border-transparent'}`}>
                    <div className="absolute top-2 right-2 flex gap-1 z-10">
                      {subject?.difficulty === 'HARD' && (<div className="w-2 h-2 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.6)]" title="Hard Subject"></div>)}
                      {slot.isSubstitute && (<div className="bg-red-500 text-white text-[9px] px-1.5 py-0.5 rounded font-bold shadow-sm">SUB</div>)}
                    </div>
                    <div className="flex flex-col h-full justify-between relative z-0">
                      <div>
                        <div className="font-extrabold text-sm line-clamp-1 leading-tight mb-1 pr-4" title={subject?.name}>{subject?.name}</div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[10px] opacity-90 uppercase font-bold tracking-wider bg-white/60 px-1.5 py-0.5 rounded shadow-sm">{room?.id}</span>
                          {room?.type === 'LAB' && (<span title="Computer Lab" className="text-[10px] bg-white/60 px-1.5 py-0.5 rounded shadow-sm">💻 Lab</span>)}
                          {!filterDivision && (<span className="text-[10px] font-bold bg-white/60 rounded px-1.5 py-0.5 shadow-sm text-black/60">{slot.division}</span>)}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 mt-2 pt-2 border-t border-black/5 group-hover:border-black/10 transition-colors">
                        <div className="w-6 h-6 rounded-full bg-white/90 flex items-center justify-center text-[10px] font-bold shadow-sm shrink-0 text-slate-700 ring-1 ring-black/5">{teacher.name.replace('Lecturer ', '')}</div>
                        <div className="text-[11px] font-semibold leading-tight line-clamp-1 opacity-90">{teacher.name}</div>
                      </div>
                    </div>
                  </div>
                );
                return pIdx === 3 ? <React.Fragment key={pIdx}>{renderLunchColumn(false)}{cell}</React.Fragment> : cell;
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
