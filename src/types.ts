
export interface Team {
  id: string;
  name: string;
  color: string;
}

export interface Volunteer {
  id: string;
  name: string;
  teamId: string;
  rollNo?: string | null;
  registrationNo?: string | null;
  year?: string | null;
  department?: string | null;
}

export interface ClassSlot {
  id: number;
  label: string;
  startTime: string; // "HH:mm" 24h format
  endTime: string;   // "HH:mm" 24h format
  isBreak?: boolean;
}

export interface AttendanceRecord {
  id: string;
  volunteerId: string;
  volunteerName: string;
  volunteerTeam: string;
  volunteerTeamColor: string;
  date: string;
  assignedStartTime: string;
  assignedEndTime: string;
  coreTeamMember: string;
  eligibleSlots: number[]; // Array of ClassSlot IDs
  timestamp: string;
  justification: string;
}

export interface SummaryStats {
  totalRecords: number;
  totalClassesMarked: number;
  uniqueVolunteers: number;
}
