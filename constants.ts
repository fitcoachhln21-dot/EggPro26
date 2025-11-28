
import { Room, ResourceType, Subject, Teacher, Language } from './types';

export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

// Updated Timings with Lunch Break implied between index 2 and 3
export const PERIODS = [
  '09:00 - 10:00', // Period 0 (Morning - High Focus)
  '10:00 - 11:00', // Period 1 (Morning - High Focus)
  '11:15 - 12:15', // Period 2 (Mid - Medium Focus)
  // --- LUNCH BREAK (12:15 - 01:00) ---
  '01:00 - 02:00', // Period 3 (Afternoon - Low Focus)
  '02:00 - 03:00', // Period 4 (Afternoon - Low Focus)
  '03:00 - 04:00'  // Period 5 (Late - Fatigue)
];

export const DIVISIONS = ['Div 1', 'Div 2', 'Div 3', 'Div 4', 'Div 5', 'Div 6'];

export const ROOMS: Room[] = [
  // 5 Classrooms
  { id: 'CR1', name: 'Classroom 101', type: ResourceType.CLASSROOM, capacity: 60 },
  { id: 'CR2', name: 'Classroom 102', type: ResourceType.CLASSROOM, capacity: 60 },
  { id: 'CR3', name: 'Classroom 103', type: ResourceType.CLASSROOM, capacity: 60 },
  { id: 'CR4', name: 'Classroom 104', type: ResourceType.CLASSROOM, capacity: 60 },
  { id: 'CR5', name: 'Classroom 105', type: ResourceType.CLASSROOM, capacity: 60 },
  // 2 Labs
  { id: 'LAB1', name: 'Computer Lab A', type: ResourceType.LAB, capacity: 30 },
  { id: 'LAB2', name: 'Computer Lab B', type: ResourceType.LAB, capacity: 30 },
];

export const TEACHERS: Teacher[] = [
  { id: 'T1', name: 'Lecturer 1', subjectCode: 'FM', color: 'bg-blue-100 text-blue-800 border-blue-200' },
  { id: 'T2', name: 'Lecturer 2', subjectCode: 'DMS', color: 'bg-green-100 text-green-800 border-green-200' },
  { id: 'T3', name: 'Lecturer 3', subjectCode: 'PYTHON', color: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
  { id: 'T4', name: 'Lecturer 4', subjectCode: 'C PROG', color: 'bg-purple-100 text-purple-800 border-purple-200' },
  { id: 'T5', name: 'Lecturer 5', subjectCode: 'PC', color: 'bg-pink-100 text-pink-800 border-pink-200' },
  { id: 'T6', name: 'Lecturer 6', subjectCode: 'CC', color: 'bg-indigo-100 text-indigo-800 border-indigo-200' },
];

export const SUBJECTS: Subject[] = [
  { code: 'FM', name: 'Financial Mgmt', requiresLab: false, teacherId: 'T1', difficulty: 'HARD', category: 'THEORY' },
  { code: 'DMS', name: 'Database Mgmt', requiresLab: false, teacherId: 'T2', difficulty: 'HARD', category: 'THEORY' }, 
  { code: 'PYTHON', name: 'Python Prog', requiresLab: true, teacherId: 'T3', difficulty: 'MEDIUM', category: 'PRACTICAL' },
  { code: 'C PROG', name: 'C Programming', requiresLab: true, teacherId: 'T4', difficulty: 'MEDIUM', category: 'PRACTICAL' },
  { code: 'PC', name: 'Prof. Comm.', requiresLab: false, teacherId: 'T5', difficulty: 'EASY', category: 'THEORY' },
  { code: 'CC', name: 'Cloud Comp.', requiresLab: false, teacherId: 'T6', difficulty: 'MEDIUM', category: 'THEORY' },
];

export const LIBRARY_SUBJECT: Subject = {
  code: 'LIB',
  name: 'Library / Self Study',
  requiresLab: false,
  teacherId: 'NONE',
  difficulty: 'EASY',
  category: 'SELF_STUDY'
};

export const TRANSLATIONS: Record<Language, Record<string, string>> = {
  EN: {
    appTitle: "Smart Scheduler",
    timetable: "Timetable",
    analytics: "AI Analytics",
    attendance: "Attendance",
    export: "Export",
    day: "Day",
    lunch: "LUNCH",
    free: "Free",
    examMode: "Exam Intelligence",
    byDivision: "By Division",
    byLecturer: "By Lecturer",
    filter: "Filter",
    finalize: "Finalize Attendance",
    notify: "Notifications Enabled",
    nextClass: "Next Class",
    generateQR: "Generate QR",
    share: "Share"
  },
  HI: {
    appTitle: "स्मार्ट समय सारिणी",
    timetable: "समय सारिणी",
    analytics: "एआई एनालिटिक्स",
    attendance: "उपस्थिति",
    export: "निर्यात (Export)",
    day: "दिन",
    lunch: "दोपहर का भोजन",
    free: "खाली",
    examMode: "परीक्षा मोड",
    byDivision: "विभाग अनुसार",
    byLecturer: "शिक्षक अनुसार",
    filter: "फ़िल्टर",
    finalize: "उपस्थिति जमा करें",
    notify: "सूचनाएं चालू",
    nextClass: "अगली कक्षा",
    generateQR: "QR कोड बनाएं",
    share: "साझा करें"
  },
  KN: {
    appTitle: "ಸ್ಮಾರ್ಟ್ ವೇಳಾಪಟ್ಟಿ",
    timetable: "ವೇಳಾಪಟ್ಟಿ",
    analytics: "AI ವಿಶ್ಲೇಷಣೆ",
    attendance: "ಹಾಜರಾತಿ",
    export: "ರಫ್ತು ಮಾಡಿ",
    day: "ದಿನ",
    lunch: "ಊಟದ ವಿರಾಮ",
    free: "ಬಿಡುವು",
    examMode: "ಪರೀಕ್ಷಾ ಕ್ರಮ",
    byDivision: "ವಿಭಾಗದ ಮೂಲಕ",
    byLecturer: "ಉಪನ್ಯಾಸಕರ ಮೂಲಕ",
    filter: "ಫಿಲ್ಟರ್",
    finalize: "ಹಾಜರಾತಿ ಪೂರ್ಣಗೊಳಿಸಿ",
    notify: "ಸೂಚನೆಗಳು",
    nextClass: "ಮುಂದಿನ ತರಗತಿ",
    generateQR: "QR ಕೋಡ್",
    share: "ಹಂಚಿಕೊಳ್ಳಿ"
  },
  TA: {
    appTitle: "ஸ்மார்ட் அட்டவணை",
    timetable: "கால அட்டவணை",
    analytics: "AI பகுப்பாய்வு",
    attendance: "வருகை",
    export: "ஏற்றுமதி",
    day: "நாள்",
    lunch: "மதிய உணவு",
    free: "இலவசம்",
    examMode: "தேர்வு முறை",
    byDivision: "பிரிவு வாரியாக",
    byLecturer: "விரிவுரையாளர் வாரியாக",
    filter: "வடிகட்டி",
    finalize: "வருகையை முடிக்கவும்",
    notify: "அறிவிப்புகள்",
    nextClass: "அடுத்த வகுப்பு",
    generateQR: "QR குறியீடு",
    share: "பகிர்"
  }
};
