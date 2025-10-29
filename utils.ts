
import { AttendanceEntry, AppSettings } from './types';

export const getTodayKey = (): string => new Date().toISOString().split('T')[0];

export const calculateHours = (checkIn: string | null, checkOut: string | null): number | null => {
  if (!checkIn || !checkOut) return null;
  try {
    const parseTime = (timeStr: string): number => {
      const [time, modifier] = timeStr.split(' ');
      let [hours, minutes] = time.split(':').slice(0, 2).map(Number);
      if (modifier === 'PM' && hours < 12) hours += 12;
      if (modifier === 'AM' && hours === 12) hours = 0;
      return hours * 60 + minutes;
    };
    const minutesDiff = parseTime(checkOut) - parseTime(checkIn);
    return parseFloat((minutesDiff / 60).toFixed(1));
  } catch {
    return null;
  }
};

export const formatTimeForInput = (timeString: string | null): string => {
  if (!timeString) return '';
  // This is a simplified conversion. A robust solution would handle more formats.
  return timeString; 
};

export const exportToCSV = (attendanceData: AttendanceEntry[], appSettings: AppSettings) => {
  if (!attendanceData.length) return false;
  let csvContent = `Report for: ${appSettings.userName}\r\nDate,Status,Check-In,Check-Out,Total Hours,Reason\n`;
  [...attendanceData]
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .forEach(e => {
      const row = [
        e.date,
        e.status,
        e.checkIn || 'N/A',
        e.checkOut || 'N/A',
        e.totalHours != null ? e.totalHours : 'N/A',
        `"${e.reason || ''}"`
      ].join(',');
      csvContent += row + "\r\n";
    });

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement("a");
  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `attendance_${appSettings.userName.replace(/\s+/g, '_')}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
  return true;
};

export const parseAndImportCSV = (csvText: string): AttendanceEntry[] | null => {
    try {
        const lines = csvText.split('\n').filter(l => l.trim() !== '');
        let headerIndex = lines.findIndex(l => l.toLowerCase().startsWith('date,status'));
        if (headerIndex === -1) return null;

        const dataLines = lines.slice(headerIndex + 1);
        const importedData = dataLines.map(line => {
            const values = line.match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g) || [];
            return {
                date: values[0] ? values[0].trim() : '',
                status: values[1] ? values[1].trim() : '',
                checkIn: values[2] === 'N/A' ? null : (values[2] ? values[2].trim() : null),
                checkOut: values[3] === 'N/A' ? null : (values[3] ? values[3].trim() : null),
                totalHours: values[4] === 'N/A' ? null : (values[4] ? parseFloat(values[4].trim()) : null),
                reason: values[5] ? values[5].replace(/^"|"$/g, '').trim() : null,
            };
        }).filter(e => e.date && e.status);
        return importedData.length > 0 ? importedData : null;
    } catch {
        return null;
    }
};
