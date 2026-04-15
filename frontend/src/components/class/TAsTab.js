import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { UserPlus, Trash } from '@phosphor-icons/react';

const TAsTab = ({ classData, availableTAs, onAssignTA, onRemoveTA }) => {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedTA, setSelectedTA] = useState('');
  const [perms, setPerms] = useState({ can_edit_attendance: true, can_edit_marks: true, view_only: false });

  const handleAssign = async () => {
    await onAssignTA(selectedTA, perms);
    setDialogOpen(false);
    setSelectedTA('');
  };

  const taPermissions = classData?.ta_permissions || [];

  return (
    <Card className="border-slate-200 rounded-sm">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Teaching Assistants</CardTitle>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm" data-testid="assign-ta-button"><UserPlus size={16} className="mr-1" />Assign TA</Button>
          </DialogTrigger>
          <DialogContent data-testid="assign-ta-dialog">
            <DialogHeader><DialogTitle>Assign TA</DialogTitle><DialogDescription>Assign a TA with specific permissions</DialogDescription></DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Select TA</Label>
                <Select value={selectedTA} onValueChange={setSelectedTA}>
                  <SelectTrigger data-testid="ta-select"><SelectValue placeholder="Choose TA" /></SelectTrigger>
                  <SelectContent>
                    {availableTAs.map(ta => (
                      <SelectItem key={ta._id} value={ta._id}>{ta.name} ({ta.email})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-3 p-3 bg-slate-50 rounded-sm">
                <h4 className="text-sm font-medium">Permissions</h4>
                <div className="flex items-center justify-between">
                  <Label className="text-sm">Can edit attendance</Label>
                  <Switch checked={perms.can_edit_attendance} onCheckedChange={v => setPerms({...perms, can_edit_attendance: v})} data-testid="perm-attendance" />
                </div>
                <div className="flex items-center justify-between">
                  <Label className="text-sm">Can edit marks</Label>
                  <Switch checked={perms.can_edit_marks} onCheckedChange={v => setPerms({...perms, can_edit_marks: v})} data-testid="perm-marks" />
                </div>
                <div className="flex items-center justify-between">
                  <Label className="text-sm">View only</Label>
                  <Switch checked={perms.view_only} onCheckedChange={v => setPerms({...perms, view_only: v})} data-testid="perm-viewonly" />
                </div>
              </div>
              <Button onClick={handleAssign} className="w-full" data-testid="submit-ta">Assign TA</Button>
            </div>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        {taPermissions.length === 0 ? (
          <p className="text-center py-8 text-slate-500">No TAs assigned</p>
        ) : (
          <Table>
            <TableHeader><TableRow>
              <TableHead>TA ID</TableHead><TableHead>Attendance</TableHead><TableHead>Marks</TableHead><TableHead>View Only</TableHead><TableHead className="text-right">Action</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {taPermissions.map(tp => (
                <TableRow key={tp.ta_user_id} data-testid={`ta-row-${tp.ta_user_id}`}>
                  <TableCell className="font-medium text-sm">{tp.ta_user_id}</TableCell>
                  <TableCell>{tp.can_edit_attendance ? 'Yes' : 'No'}</TableCell>
                  <TableCell>{tp.can_edit_marks ? 'Yes' : 'No'}</TableCell>
                  <TableCell>{tp.view_only ? 'Yes' : 'No'}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm" className="text-red-600" onClick={() => onRemoveTA(tp.ta_user_id)} data-testid={`remove-ta-${tp.ta_user_id}`}><Trash size={14} /></Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
};

export default TAsTab;
