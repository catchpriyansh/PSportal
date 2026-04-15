import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Trash, PencilSimple, FilePdf } from '@phosphor-icons/react';

const EMPTY_GRANT = { title: '', funding_agency: '', amount: 0, status: 'Draft', pi_name: '', co_pis: '', start_date: '', end_date: '', description: '' };

const GrantsPanel = ({ grants, isAdmin, onSubmit, onDelete, downloadPDF, StatusBadge }) => {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editGrant, setEditGrant] = useState(null);
  const [form, setForm] = useState(EMPTY_GRANT);

  const handleSubmit = async (e) => {
    e.preventDefault();
    await onSubmit(form, editGrant?.id);
    setDialogOpen(false);
    setEditGrant(null);
    setForm(EMPTY_GRANT);
  };

  const openEdit = (g) => { setEditGrant(g); setForm(g); setDialogOpen(true); };
  const openCreate = () => { setEditGrant(null); setForm(EMPTY_GRANT); setDialogOpen(true); };

  return (
    <Card className="border-slate-200 rounded-sm">
      <CardHeader className="flex flex-row items-center justify-between flex-wrap gap-2">
        <CardTitle>Grant Proposals ({grants.length})</CardTitle>
        <div className="flex gap-2">
          {grants.length > 0 && <Button variant="outline" size="sm" onClick={downloadPDF} data-testid="export-grants-pdf"><FilePdf size={16} className="mr-1" />PDF</Button>}
          {isAdmin && (
            <Dialog open={dialogOpen} onOpenChange={v => { setDialogOpen(v); if(!v) setEditGrant(null); }}>
              <DialogTrigger asChild><Button size="sm" onClick={openCreate} data-testid="add-grant-button"><Plus size={16} className="mr-1" />Add Grant</Button></DialogTrigger>
              <DialogContent className="max-w-lg" data-testid="grant-dialog">
                <DialogHeader><DialogTitle>{editGrant ? 'Edit' : 'Add'} Grant</DialogTitle><DialogDescription>Grant proposal details</DialogDescription></DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-3 max-h-[70vh] overflow-y-auto">
                  <div className="space-y-2"><Label>Title</Label><Input data-testid="grant-title" value={form.title} onChange={e => setForm({...form, title: e.target.value})} required /></div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>Funding Agency</Label><Input data-testid="grant-agency" value={form.funding_agency} onChange={e => setForm({...form, funding_agency: e.target.value})} required /></div>
                    <div className="space-y-2"><Label>Amount</Label><Input data-testid="grant-amount" type="number" value={form.amount} onChange={e => setForm({...form, amount: parseFloat(e.target.value)})} required /></div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>PI Name</Label><Input data-testid="grant-pi" value={form.pi_name} onChange={e => setForm({...form, pi_name: e.target.value})} /></div>
                    <div className="space-y-2"><Label>Status</Label>
                      <Select value={form.status} onValueChange={v => setForm({...form, status: v})}><SelectTrigger data-testid="grant-status"><SelectValue /></SelectTrigger>
                        <SelectContent><SelectItem value="Draft">Draft</SelectItem><SelectItem value="Submitted">Submitted</SelectItem><SelectItem value="Under Review">Under Review</SelectItem><SelectItem value="Approved">Approved</SelectItem><SelectItem value="Rejected">Rejected</SelectItem></SelectContent>
                      </Select></div>
                  </div>
                  <div className="space-y-2"><Label>Co-PIs</Label><Input value={form.co_pis} onChange={e => setForm({...form, co_pis: e.target.value})} /></div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>Start Date</Label><Input type="date" value={form.start_date} onChange={e => setForm({...form, start_date: e.target.value})} /></div>
                    <div className="space-y-2"><Label>End Date</Label><Input type="date" value={form.end_date} onChange={e => setForm({...form, end_date: e.target.value})} /></div>
                  </div>
                  <div className="space-y-2"><Label>Description</Label><Textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})} rows={2} /></div>
                  <Button type="submit" className="w-full" data-testid="submit-grant">{editGrant ? 'Update' : 'Create'}</Button>
                </form>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {grants.length === 0 ? <p className="text-center py-8 text-slate-500">No grants yet</p> : (
          <Table><TableHeader><TableRow><TableHead>Title</TableHead><TableHead>Agency</TableHead><TableHead className="text-right">Amount</TableHead><TableHead>PI</TableHead><TableHead>Status</TableHead>{isAdmin && <TableHead className="text-right">Actions</TableHead>}</TableRow></TableHeader>
            <TableBody>{grants.map(g => (
              <TableRow key={g.id} data-testid={`grant-row-${g.id}`}>
                <TableCell className="font-medium max-w-xs truncate">{g.title}</TableCell><TableCell>{g.funding_agency}</TableCell><TableCell className="text-right">{g.amount.toLocaleString('en-IN')}</TableCell><TableCell>{g.pi_name}</TableCell><TableCell><StatusBadge status={g.status} /></TableCell>
                {isAdmin && <TableCell className="text-right space-x-1"><Button variant="ghost" size="sm" onClick={() => openEdit(g)}><PencilSimple size={14} /></Button><Button variant="ghost" size="sm" className="text-red-600" onClick={() => onDelete(g.id)}><Trash size={14} /></Button></TableCell>}
              </TableRow>
            ))}</TableBody></Table>
        )}
      </CardContent>
    </Card>
  );
};

export default GrantsPanel;
