import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Trash, PencilSimple, FilePdf } from '@phosphor-icons/react';

const EMPTY_PUB = { title: '', journal_conference: '', authors: '', year: new Date().getFullYear(), category: 'Journal', status: 'Draft', doi: '', volume: '', pages: '', publisher: '', abstract: '', student_id: '', visible_on_website: true };

const PublicationsPanel = ({ publications, isAdmin, onSubmit, onDelete, downloadPDF, StatusBadge }) => {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editPub, setEditPub] = useState(null);
  const [form, setForm] = useState(EMPTY_PUB);

  const handleSubmit = async (e) => {
    e.preventDefault();
    await onSubmit(form, editPub?.id);
    setDialogOpen(false);
    setEditPub(null);
    setForm(EMPTY_PUB);
  };

  const openEdit = (p) => { setEditPub(p); setForm(p); setDialogOpen(true); };

  return (
    <Card className="border-slate-200 rounded-sm">
      <CardHeader className="flex flex-row items-center justify-between flex-wrap gap-2">
        <CardTitle>Publications ({publications.length})</CardTitle>
        <div className="flex gap-2">
          {publications.length > 0 && <Button variant="outline" size="sm" onClick={downloadPDF} data-testid="export-pubs-pdf"><FilePdf size={16} className="mr-1" />PDF</Button>}
          {isAdmin && (
            <Dialog open={dialogOpen} onOpenChange={v => { setDialogOpen(v); if(!v) setEditPub(null); }}>
              <DialogTrigger asChild><Button size="sm" data-testid="add-publication"><Plus size={16} className="mr-1" />Add</Button></DialogTrigger>
              <DialogContent className="max-w-lg" data-testid="pub-dialog">
                <DialogHeader><DialogTitle>{editPub ? 'Edit' : 'Add'} Publication</DialogTitle></DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-3 max-h-[70vh] overflow-y-auto">
                  <div className="space-y-2"><Label>Title</Label><Input data-testid="pub-title" value={form.title} onChange={e => setForm({...form, title: e.target.value})} required /></div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>Category</Label>
                      <Select value={form.category} onValueChange={v => setForm({...form, category: v})}><SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent><SelectItem value="Journal">Journal</SelectItem><SelectItem value="Conference">Conference</SelectItem><SelectItem value="Book Chapter">Book Chapter</SelectItem><SelectItem value="Book">Book</SelectItem><SelectItem value="Thesis">Thesis</SelectItem><SelectItem value="Other">Other</SelectItem></SelectContent>
                      </Select></div>
                    <div className="space-y-2"><Label>Status</Label><Select value={form.status} onValueChange={v => setForm({...form, status: v})}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Draft">Draft</SelectItem><SelectItem value="Submitted">Submitted</SelectItem><SelectItem value="Under Review">Under Review</SelectItem><SelectItem value="Accepted">Accepted</SelectItem><SelectItem value="Published">Published</SelectItem></SelectContent></Select></div>
                  </div>
                  <div className="space-y-2"><Label>Journal/Conference</Label><Input value={form.journal_conference} onChange={e => setForm({...form, journal_conference: e.target.value})} required /></div>
                  <div className="space-y-2"><Label>Authors</Label><Input value={form.authors} onChange={e => setForm({...form, authors: e.target.value})} required /></div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-2"><Label>Year</Label><Input type="number" value={form.year} onChange={e => setForm({...form, year: parseInt(e.target.value)})} /></div>
                    <div className="space-y-2"><Label>Volume</Label><Input value={form.volume} onChange={e => setForm({...form, volume: e.target.value})} /></div>
                    <div className="space-y-2"><Label>Pages</Label><Input value={form.pages} onChange={e => setForm({...form, pages: e.target.value})} /></div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>DOI</Label><Input value={form.doi} onChange={e => setForm({...form, doi: e.target.value})} /></div>
                    <div className="space-y-2"><Label>Publisher</Label><Input value={form.publisher} onChange={e => setForm({...form, publisher: e.target.value})} /></div>
                  </div>
                  <Button type="submit" className="w-full" data-testid="submit-pub">{editPub ? 'Update' : 'Create'}</Button>
                </form>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {publications.length === 0 ? <p className="text-center py-8 text-slate-500">No publications yet</p> : (
          <Table><TableHeader><TableRow><TableHead>Title</TableHead><TableHead>Category</TableHead><TableHead>Journal</TableHead><TableHead>Year</TableHead><TableHead>Status</TableHead>{isAdmin && <TableHead className="text-right">Actions</TableHead>}</TableRow></TableHeader>
            <TableBody>{publications.map(p => (
              <TableRow key={p.id} data-testid={`pub-row-${p.id}`}>
                <TableCell className="font-medium max-w-xs truncate">{p.title}</TableCell><TableCell><span className="px-2 py-0.5 text-xs bg-slate-100 rounded-sm">{p.category || 'Journal'}</span></TableCell><TableCell>{p.journal_conference}</TableCell><TableCell>{p.year}</TableCell><TableCell><StatusBadge status={p.status} /></TableCell>
                {isAdmin && <TableCell className="text-right space-x-1"><Button variant="ghost" size="sm" onClick={() => openEdit(p)}><PencilSimple size={14} /></Button><Button variant="ghost" size="sm" className="text-red-600" onClick={() => onDelete(p.id)}><Trash size={14} /></Button></TableCell>}
              </TableRow>
            ))}</TableBody></Table>
        )}
      </CardContent>
    </Card>
  );
};

export default PublicationsPanel;
