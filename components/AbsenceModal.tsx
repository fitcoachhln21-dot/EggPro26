
import React, { useState } from 'react';
import { Teacher, TimeSlot } from '../database/models';
import { TEACHERS } from '../database/data';
import { suggestSubstitute } from '../ai/gemini';

interface AbsenceModalProps {
  slot: TimeSlot;
  teacher: Teacher;
  allSlotsInPeriod: TimeSlot[];
  onClose: () => void;
  onConfirmSubstitution: (slot: TimeSlot, newTeacherId: string) => void;
}

export const AbsenceModal: React.FC<AbsenceModalProps> = ({ slot, teacher, allSlotsInPeriod, onClose, onConfirmSubstitution }) => {
  const [loading, setLoading] = useState(false);
  const [suggestion, setSuggestion] = useState<{ substituteId: string; reason: string } | null>(null);

  const getAvailableTeachers = () => {
    const busyTeacherIds = new Set(allSlotsInPeriod.map(s => s.teacherId));
    return TEACHERS.filter(t => !busyTeacherIds.has(t.id) && t.id !== teacher.id);
  };

  const handleAiSuggest = async () => {
    setLoading(true);
    const available = getAvailableTeachers();
    
    if (available.length === 0) {
      setSuggestion({ substituteId: '', reason: 'No other teachers are free during this period!' });
      setLoading(false);
      return;
    }

    const result = await suggestSubstitute(teacher, slot, available);
    setSuggestion(result);
    setLoading(false);
  };

  const availableTeachers = getAvailableTeachers();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden animate-fade-in-up">
        <div className="bg-red-50 p-6 border-b border-red-100">
          <h2 className="text-xl font-bold text-red-800 flex items-center gap-2">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
            Teacher Absence
          </h2>
          <p className="text-red-600 mt-1">Marking <strong>{teacher.name}</strong> as absent for {slot.division}.</p>
        </div>

        <div className="p-6">
          {!suggestion && (
            <div className="space-y-4">
              <p className="text-slate-600">
                This will create a vacancy in <strong>{slot.division}</strong>. 
                There are <strong>{availableTeachers.length}</strong> other teachers free at this time.
              </p>
              <button onClick={handleAiSuggest} disabled={loading} className="w-full py-3 px-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-semibold hover:shadow-lg transition-all flex justify-center items-center gap-2">
                {loading ? "Consulting AI..." : "Suggest Substitute with AI"}
              </button>
            </div>
          )}

          {suggestion && (
            <div className="animate-fade-in space-y-4">
               {suggestion.substituteId ? (
                 <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
                   <h3 className="font-semibold text-blue-900 mb-2">AI Recommendation</h3>
                   <div className="flex items-center gap-3 mb-2">
                     <div className="w-10 h-10 rounded-full bg-blue-200 flex items-center justify-center text-blue-700 font-bold">{TEACHERS.find(t => t.id === suggestion.substituteId)?.name[0]}</div>
                     <div>
                       <div className="font-bold text-slate-800">{TEACHERS.find(t => t.id === suggestion.substituteId)?.name}</div>
                       <div className="text-xs text-slate-500">Usually teaches: {TEACHERS.find(t => t.id === suggestion.substituteId)?.subjectCode}</div>
                     </div>
                   </div>
                   <p className="text-sm text-blue-800 italic">"{suggestion.reason}"</p>
                 </div>
               ) : (
                 <div className="bg-orange-50 p-4 rounded-xl border border-orange-100 text-orange-800 text-sm">{suggestion.reason}</div>
               )}
               <div className="flex gap-3 mt-6">
                 <button onClick={onClose} className="flex-1 py-2 px-4 border border-slate-300 rounded-lg text-slate-600 font-medium hover:bg-slate-50">Cancel</button>
                 {suggestion.substituteId && (
                    <button onClick={() => onConfirmSubstitution(slot, suggestion.substituteId)} className="flex-1 py-2 px-4 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 shadow-md">Confirm</button>
                 )}
               </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
