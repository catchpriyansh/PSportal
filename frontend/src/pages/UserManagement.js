import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Plus, PencilSimple, Trash } from '@phosphor-icons/react';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const UserManagement = () => {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editUser, setEditUser] = useState(null);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'ta', department: '', designation: '' });

  const fetchUsers = useCallback(() => {
    axios.get(`${API}/users`, { withCredentials: true }).then(r => setUsers(r.data)).catch(console.error);
  }, []);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editUser) {
        const updateData = { name: form.name, role: form.role, department: form.department, designation: form.designation };
        if (form.password) updateData.password = form.password;
        await axios.put(`${API}/users/${editUser._id}`, updateData, { withCredentials: true });
        toast.success('User updated');
      } else {
        await axios.post(`${API}/users`, form, { withCredentials: true });
        toast.success('User created');
      }
      setDialogOpen(false);
      setEditUser(null);
      setForm({ name: '', email: '', password: '', role: 'ta', department: '', designation: '' });
      fetchUsers();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed');
    }
  };

  const handleEdit = (u) => {
    setEditUser(u);
    setForm({ name: u.name, email: u.email, password: '', role: u.role, department: u.department || '', designation: u.designation || '' });
    setDialogOpen(true);
  };

  const handleDelete = async (userId) => {
    try {
      await axios.delete(`${API}/users/${userId}`, { withCredentials: true });
      toast.success('User deleted');
      fetchUsers();
    } catch (err) { toast.error(err.response?.data?.detail || 'Failed'); }
  };

  const openCreate = () => {
    setEditUser(null);
    setForm({ name: '', email: '', password: '', role: 'ta', department: '', designation: '' });
    setDialogOpen(true);
  };

  if (user?.role !== 'admin') return <div className="p-8"><p>Access denied</p></div>;

  return (
    <div className="p-6 md:p-8 max-w-7xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-3xl font-bold tracking-tight mb-1" style={{ fontFamily: 'Manrope, sans-serif' }} data-testid="users-heading">User Management</h2>
          <p className="text-slate-500">Create and manage user accounts</p>
        </div>
        <Button onClick={openCreate} data-testid="create-user-button"><Plus size={18} className="mr-2" />Create User</Button>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent data-testid="user-dialog">
          <DialogHeader>
            <DialogTitle>{editUser ? 'Edit User' : 'Create User'}</DialogTitle>
            <DialogDescription>{editUser ? 'Update user details' : 'Create a new user account'}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2"><Label>Full Name</Label><Input data-testid="user-name-input" value={form.name} onChange={e => setForm({...form, name: e.target.value})} required /></div>
            {!editUser && <div className="space-y-2"><Label>Email</Label><Input data-testid="user-email-input" type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} required /></div>}
            <div className="space-y-2"><Label>{editUser ? 'New Password (leave blank to keep)' : 'Password'}</Label><Input data-testid="user-password-input" type="password" value={form.password} onChange={e => setForm({...form, password: e.target.value})} required={!editUser} /></div>
            <div className="space-y-2">
              <Label>Role</Label>
              <Select value={form.role} onValueChange={v => setForm({...form, role: v})}>
                <SelectTrigger data-testid="user-role-select"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="ta">Teaching Assistant</SelectItem>
                  <SelectItem value="student">Student</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2"><Label>Department</Label><Input data-testid="user-dept-input" value={form.department} onChange={e => setForm({...form, department: e.target.value})} /></div>
              <div className="space-y-2"><Label>Designation</Label><Input data-testid="user-desig-input" value={form.designation} onChange={e => setForm({...form, designation: e.target.value})} /></div>
            </div>
            <Button type="submit" className="w-full" data-testid="submit-user-button">{editUser ? 'Update' : 'Create'}</Button>
          </form>
        </DialogContent>
      </Dialog>

      <Card className="border-slate-200 rounded-sm" data-testid="users-table-card">
        <Table>
          <TableHeader><TableRow>
            <TableHead>Name</TableHead><TableHead>Email</TableHead><TableHead>Role</TableHead><TableHead>Department</TableHead><TableHead>Designation</TableHead><TableHead className="text-right">Actions</TableHead>
          </TableRow></TableHeader>
          <TableBody>
            {users.map(u => (
              <TableRow key={u._id} data-testid={`user-row-${u._id}`}>
                <TableCell className="font-medium">{u.name}</TableCell>
                <TableCell>{u.email}</TableCell>
                <TableCell><span className={`px-2 py-0.5 text-xs font-medium rounded-sm ${u.role === 'admin' ? 'bg-slate-900 text-white' : u.role === 'ta' ? 'bg-blue-100 text-blue-800' : 'bg-slate-100 text-slate-700'}`}>{u.role}</span></TableCell>
                <TableCell>{u.department || '-'}</TableCell>
                <TableCell>{u.designation || '-'}</TableCell>
                <TableCell className="text-right space-x-1">
                  <Button variant="ghost" size="sm" onClick={() => handleEdit(u)} data-testid={`edit-user-${u._id}`}><PencilSimple size={14} /></Button>
                  {u._id !== user._id && (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="sm" className="text-red-600" data-testid={`delete-user-${u._id}`}><Trash size={14} /></Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader><AlertDialogTitle>Delete {u.name}?</AlertDialogTitle><AlertDialogDescription>This action cannot be undone.</AlertDialogDescription></AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleDelete(u._id)} className="bg-red-600 hover:bg-red-700">Delete</AlertDialogAction>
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
    </div>
  );
};

export default UserManagement;
