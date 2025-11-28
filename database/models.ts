
export enum ResourceType {
  CLASSROOM = 'CLASSROOM',
  LAB = 'LAB'
}

export interface Teacher {
  id: string;
  name: string;
  subjectCode: string;
  color: string;
}

export interface Subject {
  code: string;
  name: string;
  requiresLab: boolean;
  teacherId: string;
  difficulty: 'HARD' | 'MEDIUM' | 'EASY';
  category: 'THEORY' | 'PRACTICAL' | 'SELF_STUDY';
}

export interface Room {
  id: string;
  name: string;
  type: ResourceType;
  capacity: number;
}

export interface TimeSlot {
  dayIndex: number;
  periodIndex: number;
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
