/**
 * Server-side attendance slot calculation (mirrors src/utils/attendanceLogic).
 * Class slots match constants.CLASS_SLOTS.
 */
const CLASS_SLOTS = [
  { id: 1, startTime: "09:30", endTime: "10:30", isBreak: false },
  { id: 2, startTime: "10:30", endTime: "11:30", isBreak: false },
  { id: 3, startTime: "11:30", endTime: "12:30", isBreak: false },
  { id: 4, startTime: "12:30", endTime: "13:30", isBreak: false },
  { id: 5, startTime: "13:30", endTime: "14:30", isBreak: true },
  { id: 6, startTime: "14:30", endTime: "15:30", isBreak: false },
  { id: 7, startTime: "15:30", endTime: "16:30", isBreak: false },
  { id: 8, startTime: "16:30", endTime: "17:30", isBreak: false },
];

function timeToMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(":").map(Number);
  return h * 60 + m;
}

export function calculateEligibleSlots(startTime: string, endTime: string): number[] {
  const startMins = timeToMinutes(startTime);
  const endMins = timeToMinutes(endTime);
  return CLASS_SLOTS.filter((slot) => {
    if (slot.isBreak) return false;
    const slotStart = timeToMinutes(slot.startTime);
    const slotEnd = timeToMinutes(slot.endTime);
    return startMins <= slotStart && endMins >= slotEnd;
  }).map((s) => s.id);
}

export function generateJustification(slots: number[]): string {
  if (slots.length === 0)
    return "No valid class slots overlap with the assigned timing.";
  const labels = CLASS_SLOTS.filter((s) => slots.includes(s.id))
    .map((s) => `${s.startTime}-${s.endTime}`);
  return `Volunteer was assigned for ${slots.length} class hours: ${labels.join(", ")}. Break hours and non-overlapping periods were excluded as per Signifiya policy.`;
}
