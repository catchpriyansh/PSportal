import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plus, FilePdf, FileXls } from '@phosphor-icons/react';
import * as XLSX from 'xlsx';

const MarksTab = ({ students, marks, marksComponents, canEdit, onSaveMarks, classId, classData, downloadPDF, API }) => {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [component, setComponent] = useState('');
  const [maxMarks, setMaxMarks] = useState(100);
  const [data, setData] = useState({});

  const handleSave = async () => {
    await onSaveMarks(component, maxMarks, data);
    setDialogOpen(false);
    setData({});
    setComponent('');
  };

  const exportExcel = () => {
    const rows = students.map(s => {
      const row = { 'Roll Number': s.roll_number, 'Name': s.name };
      marksComponents.forEach(c => { const m = marks.find(mk => mk.student_id === s.id && mk.component === c); row[c] = m ? `${m.obtained_marks}/${m.max_marks}` : '-'; });
      return row;
    });
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Marks');
    XLSX.writeFile(wb, `${classData?.code}_marks.xlsx`);
  };

  return (
    <Card className="border-slate-200 rounded-sm">
      <CardHeader className="flex flex-row items-center justify-between flex-wrap gap-2">
        <CardTitle>Marks</CardTitle>
        <div className="flex gap-2">
          {marks.length > 0 && (
            <>
              <Button variant="outline" size="sm" onClick={exportExcel} data-testid="export-marks-excel"><FileXls size={16} className="mr-1" />Excel</Button>
              <Button variant="outline" size="sm" onClick={() => downloadPDF(`${API}/classes/${classId}/marks/export-pdf`, `${classData?.code}_marks.pdf`)} data-testid="export-marks-pdf"><FilePdf size={16} className="mr-1" />PDF</Button>
            </>
          )}
          {canEdit && (
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button size="sm" data-testid="add-marks-button"><Plus size={16} className="mr-1" />Add Marks</Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl" data-testid="add-marks-dialog">
                <DialogHeader><DialogTitle>Add Marks</DialogTitle><DialogDescription>Enter marks for a component</DialogDescription></DialogHeader>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2"><Label>Component</Label><Input data-testid="component-input" placeholder="Assignment 1, Quiz 2..." value={component} onChange={e => setComponent(e.target.value)} /></div>
                    <div className="space-y-2"><Label>Max Marks</Label><Input data-testid="max-marks-input" type="number" value={maxMarks} onChange={e => setMaxMarks(parseFloat(e.target.value))} /></div>
                  </div>
                  <div className="max-h-80 overflow-y-auto space-y-2">
                    {students.map(s => (
                      <div key={s.id} className="flex items-center gap-4">
                        <span className="flex-1 text-sm">{s.roll_number} - {s.name}</span>
                        <Input type="number" className="w-28" data-testid={`marks-input-${s.id}`} value={data[s.id] || ''} onChange={e => setData({...data, [s.id]: e.target.value})} />
                      </div>
                    ))}
                  </div>
                  <Button onClick={handleSave} className="w-full" data-testid="submit-marks">Save Marks</Button>
                </div>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {marks.length === 0 ? (
          <p className="text-center py-8 text-slate-500">No marks yet</p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader><TableRow>
                <TableHead>Roll No.</TableHead><TableHead>Name</TableHead>
                {marksComponents.map(c => <TableHead key={c}>{c}</TableHead>)}
              </TableRow></TableHeader>
              <TableBody>
                {students.map(s => (
                  <TableRow key={s.id} data-testid={`marks-row-${s.id}`}>
                    <TableCell className="font-medium">{s.roll_number}</TableCell>
                    <TableCell>{s.name}</TableCell>
                    {marksComponents.map(c => {
                      const m = marks.find(mk => mk.student_id === s.id && mk.component === c);
                      return <TableCell key={c}>{m ? `${m.obtained_marks}/${m.max_marks}` : '-'}</TableCell>;
                    })}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default MarksTab;
