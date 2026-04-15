import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Upload, FilePdf, FileXls, Trash } from '@phosphor-icons/react';
import * as XLSX from 'xlsx';

const StudentsTab = ({ students, classId, classData, canEdit, isAdmin, onAddStudent, onDeleteStudent, onImport, downloadPDF, API }) => {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', roll_number: '', program: 'BTech' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    await onAddStudent(form);
    setDialogOpen(false);
    setForm({ name: '', email: '', roll_number: '', program: 'BTech' });
  };

  const exportExcel = () => {
    const ws = XLSX.utils.json_to_sheet(students.map(s => ({ 'Roll Number': s.roll_number, 'Name': s.name, 'Email': s.email, 'Program': s.program })));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Students');
    XLSX.writeFile(wb, `${classData?.code}_students.xlsx`);
  };

  return (
    <Card className="border-slate-200 rounded-sm">
      <CardHeader className="flex flex-row items-center justify-between flex-wrap gap-2">
        <CardTitle>Students ({students.length})</CardTitle>
        <div className="flex gap-2 flex-wrap">
          {students.length > 0 && (
            <>
              <Button variant="outline" size="sm" onClick={exportExcel} data-testid="export-students-excel"><FileXls size={16} className="mr-1" />Excel</Button>
              <Button variant="outline" size="sm" onClick={() => downloadPDF(`${API}/classes/${classId}/students/export-pdf`, `${classData?.code}_students.pdf`)} data-testid="export-students-pdf"><FilePdf size={16} className="mr-1" />PDF</Button>
            </>
          )}
          {canEdit && (
            <>
              <label className="cursor-pointer">
                <input type="file" accept=".xlsx,.xls" className="hidden" onChange={onImport} data-testid="import-students-file" />
                <Button variant="outline" size="sm" asChild><span><Upload size={16} className="mr-1" />Import</span></Button>
              </label>
              <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" data-testid="add-student-button"><Plus size={16} className="mr-1" />Add</Button>
                </DialogTrigger>
                <DialogContent data-testid="add-student-dialog">
                  <DialogHeader><DialogTitle>Add Student</DialogTitle><DialogDescription>Add a student to this class</DialogDescription></DialogHeader>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2"><Label>Name</Label><Input data-testid="student-name-input" value={form.name} onChange={e => setForm({...form, name: e.target.value})} required /></div>
                    <div className="space-y-2"><Label>Email</Label><Input data-testid="student-email-input" type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} required /></div>
                    <div className="space-y-2"><Label>Roll Number</Label><Input data-testid="roll-number-input" value={form.roll_number} onChange={e => setForm({...form, roll_number: e.target.value})} required /></div>
                    <div className="space-y-2">
                      <Label>Program</Label>
                      <Select value={form.program} onValueChange={v => setForm({...form, program: v})}>
                        <SelectTrigger data-testid="program-select"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="BTech">BTech</SelectItem><SelectItem value="MTech">MTech</SelectItem>
                          <SelectItem value="PhD">PhD</SelectItem><SelectItem value="Postdoc">Postdoc</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <Button type="submit" className="w-full" data-testid="submit-student">Add Student</Button>
                  </form>
                </DialogContent>
              </Dialog>
            </>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {students.length === 0 ? (
          <p className="text-center py-8 text-slate-500">No students yet</p>
        ) : (
          <Table>
            <TableHeader><TableRow>
              <TableHead>Roll No.</TableHead><TableHead>Name</TableHead><TableHead>Email</TableHead><TableHead>Program</TableHead>
              {isAdmin && <TableHead className="text-right">Action</TableHead>}
            </TableRow></TableHeader>
            <TableBody>
              {students.map(s => (
                <TableRow key={s.id} data-testid={`student-row-${s.id}`}>
                  <TableCell className="font-medium">{s.roll_number}</TableCell>
                  <TableCell>{s.name}</TableCell><TableCell>{s.email}</TableCell><TableCell>{s.program}</TableCell>
                  {isAdmin && (
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" className="text-red-600" onClick={() => onDeleteStudent(s.id)} data-testid={`delete-student-${s.id}`}><Trash size={14} /></Button>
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

export default StudentsTab;
