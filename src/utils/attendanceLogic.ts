
import { CLASS_SLOTS } from '../constants';

/**
 * Converts "HH:mm" string to minutes from 00:00 for easy comparison
 */
export const timeToMinutes = (timeStr: string): number => {
  const [hours, minutes] = timeStr.split(':').map(Number);
  return hours * 60 + minutes;
};

/**
 * Determines which class slots are fully covered by the assigned work period
 */
export const calculateEligibleSlots = (startTime: string, endTime: string): number[] => {
  const startMins = timeToMinutes(startTime);
  const endMins = timeToMinutes(endTime);

  return CLASS_SLOTS
    .filter(slot => {
      // Must not be a break
      if (slot.isBreak) return false;

      const slotStart = timeToMinutes(slot.startTime);
      const slotEnd = timeToMinutes(slot.endTime);

      // A slot is granted ONLY IF the assigned work period covers the entire slot duration
      // to avoid over-calculating attendance for partial sessions unless defined otherwise.
      // Based on user requirements: 10:30 to 12:30 covers 10:30-11:30 and 11:30-12:30.
      return startMins <= slotStart && endMins >= slotEnd;
    })
    .map(slot => slot.id);
};

export const generateJustification = (slots: number[]): string => {
  if (slots.length === 0) return "No valid class slots overlap with the assigned timing.";
  
  const slotLabels = CLASS_SLOTS
    .filter(s => slots.includes(s.id))
    .map(s => `${s.startTime}-${s.endTime}`);

  return `Volunteer was assigned for ${slots.length} class hours: ${slotLabels.join(', ')}. Break hours and non-overlapping periods were excluded as per Signifiya policy.`;
};
