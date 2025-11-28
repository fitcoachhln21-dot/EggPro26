import { DAYS, DIVISIONS, PERIODS, ROOMS, SUBJECTS, LIBRARY_SUBJECT, TEACHERS } from '../constants';
import { TimeSlot, Room, ResourceType, Teacher } from '../types';

const MAX_TEACHER_DAILY_LOAD = 4; // Ensures 2 free periods (6 - 4 = 2)

// Valid start indices for 2-period labs
const LAB_START_INDICES = [0, 1, 3, 4];

export const generateSchedule = (isExamMode: boolean = false): TimeSlot[] => {
  const schedule: TimeSlot[] = [];
  
  // Trackers
  const teacherDailyLoad = new Map<number, Map<string, number>>();
  const occupiedGrid = new Map<string, TimeSlot>(); // key: `${day}-${period}-${division}`
  const occupiedTeachers = new Set<string>(); // key: `${day}-${period}-${teacherId}`
  const occupiedRooms = new Set<string>(); // key: `${day}-${period}-${roomId}`

  // Helper to mark a slot as occupied
  const bookSlot = (day: number, period: number, div: string, teacherId: string, roomId: string, subjectCode: string) => {
    schedule.push({
      dayIndex: day,
      periodIndex: period,
      division: div,
      subjectCode,
      teacherId,
      roomId
    });

    occupiedGrid.set(`${day}-${period}-${div}`, schedule[schedule.length - 1]);
    if (teacherId !== 'NONE') occupiedTeachers.add(`${day}-${period}-${teacherId}`);
    occupiedRooms.add(`${day}-${period}-${roomId}`);

    if (teacherId !== 'NONE') {
      const currentLoad = teacherDailyLoad.get(day)?.get(teacherId) || 0;
      teacherDailyLoad.get(day)?.set(teacherId, currentLoad + 1);
    }
  };

  const isFree = (day: number, period: number, div: string, teacherId: string, roomId?: string) => {
    if (occupiedGrid.has(`${day}-${period}-${div}`)) return false;
    if (teacherId !== 'NONE' && occupiedTeachers.has(`${day}-${period}-${teacherId}`)) return false;
    if (roomId && occupiedRooms.has(`${day}-${period}-${roomId}`)) return false;
    return true;
  };

  // Init Load Map
  for (let d = 0; d < DAYS.length; d++) {
    teacherDailyLoad.set(d, new Map());
  }

  // AI Feature: Exam Mode Strategy (Prioritize Revision/Hard subjects, reduce Labs)
  // Regular Mode Strategy: Labs in afternoon (visual learning), Hard Theory in Morning

  // --- PHASE 1: SCHEDULE LABS (2-Period Blocks) ---
  // In Exam mode, we might reduce labs or place them differently, but keeping logic consistent for now
  for (let d = 0; d < DAYS.length; d++) {
    const shuffledDivisions = [...DIVISIONS].sort(() => Math.random() - 0.5);
    
    for (const div of shuffledDivisions) {
      const labSubjects = SUBJECTS.filter(s => s.requiresLab).sort(() => Math.random() - 0.5);

      for (const sub of labSubjects) {
        // AI Optimization: Prefer afternoon (indices 3,4) for Labs as they are visual/hands-on
        // unless it's Exam Mode, then strictly afternoon to save morning for hard theory
        const preferredStarts = isExamMode ? [3, 4, 0, 1] : [3, 4, 1, 0]; 
        // Note: Sort by preference
        const startOptions = LAB_START_INDICES.sort((a, b) => {
             const indexA = preferredStarts.indexOf(a);
             const indexB = preferredStarts.indexOf(b);
             return indexA - indexB; // Lower index in preference array comes first
        });

        let booked = false;

        for (const p of startOptions) {
          const pNext = p + 1;
          const currentLoad = teacherDailyLoad.get(d)?.get(sub.teacherId) || 0;

          if (currentLoad + 2 > MAX_TEACHER_DAILY_LOAD) continue;
          const availableLab = findAvailableLabBlock(d, p, pNext, occupiedRooms);
          if (!availableLab) continue;

          if (isFree(d, p, div, sub.teacherId) && isFree(d, pNext, div, sub.teacherId)) {
            bookSlot(d, p, div, sub.teacherId, availableLab.id, sub.code);
            bookSlot(d, pNext, div, sub.teacherId, availableLab.id, sub.code);
            booked = true;
            break;
          }
        }
        if (booked) break; 
      }
    }
  }

  // --- PHASE 2: FILL THEORY & LIBRARY ---
  for (let d = 0; d < DAYS.length; d++) {
    for (let p = 0; p < PERIODS.length; p++) {
      for (const div of DIVISIONS) {
        if (occupiedGrid.has(`${d}-${p}-${div}`)) continue;

        // AI Optimization: Subject Sorting
        // 1. Filter out Labs (handled in Phase 1)
        // 2. Sort by Difficulty relative to Time of Day
        // Morning (0, 1): HARD > MEDIUM > EASY
        // Mid (2): MEDIUM > HARD > EASY
        // Afternoon (3, 4, 5): EASY > MEDIUM > HARD
        
        let sortedSubjects = [...SUBJECTS].filter(s => !s.requiresLab);
        
        if (p < 2) {
             // Morning: Prioritize HARD
             sortedSubjects.sort((a, b) => (b.difficulty === 'HARD' ? 1 : 0) - (a.difficulty === 'HARD' ? 1 : 0));
        } else if (p >= 3) {
             // Afternoon: Prioritize EASY/MEDIUM
             sortedSubjects.sort((a, b) => (a.difficulty === 'HARD' ? 1 : 0) - (b.difficulty === 'HARD' ? 1 : 0));
        }

        let assigned = false;

        for (const sub of sortedSubjects) {
           const currentLoad = teacherDailyLoad.get(d)?.get(sub.teacherId) || 0;
           
           if (currentLoad >= MAX_TEACHER_DAILY_LOAD) continue;
           
           const room = findAvailableRoom(d, p, occupiedRooms);
           
           if (room && isFree(d, p, div, sub.teacherId, room.id)) {
             bookSlot(d, p, div, sub.teacherId, room.id, sub.code);
             assigned = true;
             break;
           }
        }

        if (!assigned) {
           const libRoom = findAvailableRoom(d, p, occupiedRooms) || { id: 'OUTDOOR', name: 'Campus', type: ResourceType.CLASSROOM, capacity: 999 };
           bookSlot(d, p, div, 'NONE', libRoom.id, LIBRARY_SUBJECT.code);
        }
      }
    }
  }

  return schedule;
};

