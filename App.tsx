import React, { useState, useEffect } from 'react';
import { generateSchedule, getAvailableTeachersForSlot } from './ai/scheduler';
import { suggestSubstitute } from './ai/gemini';
import { checkAndNotifyUpcomingClass, requestNotificationPermission } from './backend/notifications';
import { exportToCSV, printTimetable, shareOnWhatsApp, generateGoogleCalendarLink } from './backend/export';
import { DailySchedule, TimeSlot, Teacher, Language } from './database/models';
import { DAYS, DIVISIONS, TEACHERS, TRANSLATIONS } from './database/data';
import { TimetableGrid } from './components/TimetableGrid';
import { AbsenceModal } from './components/AbsenceModal';
import { AttendanceKiosk } from './components/AttendanceKiosk';
import { AnalyticsDashboard } from './components/AnalyticsDashboard';
import { ChatAssistant } from './components/ChatAssistant';

const App = () => {
  const [schedule, setSchedule] = useState<DailySchedule[]>([]);
  const [viewMode, setViewMode] = useState<'DIVISION' | 'TEACHER'>('DIVISION');
  const [appTab, setAppTab] = useState<'TIMETABLE' | 'ANALYTICS'>('TIMETABLE');
  const [lang, setLang] = useState<Language>('EN');
  
  const [selectedDivision, setSelectedDivision] = useState<string>('Div 1');
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>(TEACHERS[0].id);
  const [generated, setGenerated] = useState(false);
  const [isExamMode, setIsExamMode] = useState(false);
  
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);
  const [showAbsenceModal, setShowAbsenceModal] = useState(false);

  const [showAttendanceKiosk, setShowAttendanceKiosk] = useState(false);
  const [checkedInTeachers, setCheckedInTeachers] = useState<Set<string>>(new Set());
  const [isProcessingSubstitutions, setIsProcessingSubstitutions] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  const t = TRANSLATIONS[lang];

  useEffect(() => {
    handleGenerate();
    requestNotificationPermission();

    const handleBeforeInstallPrompt = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  }, [isExamMode]);

  useEffect(() => {
    const interval = setInterval(() => { if (schedule.length > 0) checkAndNotifyUpcomingClass(schedule); }, 60000);
    return () => clearInterval(interval);
  }, [schedule]);

  const handleGenerate = () => {
    const rawSlots = generateSchedule(isExamMode);
    const formatted: DailySchedule[] = DAYS.map((day, idx) => ({ day, slots: rawSlots.filter(s => s.dayIndex === idx) }));
    setSchedule(formatted);
    setGenerated(true);
  };

  const handleSlotClick = (slot: TimeSlot) => {
    if (slot.subjectCode === 'LIB') return;
    setSelectedSlot(slot);
    setShowAbsenceModal(true);
  };

  const confirmSubstitution = (originalSlot: TimeSlot, newTeacherId: string) => {
    updateSlotWithSubstitute(originalSlot, newTeacherId);
    setShowAbsenceModal(false);
    setSelectedSlot(null);
  };

  const updateSlotWithSubstitute = (slot: TimeSlot, teacherId: string) => {
    setSchedule(prevSchedule => {
      const newSchedule = [...prevSchedule];
      const dayData = newSchedule.find(d => d.day === DAYS[slot.dayIndex]);
      if (dayData) {
        const slotIndex = dayData.slots.findIndex(s => s.periodIndex === slot.periodIndex && s.division === slot.division && s.roomId === slot.roomId);
        if (slotIndex !== -1) {
          const updatedSlot = { ...dayData.slots[slotIndex] };
          updatedSlot.teacherId = teacherId;
          updatedSlot.isSubstitute = true;
          dayData.slots[slotIndex] = updatedSlot;
        }
      }
      return newSchedule;
    });
  };

  const getConcurrentSlots = (targetSlot: TimeSlot | null): TimeSlot[] => {
    if (!targetSlot) return [];
    const dayData = schedule.find(d => d.day === DAYS[targetSlot.dayIndex]);
    if (!dayData) return [];
    return dayData.slots.filter(s => s.periodIndex === targetSlot.periodIndex);
  };

  const handleAttendanceFinalize = async (absentTeacherIds: string[]) => {
    if (absentTeacherIds.length === 0) {
      alert("Everyone is present! No substitutions needed.");
      setShowAttendanceKiosk(false);
      return;
    }

    setIsProcessingSubstitutions(true);
    const currentDayIndex = 0; 
    const currentDaySchedule = schedule.find(d => d.day === DAYS[currentDayIndex]);

    if (!currentDaySchedule) {
      setIsProcessingSubstitutions(false);
      return;
    }

    const affectedSlots = currentDaySchedule.slots.filter(s => absentTeacherIds.includes(s.teacherId) && s.subjectCode !== 'LIB');

    for (const slot of affectedSlots) {
      const absentTeacher = TEACHERS.find(t => t.id === slot.teacherId);
      if (!absentTeacher) continue;
      const available = getAvailableTeachersForSlot(currentDaySchedule.slots, currentDayIndex, slot.periodIndex, absentTeacherIds);
      if (available.length > 0) {
        const suggestion = await suggestSubstitute(absentTeacher, slot, available);
        updateSlotWithSubstitute(slot, suggestion.substituteId);
      } else {
        updateSlotWithSubstitute(slot, 'NONE'); 
      }
    }
    setIsProcessingSubstitutions(false);
    setShowAttendanceKiosk(false);
    alert("Timetable Auto-Adjusted for Absences");
  };

  const handleInstallClick = () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then((choiceResult: any) => {
        if (choiceResult.outcome === 'accepted') {
          console.log('User accepted the install prompt');
        }
        setDeferredPrompt(null);
      });
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20 font-sans selection:bg-indigo-100 selection:text-indigo-800">
      <nav className="bg-white/90 backdrop-blur-xl border-b border-slate-200/60 sticky top-0 z-40 shadow-sm transition-all duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-18 items-center py-3">
            <div className="flex items-center gap-3 group cursor-pointer" onClick={() => window.location.reload()}>
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-blue-500 flex items-center justify-center text-white shadow-lg">⚡</div>
              <div><span className="text-xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-indigo-700 to-blue-600 tracking-tight">{t.appTitle}</span></div>
            </div>
            
            <div className="flex items-center gap-3 md:gap-4">
              {deferredPrompt && (
                <button onClick={handleInstallClick} className="hidden md:flex items-center gap-2 bg-slate-900 text-white text-xs font-bold px-4 py-2 rounded-lg hover:bg-slate-800 transition-all shadow-md">
                  ⬇️ Install App
                </button>
              )}

              <select value={lang} onChange={(e) => setLang(e.target.value as Language)} className="bg-slate-50 text-slate-600 text-xs font-bold py-1.5 px-3 rounded-lg border border-slate-200 outline-none cursor-pointer hover:bg-slate-100 transition-colors">
                <option value="EN">EN</option><option value="HI">हिंदी</option><option value="KN">ಕನ್ನಡ</option><option value="TA">தமிழ்</option>
              </select>
              
              <div className="hidden md:flex gap-1 bg-slate-100/50 p-1 rounded-xl border border-slate-200/50">
                 <button onClick={() => setAppTab('TIMETABLE')} className={`text-xs font-bold px-4 py-2 rounded-lg transition-all ${appTab === 'TIMETABLE' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500'}`}>{t.timetable}</button>
                 <button onClick={() => setAppTab('ANALYTICS')} className={`text-xs font-bold px-4 py-2 rounded-lg transition-all ${appTab === 'ANALYTICS' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500'}`}>{t.analytics}</button>
              </div>
              
              <button onClick={() => setShowAttendanceKiosk(!showAttendanceKiosk)} className={`flex items-center gap-2 text-sm font-bold px-4 py-2.5 rounded-xl transition-all shadow-sm border ${showAttendanceKiosk ? 'bg-red-50 text-red-600 border-red-200' : 'bg-indigo-600 text-white border-transparent'}`}>
                {showAttendanceKiosk ? "Close Kiosk" : t.attendance}
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {showAttendanceKiosk ? (
          <AttendanceKiosk checkedInTeachers={checkedInTeachers} onCheckIn={(id) => setCheckedInTeachers(prev => new Set(prev).add(id))} onFinalizeAttendance={handleAttendanceFinalize} lang={lang} />
        ) : (
          <>
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6 mb-8 animate-fade-in-up">
              <div className="flex flex-wrap items-center gap-4">
                 <div className="flex bg-white rounded-xl p-1 shadow-sm border border-slate-200">
                  <button onClick={() => setViewMode('DIVISION')} className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${viewMode === 'DIVISION' ? 'bg-indigo-50 text-indigo-700 shadow-sm' : 'text-slate-500'}`}>{t.byDivision}</button>
                  <button onClick={() => setViewMode('TEACHER')} className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${viewMode === 'TEACHER' ? 'bg-indigo-50 text-indigo-700 shadow-sm' : 'text-slate-500'}`}>{t.byLecturer}</button>
                 </div>
                 <button onClick={() => setIsExamMode(!isExamMode)} className={`flex items-center gap-2 px-5 py-2.5 rounded-xl border text-xs font-bold transition-all ${isExamMode ? 'bg-rose-50 border-rose-200 text-rose-700' : 'bg-white border-slate-200 text-slate-600'}`}>
                   <span className={`w-2.5 h-2.5 rounded-full ${isExamMode ? 'bg-rose-500 animate-pulse' : 'bg-slate-300'}`}></span>
                   {t.examMode}
                 </button>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                 <div className="relative group z-30">
                    <button className="flex items-center gap-2 px-5 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-xl text-xs font-bold shadow-sm">{t.export}</button>
                    <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-slate-100 hidden group-hover:block overflow-hidden">
                        <div className="p-1">
                          <button onClick={printTimetable} className="w-full text-left px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-indigo-50 rounded-lg">🖨️ Print PDF</button>
                          <button onClick={() => exportToCSV(schedule, viewMode, viewMode === 'DIVISION' ? selectedDivision : selectedTeacherId)} className="w-full text-left px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-indigo-50 rounded-lg">📊 Download CSV</button>
                          <button onClick={() => window.open(generateGoogleCalendarLink(), '_blank')} className="w-full text-left px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-indigo-50 rounded-lg">📅 Sync to Google Cal</button>
                          <button onClick={() => shareOnWhatsApp(viewMode === 'DIVISION' ? selectedDivision : selectedTeacherId)} className="w-full text-left px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-indigo-50 rounded-lg">📱 Share WhatsApp</button>
                        </div>
                    </div>
                 </div>

                 {appTab === 'TIMETABLE' && (
                    <div className="flex items-center gap-3 bg-white p-1 pr-3 rounded-xl border border-slate-200 shadow-sm">
                      <div className="bg-slate-100 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-500 uppercase">{t.filter}</div>
                      {viewMode === 'DIVISION' ? (
                        <select value={selectedDivision} onChange={(e) => setSelectedDivision(e.target.value)} className="block w-32 md:w-40 py-1 bg-transparent border-none text-sm font-semibold text-slate-700 focus:ring-0">
                          {DIVISIONS.map(d => <option key={d} value={d}>{d}</option>)}
                        </select>
                      ) : (
                        <select value={selectedTeacherId} onChange={(e) => setSelectedTeacherId(e.target.value)} className="block w-32 md:w-48 py-1 bg-transparent border-none text-sm font-semibold text-slate-700 focus:ring-0">
                          {TEACHERS.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                        </select>
                      )}
                    </div>
                 )}
              </div>
            </div>

            {appTab === 'ANALYTICS' ? (
              <AnalyticsDashboard schedule={schedule} />
            ) : (
              <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-slate-200/60 p-1">
                <div className="bg-white rounded-xl border border-slate-100 p-6">
                  {generated && (
                    <TimetableGrid schedule={schedule} filterDivision={viewMode === 'DIVISION' ? selectedDivision : undefined} filterTeacherId={viewMode === 'TEACHER' ? selectedTeacherId : undefined} onSlotClick={handleSlotClick} lang={lang} />
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <ChatAssistant schedule={schedule} />
      {showAbsenceModal && selectedSlot && (
        <AbsenceModal slot={selectedSlot} teacher={TEACHERS.find(t => t.id === selectedSlot.teacherId)!} allSlotsInPeriod={getConcurrentSlots(selectedSlot)} onClose={() => { setShowAbsenceModal(false); setSelectedSlot(null); }} onConfirmSubstitution={confirmSubstitution} />
      )}
    </div>
  );
};
export default App;