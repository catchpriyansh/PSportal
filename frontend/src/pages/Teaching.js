import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Plus, Trash } from '@phosphor-icons/react';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const Teaching = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({ name: '', code: '', semester: '', year: new Date().getFullYear(), description: '' });

  const fetchClasses = useCallback(() => {
    axios.get(`${API}/classes`, { withCredentials: true })
      .then(r => setClasses(r.data))
      .catch(() => toast.error('Failed to load classes'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { fetchClasses(); }, [fetchClasses]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/classes`, form, { withCredentials: true });
      toast.success('Class created');
      setDialogOpen(false);
      setForm({ name: '', code: '', semester: '', year: new Date().getFullYear(), description: '' });
      fetchClasses();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to create class');
    }
  };

  const handleDelete = async (classId) => {
    try {
      await axios.delete(`${API}/classes/${classId}`, { withCredentials: true });
      toast.success('Class deleted');
      fetchClasses();
    } catch (err) {
      toast.error('Failed to delete class');
    }
  };

  const isAdmin = user?.role === 'admin';

  return (
    <div className="p-6 md:p-8 max-w-7xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-3xl font-bold tracking-tight mb-1" style={{ fontFamily: 'Manrope, sans-serif' }} data-testid="teaching-heading">Teaching</h2>
          <p className="text-slate-500">Manage classes, students, attendance and marks</p>
        </div>
        {isAdmin && (
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button data-testid="add-class-button"><Plus size={18} className="mr-2" />Add Class</Button>
            </DialogTrigger>
            <DialogContent data-testid="add-class-dialog">
              <DialogHeader>
                <DialogTitle>Create New Class</DialogTitle>
                <DialogDescription>Add a course to your teaching schedule</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreate} className="space-y-4">
                <div className="space-y-2">
                  <Label>Class Name</Label>
                  <Input data-testid="class-name-input" placeholder="e.g., Structural Analysis" value={form.name} onChange={e => setForm({...form, name: e.target.value})} required />
                </div>
                <div className="space-y-2">
                  <Label>Course Code</Label>
                  <Input data-testid="class-code-input" placeholder="e.g., CE301" value={form.code} onChange={e => setForm({...form, code: e.target.value})} required />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Semester</Label>
                    <Input data-testid="semester-input" placeholder="Spring" value={form.semester} onChange={e => setForm({...form, semester: e.target.value})} required />
                  </div>
                  <div className="space-y-2">
                    <Label>Year</Label>
                    <Input data-testid="year-input" type="number" value={form.year} onChange={e => setForm({...form, year: parseInt(e.target.value)})} required />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Description</Label>
                  <Textarea data-testid="description-input" placeholder="Optional" value={form.description} onChange={e => setForm({...form, description: e.target.value})} rows={2} />
                </div>
                <Button type="submit" className="w-full" data-testid="create-class-submit">Create Class</Button>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {loading ? (
        <p className="text-center py-12 text-slate-500">Loading...</p>
      ) : classes.length === 0 ? (
        <Card className="border-slate-200 rounded-sm" data-testid="no-classes-card">
          <CardContent className="py-12 text-center">
            <p className="text-slate-500">{isAdmin ? 'No classes yet. Create your first one.' : 'No classes assigned to you.'}</p>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-slate-200 rounded-sm" data-testid="classes-table-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Semester</TableHead>
                <TableHead>Year</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {classes.map(cls => (
                <TableRow key={cls.id} className="hover:bg-slate-50" data-testid={`class-row-${cls.id}`}>
                  <TableCell className="font-medium">{cls.code}</TableCell>
                  <TableCell>{cls.name}</TableCell>
                  <TableCell>{cls.semester}</TableCell>
                  <TableCell>{cls.year}</TableCell>
                  <TableCell className="text-right space-x-2">
                    <Button variant="outline" size="sm" onClick={() => navigate(`/teaching/class/${cls.id}`)} data-testid={`view-class-${cls.id}`}>
                      View
                    </Button>
                    {isAdmin && (
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="outline" size="sm" className="text-red-600 hover:text-red-700 hover:bg-red-50" data-testid={`delete-class-${cls.id}`}>
                            <Trash size={14} />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete {cls.code}?</AlertDialogTitle>
                            <AlertDialogDescription>This will permanently delete all students, attendance, and marks for this class.</AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDelete(cls.id)} className="bg-red-600 hover:bg-red-700" data-testid={`confirm-delete-class-${cls.id}`}>Delete</AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
};

export default Teaching;
