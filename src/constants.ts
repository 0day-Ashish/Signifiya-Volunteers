
import { ClassSlot, Team } from './types';

export const COLLEGE_HOURS = {
  START: "09:30",
  END: "17:30",
};

export const VOLUNTEER_TEAMS: Team[] = [
  { id: 'execution-cell', name: 'Execution Cell', color: 'bg-blue-500/20 text-blue-300 border-blue-500/50' },
  { id: 'volunteer-event-manager', name: 'Volunteer/Event Manager', color: 'bg-purple-500/20 text-purple-300 border-purple-500/50' },
  { id: 'finance', name: 'Finance', color: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50' },
  { id: 'tech', name: 'Tech', color: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50' },
  { id: 'media', name: 'Media', color: 'bg-rose-500/20 text-rose-300 border-rose-500/50' },
  { id: 'branding', name: 'Branding', color: 'bg-amber-500/20 text-amber-300 border-amber-500/50' },
  { id: 'documentation', name: 'Documentation', color: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/50' },
  { id: 'decoration', name: 'Decoration', color: 'bg-violet-500/20 text-violet-300 border-violet-500/50' },
];

export const CLASS_SLOTS: ClassSlot[] = [
  { id: 1, label: "Class 1", startTime: "09:30", endTime: "10:30" },
  { id: 2, label: "Class 2", startTime: "10:30", endTime: "11:30" },
  { id: 3, label: "Class 3", startTime: "11:30", endTime: "12:30" },
  { id: 4, label: "Class 4", startTime: "12:30", endTime: "13:30" },
  { id: 5, label: "Lunch Break", startTime: "13:30", endTime: "14:30", isBreak: true },
  { id: 6, label: "Class 5", startTime: "14:30", endTime: "15:30" },
  { id: 7, label: "Class 6", startTime: "15:30", endTime: "16:30" },
  { id: 8, label: "Class 7", startTime: "16:30", endTime: "17:30" },
];

export const CORE_TEAM_MEMBERS = [
  "Admin User",
  "Event Coordinator",
  "Head of Operations",
];

export const YEARS = ["1", "2", "3", "4", "5"];

export const DEPARTMENTS = [
  "CSE",
  "ECE",
  "EEE",
  "MECH",
  "CIVIL",
  "BCA",
  "Other",
];
