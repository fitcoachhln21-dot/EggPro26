
import { DAYS, DIVISIONS, PERIODS, ROOMS, SUBJECTS, LIBRARY_SUBJECT, TEACHERS } from '../database/data';
import { TimeSlot, Room, ResourceType, Teacher } from '../database/models';

const MAX_TEACHER_DAILY_LOAD = 4;
const LAB_START_INDICES = [0, 1, 3, 4];

export const generateSchedule = (isExamMode: boolean = false): TimeSlot[] => {
  const schedule: TimeSlot[] = [];
  const teacherDailyLoad = new Map<number, Map<string, number>>();
  const occupiedGrid = new Map<string, TimeSlot>();
  const occupiedTeachers = new Set<string>();
  const occupiedRooms = new Set<string>();

  const bookSlot = (day: number, period: number, div: string, teacherId: string, roomId: string, subjectCode: string) => {
    schedule.push({ dayIndex: day, periodIndex: period, division: div, subjectCode, teacherId, roomId });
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

  for (let d = 0; d < DAYS.length; d++) teacherDailyLoad.set(d, new Map());

  // Phase 1: Labs
  for (let d = 0; d < DAYS.length; d++) {
    const shuffledDivisions = [...DIVISIONS].sort(() => Math.random() - 0.5);
    for (const div of shuffledDivisions) {
      const labSubjects = SUBJECTS.filter(s => s.requiresLab).sort(() => Math.random() - 0.5);
      for (const sub of labSubjects) {
        const preferredStarts = isExamMode ? [3, 4, 0, 1] : [3, 4, 1, 0];
        const startOptions = LAB_START_INDICES.sort((a, b) => preferredStarts.indexOf(a) - preferredStarts.indexOf(b));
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

  // Phase 2: Theory
  for (let d = 0; d < DAYS.length; d++) {
    for (let p = 0; p < PERIODS.length; p++) {
      for (const div of DIVISIONS) {
        if (occupiedGrid.has(`${d}-${p}-${div}`)) continue;
        let sortedSubjects = [...SUBJECTS].filter(s => !s.requiresLab);
        if (p < 2) sortedSubjects.sort((a, b) => (b.difficulty === 'HARD' ? 1 : 0) - (a.difficulty === 'HARD' ? 1 : 0));
        else if (p >= 3) sortedSubjects.sort((a, b) => (a.difficulty === 'HARD' ? 1 : 0) - (b.difficulty === 'HARD' ? 1 : 0));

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
  return ROOMS.filter(r => r.type === ResourceType.LAB).find(lab => !occupiedRooms.has(`${day}-${p1}-${lab.id}`) && !occupiedRooms.has(`${day}-${p2}-${lab.id}`)) || null;
};

const findAvailableRoom = (day: number, period: number, occupiedRooms: Set<string>): Room | null => {
  return ROOMS.filter(r => r.type === ResourceType.CLASSROOM).find(r => !occupiedRooms.has(`${day}-${period}-${r.id}`)) || null;
};

export const getAvailableTeachersForSlot = (schedule: TimeSlot[], dayIndex: number, periodIndex: number, absentTeacherIds: string[]): Teacher[] => {
  const busyTeacherIds = new Set(schedule.filter(s => s.dayIndex === dayIndex && s.periodIndex === periodIndex).map(s => s.teacherId));
  return TEACHERS.filter(t => !busyTeacherIds.has(t.id) && !absentTeacherIds.includes(t.id));
};
