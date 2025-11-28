
import { DailySchedule } from "../database/models";
import { TEACHERS } from "../database/data";

export const exportToCSV = (schedule: DailySchedule[], viewMode: string, filterValue: string) => {
  let csvContent = "data:text/csv;charset=utf-8,Day,Period,Subject,Lecturer,Room,Division\n";
  schedule.forEach(day => {
    day.slots.forEach(slot => {
        if (viewMode === 'DIVISION' && slot.division !== filterValue) return;
        if (viewMode === 'TEACHER' && slot.teacherId !== filterValue) return;
        const teacherName = TEACHERS.find(t => t.id === slot.teacherId)?.name || "Free";
        csvContent += `${day.day},Period ${slot.periodIndex + 1},${slot.subjectCode},${teacherName},${slot.roomId},${slot.division}\n`;
    });
  });
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", `timetable_export_${filterValue}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

export const printTimetable = () => window.print();

export const shareOnWhatsApp = (filterValue: string) => {
    window.open(`https://wa.me/?text=${encodeURIComponent(`Here is the latest Timetable for ${filterValue}.`)}`, '_blank');
};

export const generateGoogleCalendarLink = () => {
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent("College Class")}&details=${encodeURIComponent("Check Smart Scheduler")}`;
};
