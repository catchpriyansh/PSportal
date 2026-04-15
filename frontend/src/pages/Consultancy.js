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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Plus, Trash, Eye } from '@phosphor-icons/react';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const Consultancy = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'admin';
  const [projects, setProjects] = useState([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({
    project_title: '', objective: '', methodology: '', industry_type: '',
    client_name: '', client_address: '', client_email: '', client_gst: '',
    po_number: '', nature: 'R&D&T', pi_name: '', pi_employee_id: '',
    co_pis: '', duration: '', start_date: '', end_date: '', status: 'Active'
  });

  const fetchProjects = useCallback(() => {
    axios.get(`${API}/consultancy/projects`, { withCredentials: true })
      .then(r => setProjects(r.data)).catch(console.error);
  }, []);

  useEffect(() => { fetchProjects(); }, [fetchProjects]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/consultancy/projects`, form, { withCredentials: true });
      toast.success('Project created');
      setDialogOpen(false);
      setForm({ project_title: '', objective: '', methodology: '', industry_type: '', client_name: '', client_address: '', client_email: '', client_gst: '', po_number: '', nature: 'R&D&T', pi_name: '', pi_employee_id: '', co_pis: '', duration: '', start_date: '', end_date: '', status: 'Active' });
      fetchProjects();
    } catch (err) { toast.error(err.response?.data?.detail || 'Failed'); }
  };

  const handleDelete = async (id) => {
    try {
      await axios.delete(`${API}/consultancy/projects/${id}`, { withCredentials: true });
      toast.success('Deleted');
      fetchProjects();
    } catch { toast.error('Failed'); }
  };

  const statusColors = { 'Active': 'bg-green-100 text-green-800', 'Completed': 'bg-slate-200 text-slate-700', 'Pending': 'bg-amber-100 text-amber-800', 'On Hold': 'bg-red-100 text-red-800' };

  if (!isAdmin) return <div className="p-8"><p>Admin access required</p></div>;

  return (
    <div className="p-6 md:p-8 max-w-7xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-3xl font-bold tracking-tight mb-1" style={{ fontFamily: 'Manrope, sans-serif' }} data-testid="consultancy-heading">Consultancy</h2>
          <p className="text-slate-500">Manage consultancy projects, costing and payments</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="add-consultancy-button"><Plus size={18} className="mr-2" />New Project</Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto" data-testid="consultancy-dialog">
            <DialogHeader>
              <DialogTitle>New Consultancy Project</DialogTitle>
              <DialogDescription>Annexure 1 - Consultancy Proposal Format</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-2"><Label>Project Title</Label><Input data-testid="cons-title" value={form.project_title} onChange={e => setForm({...form, project_title: e.target.value})} required /></div>
              <div className="space-y-2"><Label>Objective</Label><Textarea value={form.objective} onChange={e => setForm({...form, objective: e.target.value})} rows={2} /></div>
              <div className="space-y-2"><Label>Methodology</Label><Textarea value={form.methodology} onChange={e => setForm({...form, methodology: e.target.value})} rows={2} /></div>

              <div className="p-3 bg-slate-50 rounded-sm border border-slate-200 space-y-3">
                <h4 className="text-sm font-semibold">Client / Industry Details</h4>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2"><Label>Client Name</Label><Input data-testid="cons-client" value={form.client_name} onChange={e => setForm({...form, client_name: e.target.value})} required /></div>
                  <div className="space-y-2"><Label>Industry Type</Label><Input value={form.industry_type} onChange={e => setForm({...form, industry_type: e.target.value})} /></div>
                </div>
                <div className="space-y-2"><Label>Address</Label><Input value={form.client_address} onChange={e => setForm({...form, client_address: e.target.value})} /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2"><Label>Email</Label><Input type="email" value={form.client_email} onChange={e => setForm({...form, client_email: e.target.value})} /></div>
                  <div className="space-y-2"><Label>GST No.</Label><Input value={form.client_gst} onChange={e => setForm({...form, client_gst: e.target.value})} /></div>
                </div>
                <div className="space-y-2"><Label>PO/WO Number</Label><Input value={form.po_number} onChange={e => setForm({...form, po_number: e.target.value})} /></div>
              </div>

              <div className="p-3 bg-slate-50 rounded-sm border border-slate-200 space-y-3">
                <h4 className="text-sm font-semibold">PI & Co-PI Details</h4>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2"><Label>PI Name</Label><Input value={form.pi_name} onChange={e => setForm({...form, pi_name: e.target.value})} /></div>
                  <div className="space-y-2"><Label>Employee ID</Label><Input value={form.pi_employee_id} onChange={e => setForm({...form, pi_employee_id: e.target.value})} /></div>
                </div>
                <div className="space-y-2"><Label>Co-PIs (comma-separated)</Label><Input value={form.co_pis} onChange={e => setForm({...form, co_pis: e.target.value})} /></div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-2"><Label>Nature</Label>
                  <Select value={form.nature} onValueChange={v => setForm({...form, nature: v})}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="R&D&T">R&D&T</SelectItem><SelectItem value="Expert Advice">Expert Advice</SelectItem><SelectItem value="Testing">Testing</SelectItem></SelectContent>
                  </Select></div>
                <div className="space-y-2"><Label>Start Date</Label><Input type="date" value={form.start_date} onChange={e => setForm({...form, start_date: e.target.value})} /></div>
                <div className="space-y-2"><Label>End Date</Label><Input type="date" value={form.end_date} onChange={e => setForm({...form, end_date: e.target.value})} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>Duration</Label><Input value={form.duration} onChange={e => setForm({...form, duration: e.target.value})} placeholder="e.g., 6 months" /></div>
                <div className="space-y-2"><Label>Status</Label>
                  <Select value={form.status} onValueChange={v => setForm({...form, status: v})}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="Active">Active</SelectItem><SelectItem value="Completed">Completed</SelectItem><SelectItem value="Pending">Pending</SelectItem><SelectItem value="On Hold">On Hold</SelectItem></SelectContent>
                  </Select></div>
              </div>
              <Button type="submit" className="w-full" data-testid="create-consultancy-submit">Create Project</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {projects.length === 0 ? (
        <Card className="border-slate-200 rounded-sm"><CardContent className="py-12 text-center"><p className="text-slate-500">No consultancy projects yet</p></CardContent></Card>
      ) : (
        <Card className="border-slate-200 rounded-sm" data-testid="consultancy-table">
          <Table>
            <TableHeader><TableRow>
              <TableHead>Title</TableHead><TableHead>Client</TableHead><TableHead>PI</TableHead><TableHead>Nature</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Actions</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {projects.map(p => (
                <TableRow key={p.id} data-testid={`cons-row-${p.id}`}>
                  <TableCell className="font-medium max-w-xs truncate">{p.project_title}</TableCell>
                  <TableCell>{p.client_name}</TableCell>
                  <TableCell>{p.pi_name}</TableCell>
                  <TableCell>{p.nature}</TableCell>
                  <TableCell><span className={`px-2 py-0.5 text-xs font-medium rounded-sm ${statusColors[p.status] || 'bg-slate-100'}`}>{p.status}</span></TableCell>
                  <TableCell className="text-right space-x-1">
                    <Button variant="outline" size="sm" onClick={() => navigate(`/consultancy/${p.id}`)} data-testid={`view-cons-${p.id}`}>
                      <Eye size={14} className="mr-1" />Details
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild><Button variant="ghost" size="sm" className="text-red-600"><Trash size={14} /></Button></AlertDialogTrigger>
                      <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Delete this project?</AlertDialogTitle><AlertDialogDescription>All costing and payment data will be lost.</AlertDialogDescription></AlertDialogHeader>
                        <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={() => handleDelete(p.id)} className="bg-red-600 hover:bg-red-700">Delete</AlertDialogAction></AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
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

export default Consultancy;
