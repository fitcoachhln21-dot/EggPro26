
import { DailySchedule, TimeSlot } from "../types";
import { PERIODS, DAYS } from "../constants";

export const requestNotificationPermission = async () => {
  if (!("Notification" in window)) return false;
  
  if (Notification.permission === "granted") return true;
  
  const permission = await Notification.requestPermission();
  return permission === "granted";
};

export const sendNotification = (title: string, body: string) => {
  if (Notification.permission === "granted") {
    new Notification(title, { body, icon: "https://cdn-icons-png.flaticon.com/512/2907/2907253.png" });
  }
};

let lastNotifiedSlotId = "";

export const checkAndNotifyUpcomingClass = (schedule: DailySchedule[]) => {
  const now = new Date();
  const currentDayIndex = now.getDay() - 1; // 0=Mon, 4=Fri
  
  if (currentDayIndex < 0 || currentDayIndex > 4) return; // Weekend
  
  // Parse Period Times manually for this demo (assuming Today's date)
  // 09:00 -> 09, 00
  const periodStartTimes = PERIODS.map(p => {
    const [start] = p.split(' - ');
    const [h, m] = start.split(':').map(Number);
    const date = new Date();
    date.setHours(h, m, 0, 0);
    return date;
  });

  // Find next period within 10 minutes
  periodStartTimes.forEach((startTime, idx) => {
    const diffMs = startTime.getTime() - now.getTime();
    const diffMins = Math.round(diffMs / 60000);

    if (diffMins > 0 && diffMins <= 10) {
      // Find the slot for the user (assuming Div 1 for notification demo)
      const dayData = schedule.find(d => d.day === DAYS[currentDayIndex]);
      const slot = dayData?.slots.find(s => s.periodIndex === idx && s.division === 'Div 1');
      
      if (slot) {
        const slotId = `${currentDayIndex}-${idx}-${slot.subjectCode}`;
        if (lastNotifiedSlotId !== slotId) {
          sendNotification(
            `Upcoming Class: ${slot.subjectCode}`,
            `Starts in ${diffMins} mins with ${slot.teacherId}`
          );
          lastNotifiedSlotId = slotId;
        }
      }
    }
  });
};
