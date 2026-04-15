import React, { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plus, Trash } from '@phosphor-icons/react';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const COLLECTIONS = [
  { key: 'news', label: 'News / Events', fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'content', type: 'textarea', required: true },
    { name: 'category', type: 'select', options: ['news', 'event', 'vacancy', 'announcement'] },
    { name: 'date', type: 'date' },
    { name: 'link', type: 'text' },
    { name: 'pinned', type: 'switch' },
  ]},
  { key: 'talks', label: 'Talks & Lectures', fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'event', type: 'text', required: true },
    { name: 'date', type: 'date', required: true },
    { name: 'location', type: 'text' },
    { name: 'description', type: 'textarea' },
    { name: 'link', type: 'text' },
  ]},
  { key: 'responsibilities', label: 'Responsibilities', fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'organization', type: 'text' },
    { name: 'period', type: 'text' },
    { name: 'description', type: 'textarea' },
    { name: 'current', type: 'switch' },
  ]},
  { key: 'activities', label: 'Other Activities', fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'description', type: 'textarea' },
    { name: 'date', type: 'date' },
    { name: 'category', type: 'select', options: ['Workshop', 'Conference', 'Review', 'Other'] },
  ]},
  { key: 'gallery', label: 'Photo Gallery', fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'image_url', type: 'text', placeholder: 'Image URL (paste link)' },
    { name: 'caption', type: 'text' },
    { name: 'category', type: 'text' },
  ]},
];

const ContentManager = () => {
  const [data, setData] = useState({});
  const [dialogOpen, setDialogOpen] = useState(false);
  const [activeCollection, setActiveCollection] = useState(null);
  const [form, setForm] = useState({});

  const fetchAll = useCallback(() => {
    Promise.all(COLLECTIONS.map(c =>
      axios.get(`${API}/content/${c.key}`, { withCredentials: true }).catch(() => ({ data: [] }))
    )).then(results => {
      const newData = {};
      COLLECTIONS.forEach((c, i) => { newData[c.key] = results[i].data; });
      setData(newData);
    });
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const openAdd = (col) => {
    setActiveCollection(col);
    const initial = {};
    col.fields.forEach(f => {
      if (f.type === 'switch') initial[f.name] = false;
      else if (f.type === 'select') initial[f.name] = f.options?.[0] || '';
      else initial[f.name] = '';
    });
    setForm(initial);
    setDialogOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/content/${activeCollection.key}`, form, { withCredentials: true });
      toast.success('Added');
      setDialogOpen(false);
      fetchAll();
    } catch (err) { toast.error(err.response?.data?.detail || 'Failed'); }
  };

  const handleDelete = async (colKey, itemId) => {
    await axios.delete(`${API}/content/${colKey}/${itemId}`, { withCredentials: true });
    toast.success('Deleted');
    fetchAll();
  };

  return (
    <div className="p-6 md:p-8 max-w-7xl">
      <div className="mb-6">
        <h2 className="text-3xl font-bold tracking-tight mb-1" style={{ fontFamily: 'Manrope, sans-serif' }} data-testid="content-heading">Website Content</h2>
        <p className="text-slate-500">Manage news, talks, gallery, responsibilities and activities. Changes sync to website in real-time.</p>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          {activeCollection && (
            <>
              <DialogHeader><DialogTitle>Add {activeCollection.label}</DialogTitle></DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-3">
                {activeCollection.fields.map(f => (
                  <div key={f.name} className="space-y-2">
                    <Label className="capitalize">{f.name.replace(/_/g, ' ')}</Label>
                    {f.type === 'text' && <Input value={form[f.name] || ''} placeholder={f.placeholder || ''} onChange={e => setForm({...form, [f.name]: e.target.value})} required={f.required} />}
                    {f.type === 'textarea' && <Textarea value={form[f.name] || ''} onChange={e => setForm({...form, [f.name]: e.target.value})} rows={3} required={f.required} />}
                    {f.type === 'date' && <Input type="date" value={form[f.name] || ''} onChange={e => setForm({...form, [f.name]: e.target.value})} required={f.required} />}
                    {f.type === 'switch' && <Switch checked={!!form[f.name]} onCheckedChange={v => setForm({...form, [f.name]: v})} />}
                    {f.type === 'select' && (
                      <Select value={form[f.name] || ''} onValueChange={v => setForm({...form, [f.name]: v})}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>{f.options.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
                      </Select>
                    )}
                  </div>
                ))}
                <Button type="submit" className="w-full">Add</Button>
              </form>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Tabs defaultValue="news" data-testid="content-tabs">
        <TabsList className="flex-wrap h-auto gap-1">
          {COLLECTIONS.map(c => (
            <TabsTrigger key={c.key} value={c.key} data-testid={`tab-${c.key}`}>{c.label} ({(data[c.key] || []).length})</TabsTrigger>
          ))}
        </TabsList>

        {COLLECTIONS.map(col => (
          <TabsContent key={col.key} value={col.key}>
            <Card className="border-slate-200 rounded-sm">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>{col.label}</CardTitle>
                <Button size="sm" onClick={() => openAdd(col)} data-testid={`add-${col.key}`}><Plus size={16} className="mr-1" />Add</Button>
              </CardHeader>
              <CardContent>
                {(data[col.key] || []).length === 0 ? (
                  <p className="text-center py-8 text-slate-500">No items yet. Add content to show on your website.</p>
                ) : (
                  <Table>
                    <TableHeader><TableRow>
                      <TableHead>Title</TableHead>
                      <TableHead>{col.fields[1]?.name?.replace(/_/g, ' ') || 'Details'}</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow></TableHeader>
                    <TableBody>
                      {(data[col.key] || []).map(item => (
                        <TableRow key={item.id}>
                          <TableCell className="font-medium">{item.title}</TableCell>
                          <TableCell className="text-sm text-slate-600 max-w-xs truncate">{item[col.fields[1]?.name] || '-'}</TableCell>
                          <TableCell className="text-right">
                            <Button variant="ghost" size="sm" className="text-red-600" onClick={() => handleDelete(col.key, item.id)}>
                              <Trash size={14} />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
};

export default ContentManager;
