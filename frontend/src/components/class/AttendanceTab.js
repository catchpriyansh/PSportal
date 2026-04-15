import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Switch } from '@/components/ui/switch';
import { FilePdf, FileXls } from '@phosphor-icons/react';
import * as XLSX from 'xlsx';

const AttendanceTab = ({ students, attendance, attendanceDate, setAttendanceDate, attendanceState, setAttendanceState, canEdit, onSave, classId, classData, downloadPDF, API }) => {
  const exportExcel = () => {
    const dates = [...new Set(attendance.map(a => a.date))].sort();
    const data = students.map(s => {
      const row = { 'Roll Number': s.roll_number, 'Name': s.name };
      dates.forEach(d => { row[d] = attendance.find(a => a.student_id === s.id && a.date === d)?.status || '-'; });
      return row;
    });
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Attendance');
    XLSX.writeFile(wb, `${classData?.code}_attendance.xlsx`);
  };

  return (
    <Card className="border-slate-200 rounded-sm">
      <CardHeader className="flex flex-row items-center justify-between flex-wrap gap-2">
        <CardTitle>Attendance</CardTitle>
        <div className="flex gap-2">
          {attendance.length > 0 && (
            <>
              <Button variant="outline" size="sm" onClick={exportExcel} data-testid="export-attendance-excel"><FileXls size={16} className="mr-1" />Excel</Button>
              <Button variant="outline" size="sm" onClick={() => downloadPDF(`${API}/classes/${classId}/attendance/export-pdf`, `${classData?.code}_attendance.pdf`)} data-testid="export-attendance-pdf"><FilePdf size={16} className="mr-1" />PDF</Button>
            </>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {canEdit && (
          <div className="flex items-end gap-4 p-4 bg-slate-50 rounded-sm border border-slate-200">
            <div className="flex-1 max-w-xs">
              <Label>Date</Label>
              <Input type="date" value={attendanceDate} onChange={e => setAttendanceDate(e.target.value)} data-testid="attendance-date-input" />
            </div>
            <Button onClick={onSave} data-testid="save-attendance-button">Save Attendance</Button>
          </div>
        )}
        {students.length === 0 ? (
          <p className="text-center py-8 text-slate-500">No students in this class</p>
        ) : (
          <Table>
            <TableHeader><TableRow>
              <TableHead>Roll No.</TableHead><TableHead>Name</TableHead>
              {canEdit && <TableHead className="text-center">Present</TableHead>}
            </TableRow></TableHeader>
            <TableBody>
              {students.map(s => (
                <TableRow key={s.id} data-testid={`attendance-row-${s.id}`}>
                  <TableCell className="font-medium">{s.roll_number}</TableCell>
                  <TableCell>{s.name}</TableCell>
                  {canEdit && (
                    <TableCell className="text-center">
                      <div className="flex items-center justify-center gap-2">
                        <span className={`text-xs font-medium ${attendanceState[s.id] ? 'text-slate-400' : 'text-red-600'}`}>A</span>
                        <Switch
                          checked={!!attendanceState[s.id]}
                          onCheckedChange={(checked) => setAttendanceState(prev => ({ ...prev, [s.id]: checked }))}
                          className="data-[state=checked]:bg-green-600 data-[state=unchecked]:bg-red-500"
                          data-testid={`attendance-toggle-${s.id}`}
                        />
                        <span className={`text-xs font-medium ${attendanceState[s.id] ? 'text-green-600' : 'text-slate-400'}`}>P</span>
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
};

export default AttendanceTab;
