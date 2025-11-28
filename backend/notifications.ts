
import { DailySchedule } from "../database/models";
import { PERIODS, DAYS } from "../database/data";

export const requestNotificationPermission = async () => {
  if (!("Notification" in window)) return false;
  if (Notification.permission === "granted") return true;
  return (await Notification.requestPermission()) === "granted";
};

export const sendNotification = (title: string, body: string) => {
  if (Notification.permission === "granted") {
    new Notification(title, { body, icon: "https://cdn-icons-png.flaticon.com/512/2907/2907253.png" });
  }
};

let lastNotifiedSlotId = "";
export const checkAndNotifyUpcomingClass = (schedule: DailySchedule[]) => {
  const now = new Date();
  const currentDayIndex = now.getDay() - 1;
  if (currentDayIndex < 0 || currentDayIndex > 4) return;
  
  PERIODS.forEach((p, idx) => {
    const [h, m] = p.split(' - ')[0].split(':').map(Number);
    const date = new Date();
    date.setHours(h, m, 0, 0);
    const diffMins = Math.round((date.getTime() - now.getTime()) / 60000);

    if (diffMins > 0 && diffMins <= 10) {
      const slot = schedule.find(d => d.day === DAYS[currentDayIndex])?.slots.find(s => s.periodIndex === idx && s.division === 'Div 1');
      if (slot) {
        const slotId = `${currentDayIndex}-${idx}-${slot.subjectCode}`;
        if (lastNotifiedSlotId !== slotId) {
          sendNotification(`Upcoming Class: ${slot.subjectCode}`, `Starts in ${diffMins} mins with ${slot.teacherId}`);
          lastNotifiedSlotId = slotId;
        }
      }
    }
  });
};
