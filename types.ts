
export enum ResourceType {
  CLASSROOM = 'CLASSROOM',
  LAB = 'LAB'
}

export interface Teacher {
  id: string;
  name: string;
  subjectCode: string; // The subject they primarily teach
  color: string;
}

export interface Subject {
  code: string;
  name: string;
  requiresLab: boolean;
  teacherId: string;
  difficulty: 'HARD' | 'MEDIUM' | 'EASY'; // AI feature: Smart allocation
  category: 'THEORY' | 'PRACTICAL' | 'SELF_STUDY';
}

export interface Room {
  id: string;
  name: string;
  type: ResourceType;
  capacity: number;
}

export interface TimeSlot {
  dayIndex: number; // 0-4 (Mon-Fri)
  periodIndex: number; // 0-5 (6 periods)
  division: string;
  subjectCode: string;
  teacherId: string;
  roomId: string;
  isSubstitute?: boolean;
}

export interface DailySchedule {
  day: string;
  slots: TimeSlot[];
}

export type Division = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';

export type Language = 'EN' | 'HI' | 'KN' | 'TA';