const findAvailableLabBlock = (day: number, p1: number, p2: number, occupiedRooms: Set<string>): Room | null => {
  const labs = ROOMS.filter(r => r.type === ResourceType.LAB);
  for (const lab of labs) {
    if (!occupiedRooms.has(`${day}-${p1}-${lab.id}`) && !occupiedRooms.has(`${day}-${p2}-${lab.id}`)) {
      return lab;
    }
  }
  return null;
};

const findAvailableRoom = (day: number, period: number, occupiedRooms: Set<string>): Room | null => {
  const classrooms = ROOMS.filter(r => r.type === ResourceType.CLASSROOM);
  const freeClassroom = classrooms.find(r => !occupiedRooms.has(`${day}-${period}-${r.id}`));
  return freeClassroom || null;
};

export const getAvailableTeachersForSlot = (
  schedule: TimeSlot[], 
  dayIndex: number, 
  periodIndex: number,
  absentTeacherIds: string[]
): Teacher[] => {
  const busyTeacherIds = new Set(
    schedule
      .filter(s => s.dayIndex === dayIndex && s.periodIndex === periodIndex)
      .map(s => s.teacherId)
  );
  return TEACHERS.filter(t => !busyTeacherIds.has(t.id) && !absentTeacherIds.includes(t.id));
};