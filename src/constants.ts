
import { ClassSlot, Team } from './types';

export const COLLEGE_HOURS = {
  START: "09:30",
  END: "17:30",
};

export const VOLUNTEER_TEAMS: Team[] = [
  { id: 'logistics', name: 'Logistics', color: 'bg-blue-500/20 text-blue-300 border-blue-500/50' },
  { id: 'media', name: 'Media & Design', color: 'bg-purple-500/20 text-purple-300 border-purple-500/50' },
  { id: 'tech', name: 'Technical', color: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50' },
  { id: 'hospitality', name: 'Hospitality', color: 'bg-rose-500/20 text-rose-300 border-rose-500/50' },
  { id: 'security', name: 'Security', color: 'bg-slate-500/20 text-slate-300 border-slate-500/50' },
  { id: 'outreach', name: 'Outreach', color: 'bg-amber-500/20 text-amber-300 border-amber-500/50' },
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
  "IT",
  "BBA",
  "BCA",
  "Other",
];
