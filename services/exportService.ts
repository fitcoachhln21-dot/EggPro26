
import { DailySchedule } from "../types";
import { DAYS, TEACHERS } from "../constants";

export const exportToCSV = (schedule: DailySchedule[], viewMode: string, filterValue: string) => {
  let csvContent = "data:text/csv;charset=utf-8,";
  csvContent += "Day,Period,Subject,Lecturer,Room,Division\n";

  schedule.forEach(day => {
    day.slots.forEach(slot => {
        // Simple filter logic for export
        if (viewMode === 'DIVISION' && slot.division !== filterValue) return;
        if (viewMode === 'TEACHER' && slot.teacherId !== filterValue) return;

        const teacherName = TEACHERS.find(t => t.id === slot.teacherId)?.name || "Free";
        const row = `${day.day},Period ${slot.periodIndex + 1},${slot.subjectCode},${teacherName},${slot.roomId},${slot.division}`;
        csvContent += row + "\n";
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

export const printTimetable = () => {
    window.print();
};

export const shareOnWhatsApp = (filterValue: string) => {
    const text = `Here is the latest Timetable for ${filterValue}. Check the app for details!`;
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
};

export const generateGoogleCalendarLink = () => {
    // Demo link creation
    const title = "College Class";
    const details = "Check Smart Scheduler for room details";
    const dates = "20231025T090000/20231025T100000"; // Example static date
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&details=${encodeURIComponent(details)}&dates=${dates}`;
};
