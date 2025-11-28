
import React, { useRef, useState, useEffect } from 'react';
import { TEACHERS, TRANSLATIONS } from '../database/data';
import { identifyTeacherFromFaces } from '../ai/gemini';
import { Language } from '../database/models';

interface AttendanceKioskProps {
  onFinalizeAttendance: (absentTeacherIds: string[]) => void;
  checkedInTeachers: Set<string>;
  onCheckIn: (teacherId: string) => void;
  lang: Language;
}

export const AttendanceKiosk: React.FC<AttendanceKioskProps> = ({ onFinalizeAttendance, checkedInTeachers, onCheckIn, lang }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [mode, setMode] = useState<'ATTENDANCE' | 'ENROLLMENT' | 'QR'>('ENROLLMENT');
  const [enrolledFaces, setEnrolledFaces] = useState<Record<string, string>>({});
  const [selectedEnrollTeacher, setSelectedEnrollTeacher] = useState<string>(TEACHERS[0].id);
  const [scanning, setScanning] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [currentTime, setCurrentTime] = useState(new Date(new Date().setHours(8, 30, 0))); 
  const [finalized, setFinalized] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const t = TRANSLATIONS[lang];

  useEffect(() => {
    if (finalized) return;
    const timer = setInterval(() => setCurrentTime(prev => new Date(prev.getTime() + 1000)), 1000);
    return () => clearInterval(timer);
  }, [finalized]);

  useEffect(() => {
    if (mode !== 'QR') startCamera(); else stopCamera();
    return () => stopCamera();
  }, [mode]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && mode === 'ATTENDANCE' && !showConfirmDialog) handleManualIdentify();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mode, scanning, finalized, showConfirmDialog, enrolledFaces]);

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
      setStream(mediaStream);
      if (videoRef.current) videoRef.current.srcObject = mediaStream;
    } catch (err) { setMessage({ text: "Camera unavailable.", type: "error" }); }
  };

  const stopCamera = () => { if (stream) { stream.getTracks().forEach(track => track.stop()); setStream(null); } };

  const captureFrame = (): string | null => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.videoWidth === 0) return null;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.8);
  };

  const handleEnroll = () => {
    const image = captureFrame();
    if (image) {
      setEnrolledFaces(prev => ({ ...prev, [selectedEnrollTeacher]: image }));
      setMessage({ text: `Enrolled ${TEACHERS.find(t => t.id === selectedEnrollTeacher)?.name}`, type: "success" });
      setTimeout(() => setMessage(null), 3000);
    }
  };

  const handleManualIdentify = async () => {
    if (scanning || finalized || Object.keys(enrolledFaces).length === 0) {
        if (Object.keys(enrolledFaces).length === 0) setMessage({ text: "Enroll faces first.", type: "error" });
        return;
    }
    setScanning(true);
    setMessage({ text: "Processing...", type: "info" });
    const image = captureFrame();
    if (!image) { setScanning(false); return; }
    
    const result = await identifyTeacherFromFaces(image, enrolledFaces);
    if (result.teacherId) {
      const teacher = TEACHERS.find(t => t.id === result.teacherId);
      if (teacher && !checkedInTeachers.has(teacher.id)) {
        onCheckIn(teacher.id);
        setMessage({ text: `VERIFIED: ${teacher.name}`, type: "success" });
      } else setMessage({ text: teacher ? `${teacher.name} checked in.` : "Unknown", type: "info" });
    } else setMessage({ text: "Not recognized.", type: "error" });
    setScanning(false);
    setTimeout(() => setMessage(null), 3000);
  };

  return (
    <div className="flex flex-col xl:flex-row gap-8 h-[650px] animate-fade-in-up relative p-1">
      {showConfirmDialog && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-sm rounded-3xl">
          <div className="bg-white p-8 rounded-2xl shadow-2xl max-w-sm w-full mx-4 text-center transform scale-100 animate-bounce-short">
            <h3 className="text-xl font-bold text-slate-800 mb-2">{t.finalize}?</h3>
            <p className="text-slate-600 mb-8 text-sm">Mark unchecked teachers as <strong>Absent</strong>?</p>
            <div className="flex gap-4">
              <button onClick={() => setShowConfirmDialog(false)} className="flex-1 py-3 border border-slate-300 rounded-xl text-slate-700 font-bold hover:bg-slate-50">Cancel</button>
              <button onClick={() => { setShowConfirmDialog(false); setFinalized(true); onFinalizeAttendance(TEACHERS.filter(t => !checkedInTeachers.has(t.id)).map(t => t.id)); }} className="flex-1 py-3 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700">Confirm</button>
            </div>
          </div>
        </div>
      )}

      <div className="flex-1 bg-slate-900 rounded-3xl overflow-hidden relative flex items-center justify-center shadow-2xl ring-1 ring-slate-900/10 group">
        {mode === 'QR' ? (
             <div className="bg-white w-full h-full flex flex-col items-center justify-center p-8 text-center relative overflow-hidden">
                <h3 className="text-3xl font-black text-slate-800 mb-6 relative z-10">{t.generateQR}</h3>
                <div className="bg-white p-6 rounded-3xl shadow-xl border border-slate-200 relative z-10">
                    <img src={`https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=AttendanceCheckIn-${Date.now()}`} alt="QR" className="w-64 h-64" />
                </div>
             </div>
        ) : (
            <>
                <video ref={videoRef} autoPlay playsInline muted className={`w-full h-full object-cover transition-opacity duration-700 ${finalized ? 'opacity-30 grayscale blur-sm' : 'opacity-100'}`} />
                <canvas ref={canvasRef} className="hidden" />
                {scanning && !finalized && <div className="absolute inset-0 border-4 border-blue-500/30"></div>}
            </>
        )}
        
        <div className="absolute inset-0 flex flex-col justify-between p-8 pointer-events-none z-20">
          <div className="flex justify-between items-start pointer-events-auto">
             <div className={`px-4 py-1.5 rounded-full text-xs font-bold uppercase shadow-lg backdrop-blur-md ${mode === 'ENROLLMENT' ? 'bg-purple-600/90 text-white' : 'bg-blue-600/90 text-white'}`}>{mode} Mode</div>
             <div className="bg-black/40 backdrop-blur-md text-white px-5 py-3 rounded-2xl font-mono text-2xl font-bold">{currentTime.toLocaleTimeString()}</div>
          </div>
          <div className="flex flex-col items-center gap-6 pointer-events-auto w-full">
             {message && <div className={`px-8 py-4 rounded-2xl text-sm font-bold shadow-2xl backdrop-blur-xl ${message.type === 'success' ? 'bg-emerald-500/90' : message.type === 'error' ? 'bg-red-500/90' : 'bg-blue-600/90'} text-white`}>{message.text}</div>}
             {!finalized && mode === 'ENROLLMENT' && (
                <div className="bg-white/95 backdrop-blur-xl p-2 rounded-2xl flex gap-2 items-center shadow-2xl w-full max-w-md">
                   <select value={selectedEnrollTeacher} onChange={(e) => setSelectedEnrollTeacher(e.target.value)} className="flex-1 bg-slate-50 border-none rounded-xl py-3 px-4 text-sm font-bold text-slate-700 outline-none">
                     {TEACHERS.map(t => <option key={t.id} value={t.id}>{t.name} {enrolledFaces[t.id] ? '✅' : ''}</option>)}
                   </select>
                   <button onClick={handleEnroll} className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-xl font-bold text-sm shadow-lg">Capture</button>
                </div>
             )}
             {!finalized && mode === 'ATTENDANCE' && (
                <button onClick={handleManualIdentify} className="w-full max-w-sm py-5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-2xl font-black text-lg shadow-2xl flex items-center justify-center gap-4">SCAN FACE</button>
             )}
          </div>
        </div>
      </div>

      <div className="w-full xl:w-96 bg-white rounded-3xl shadow-xl border border-slate-200 flex flex-col overflow-hidden">
        <div className="flex border-b border-slate-100 bg-slate-50/50 p-1 m-2 rounded-xl">
           {['ENROLLMENT', 'ATTENDANCE', 'QR'].map((m) => (
               <button key={m} onClick={() => setMode(m as any)} disabled={finalized} className={`flex-1 py-2.5 text-[10px] font-extrabold uppercase rounded-lg ${mode === m ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400'}`}>{m}</button>
           ))}
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {TEACHERS.map(teacher => {
             const isPresent = checkedInTeachers.has(teacher.id);
             return (
               <div key={teacher.id} className={`flex items-center justify-between p-3 rounded-2xl border ${isPresent ? 'bg-emerald-50 border-emerald-100' : 'bg-white border-slate-100'}`}>
                 <div className="flex items-center gap-3">
                   <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold text-sm border-2 overflow-hidden ${isPresent ? 'border-emerald-200' : 'border-slate-100'} ${teacher.color}`}>
                      {enrolledFaces[teacher.id] ? <img src={enrolledFaces[teacher.id]} alt="Face" className="w-full h-full object-cover" /> : teacher.name.replace('Lecturer ', '')}
                   </div>
                   <div className="font-bold text-slate-800 text-sm">{teacher.name}</div>
                 </div>
                 {isPresent ? <span className="text-emerald-600 bg-emerald-100 px-2 py-1 rounded-lg text-xs font-bold">PRESENT</span> : <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${enrolledFaces[teacher.id] ? 'bg-slate-100 text-slate-500' : 'bg-orange-50 text-orange-400'}`}>{enrolledFaces[teacher.id] ? 'Enrolled' : 'Not Enrolled'}</span>}
               </div>
             );
          })}
        </div>
        <div className="p-5 border-t border-slate-100 bg-slate-50/50">
           {!finalized ? (
             <button onClick={() => setShowConfirmDialog(true)} className="w-full py-4 bg-slate-800 hover:bg-slate-900 text-white rounded-xl font-bold shadow-lg flex items-center justify-center gap-2">{t.finalize}</button>
           ) : (
             <div className="text-center p-3 bg-indigo-50 text-indigo-700 rounded-xl border border-indigo-100 font-medium text-sm">Processing AI Schedule...</div>
           )}
        </div>
      </div>
    </div>
  );
};
