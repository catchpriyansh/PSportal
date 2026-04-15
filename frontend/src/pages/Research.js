import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Trash, PencilSimple } from '@phosphor-icons/react';
import { toast } from 'sonner';
import GrantsPanel from '../components/research/GrantsPanel';
import PublicationsPanel from '../components/research/PublicationsPanel';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const statusColors = { 'Draft': 'bg-slate-100 text-slate-700', 'Submitted': 'bg-blue-100 text-blue-800', 'Under Review': 'bg-amber-100 text-amber-800', 'Approved': 'bg-green-100 text-green-800', 'Rejected': 'bg-red-100 text-red-800', 'Active': 'bg-green-100 text-green-800', 'Completed': 'bg-slate-200 text-slate-700', 'Pending': 'bg-amber-100 text-amber-800', 'Published': 'bg-green-100 text-green-800', 'Accepted': 'bg-blue-100 text-blue-800', 'In Progress': 'bg-blue-100 text-blue-800' };
const StatusBadge = ({ status }) => <span className={`px-2 py-0.5 text-xs font-medium rounded-sm ${statusColors[status] || 'bg-slate-100 text-slate-700'}`}>{status}</span>;

const EMPTY_STUDENT = { name: '', email: '', program: 'PhD', thesis_title: '', research_area: '', supervisor: '', co_supervisor: '', enrollment_date: '', expected_completion: '', completion_date: '', roll_number: '', funding_source: '', status: 'Active', visible_on_website: true };

const Research = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [grants, setGrants] = useState([]);
  const [students, setStudents] = useState([]);
  const [milestones, setMilestones] = useState([]);
  const [meetings, setMeetings] = useState([]);
  const [publications, setPublications] = useState([]);
  const [studentDialog, setStudentDialog] = useState(false);
  const [milestoneDialog, setMilestoneDialog] = useState(false);
  const [meetingDialog, setMeetingDialog] = useState(false);
  const [editStudent, setEditStudent] = useState(null);
  const [selectedStudent, setSelectedStudent] = useState('');
  const [studentForm, setStudentForm] = useState(EMPTY_STUDENT);
  const [milestoneForm, setMilestoneForm] = useState({ student_id: '', title: '', deadline: '', status: 'Pending', notes: '' });
  const [meetingForm, setMeetingForm] = useState({ student_id: '', date: '', notes: '', action_items: '' });

  const fetchAll = useCallback(() => {
    Promise.all([
      axios.get(`${API}/research/grants`, { withCredentials: true }),
      axios.get(`${API}/research/students`, { withCredentials: true }),
      axios.get(`${API}/research/milestones`, { withCredentials: true }),
      axios.get(`${API}/research/meetings`, { withCredentials: true }),
      axios.get(`${API}/research/publications`, { withCredentials: true }),
    ]).then(([g, s, m, mt, p]) => {
      setGrants(g.data); setStudents(s.data); setMilestones(m.data); setMeetings(mt.data); setPublications(p.data);
    }).catch(console.error);
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const downloadPDF = async (url, filename) => {
    try {
      const r = await axios.get(url, { withCredentials: true, responseType: 'blob' });
      const a = document.createElement('a'); a.href = window.URL.createObjectURL(new Blob([r.data])); a.download = filename; a.click();
    } catch { toast.error('Export failed'); }
  };

  // Grant handlers
  const submitGrant = async (form, editId) => {
    try {
      if (editId) { await axios.put(`${API}/research/grants/${editId}`, form, { withCredentials: true }); toast.success('Updated'); }
      else { await axios.post(`${API}/research/grants`, form, { withCredentials: true }); toast.success('Created'); }
      fetchAll();
    } catch (err) { toast.error(err.response?.data?.detail || 'Failed'); }
  };
  const deleteGrant = async (id) => { await axios.delete(`${API}/research/grants/${id}`, { withCredentials: true }); toast.success('Deleted'); fetchAll(); };

  // Student handlers
  const submitStudent = async (e) => {
    e.preventDefault();
    try {
      if (editStudent) { await axios.put(`${API}/research/students/${editStudent.id}`, studentForm, { withCredentials: true }); toast.success('Updated'); }
      else { await axios.post(`${API}/research/students`, studentForm, { withCredentials: true }); toast.success('Created'); }
      setStudentDialog(false); setEditStudent(null); setStudentForm(EMPTY_STUDENT); fetchAll();
    } catch (err) { toast.error(err.response?.data?.detail || 'Failed'); }
  };
  const editStudentFn = (s) => { setEditStudent(s); setStudentForm(s); setStudentDialog(true); };
  const deleteStudent = async (id) => { await axios.delete(`${API}/research/students/${id}`, { withCredentials: true }); toast.success('Deleted'); fetchAll(); };

  // Milestone / Meeting handlers
  const submitMilestone = async (e) => { e.preventDefault(); await axios.post(`${API}/research/milestones`, milestoneForm, { withCredentials: true }); toast.success('Added'); setMilestoneDialog(false); setMilestoneForm({ student_id: '', title: '', deadline: '', status: 'Pending', notes: '' }); fetchAll(); };
  const deleteMilestone = async (id) => { await axios.delete(`${API}/research/milestones/${id}`, { withCredentials: true }); toast.success('Deleted'); fetchAll(); };
  const submitMeeting = async (e) => { e.preventDefault(); await axios.post(`${API}/research/meetings`, meetingForm, { withCredentials: true }); toast.success('Added'); setMeetingDialog(false); setMeetingForm({ student_id: '', date: '', notes: '', action_items: '' }); fetchAll(); };
  const deleteMeeting = async (id) => { await axios.delete(`${API}/research/meetings/${id}`, { withCredentials: true }); toast.success('Deleted'); fetchAll(); };

  // Publication handlers
  const submitPub = async (form, editId) => {
    try {
      if (editId) { await axios.put(`${API}/research/publications/${editId}`, form, { withCredentials: true }); toast.success('Updated'); }
      else { await axios.post(`${API}/research/publications`, form, { withCredentials: true }); toast.success('Created'); }
      fetchAll();
    } catch (err) { toast.error('Failed'); }
  };
  const deletePub = async (id) => { await axios.delete(`${API}/research/publications/${id}`, { withCredentials: true }); toast.success('Deleted'); fetchAll(); };

  const filteredMilestones = selectedStudent && selectedStudent !== 'all' ? milestones.filter(m => m.student_id === selectedStudent) : milestones;
  const filteredMeetings = selectedStudent && selectedStudent !== 'all' ? meetings.filter(m => m.student_id === selectedStudent) : meetings;
  const getStudentName = (id) => students.find(s => s.id === id)?.name || id;

  return (
    <div className="p-6 md:p-8 max-w-7xl">
      <div className="mb-6">
        <h2 className="text-3xl font-bold tracking-tight mb-1" style={{ fontFamily: 'Manrope, sans-serif' }} data-testid="research-heading">Research</h2>
        <p className="text-slate-500">Manage grants, students, milestones and publications</p>
      </div>

      <Tabs defaultValue="grants" className="space-y-4" data-testid="research-tabs">
        <TabsList>
          <TabsTrigger value="grants" data-testid="tab-grants">Grants</TabsTrigger>
          <TabsTrigger value="students" data-testid="tab-research-students">Students</TabsTrigger>
          <TabsTrigger value="milestones" data-testid="tab-milestones">Milestones</TabsTrigger>
          <TabsTrigger value="meetings" data-testid="tab-meetings">Meetings</TabsTrigger>
          <TabsTrigger value="publications" data-testid="tab-publications">Publications</TabsTrigger>
        </TabsList>

        <TabsContent value="grants">
          <GrantsPanel grants={grants} isAdmin={isAdmin} onSubmit={submitGrant} onDelete={deleteGrant}
            downloadPDF={() => downloadPDF(`${API}/research/grants/export-pdf`, 'grants.pdf')} StatusBadge={StatusBadge} />
        </TabsContent>

        {/* STUDENTS */}
        <TabsContent value="students">
          <Card className="border-slate-200 rounded-sm">
            <CardHeader className="flex flex-row items-center justify-between flex-wrap gap-2">
              <CardTitle>Research Students ({students.length})</CardTitle>
              {isAdmin && <Dialog open={studentDialog} onOpenChange={v => { setStudentDialog(v); if(!v) setEditStudent(null); }}><DialogTrigger asChild><Button size="sm" data-testid="add-research-student"><Plus size={16} className="mr-1" />Add Student</Button></DialogTrigger>
                <DialogContent className="max-w-lg" data-testid="research-student-dialog"><DialogHeader><DialogTitle>{editStudent ? 'Edit' : 'Add'} Student</DialogTitle></DialogHeader>
                  <form onSubmit={submitStudent} className="space-y-3 max-h-[70vh] overflow-y-auto">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-2"><Label>Name</Label><Input data-testid="rs-name" value={studentForm.name} onChange={e => setStudentForm({...studentForm, name: e.target.value})} required /></div>
                      <div className="space-y-2"><Label>Roll Number</Label><Input value={studentForm.roll_number} onChange={e => setStudentForm({...studentForm, roll_number: e.target.value})} /></div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-2"><Label>Email</Label><Input data-testid="rs-email" type="email" value={studentForm.email} onChange={e => setStudentForm({...studentForm, email: e.target.value})} /></div>
                      <div className="space-y-2"><Label>Program</Label><Select value={studentForm.program} onValueChange={v => setStudentForm({...studentForm, program: v})}><SelectTrigger data-testid="rs-program"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="PhD">PhD</SelectItem><SelectItem value="Postdoc">Postdoc</SelectItem><SelectItem value="MTech">MTech</SelectItem><SelectItem value="BTech">BTech</SelectItem></SelectContent></Select></div>
                    </div>
                    <div className="space-y-2"><Label>Thesis Title</Label><Input value={studentForm.thesis_title} onChange={e => setStudentForm({...studentForm, thesis_title: e.target.value})} /></div>
                    <div className="space-y-2"><Label>Research Area</Label><Input value={studentForm.research_area} onChange={e => setStudentForm({...studentForm, research_area: e.target.value})} placeholder="e.g., Pavement Materials" /></div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-2"><Label>Supervisor</Label><Input value={studentForm.supervisor} onChange={e => setStudentForm({...studentForm, supervisor: e.target.value})} /></div>
                      <div className="space-y-2"><Label>Co-Supervisor</Label><Input value={studentForm.co_supervisor} onChange={e => setStudentForm({...studentForm, co_supervisor: e.target.value})} /></div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-2"><Label>Enrollment</Label><Input type="date" value={studentForm.enrollment_date} onChange={e => setStudentForm({...studentForm, enrollment_date: e.target.value})} /></div>
                      <div className="space-y-2"><Label>Expected Completion</Label><Input type="date" value={studentForm.expected_completion} onChange={e => setStudentForm({...studentForm, expected_completion: e.target.value})} /></div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-2"><Label>Funding Source</Label><Input value={studentForm.funding_source} onChange={e => setStudentForm({...studentForm, funding_source: e.target.value})} placeholder="CSIR, UGC, Institute" /></div>
                      <div className="space-y-2"><Label>Status</Label><Select value={studentForm.status} onValueChange={v => setStudentForm({...studentForm, status: v})}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Active">Active</SelectItem><SelectItem value="Completed">Completed</SelectItem><SelectItem value="Discontinued">Discontinued</SelectItem></SelectContent></Select></div>
                    </div>
                    <Button type="submit" className="w-full" data-testid="submit-research-student">{editStudent ? 'Update' : 'Create'}</Button>
                  </form></DialogContent></Dialog>}
            </CardHeader>
            <CardContent>
              {students.length === 0 ? <p className="text-center py-8 text-slate-500">No students yet</p> : (
                <Table><TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Program</TableHead><TableHead>Research Area</TableHead><TableHead>Thesis</TableHead><TableHead>Status</TableHead>{isAdmin && <TableHead className="text-right">Actions</TableHead>}</TableRow></TableHeader>
                  <TableBody>{students.map(s => (
                    <TableRow key={s.id} data-testid={`rs-row-${s.id}`}><TableCell className="font-medium">{s.name}</TableCell><TableCell>{s.program}</TableCell><TableCell className="max-w-xs truncate text-sm">{s.research_area || '-'}</TableCell><TableCell className="max-w-xs truncate">{s.thesis_title || '-'}</TableCell><TableCell><StatusBadge status={s.status} /></TableCell>
                      {isAdmin && <TableCell className="text-right space-x-1"><Button variant="ghost" size="sm" onClick={() => editStudentFn(s)}><PencilSimple size={14} /></Button><Button variant="ghost" size="sm" className="text-red-600" onClick={() => deleteStudent(s.id)}><Trash size={14} /></Button></TableCell>}
                    </TableRow>
                  ))}</TableBody></Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* MILESTONES */}
        <TabsContent value="milestones">
          <Card className="border-slate-200 rounded-sm">
            <CardHeader className="flex flex-row items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-4">
                <CardTitle>Milestones</CardTitle>
                <Select value={selectedStudent} onValueChange={setSelectedStudent}>
                  <SelectTrigger className="w-48" data-testid="filter-student"><SelectValue placeholder="All students" /></SelectTrigger>
                  <SelectContent><SelectItem value="all">All Students</SelectItem>{students.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              {isAdmin && <Dialog open={milestoneDialog} onOpenChange={setMilestoneDialog}><DialogTrigger asChild><Button size="sm" data-testid="add-milestone"><Plus size={16} className="mr-1" />Add</Button></DialogTrigger>
                <DialogContent><DialogHeader><DialogTitle>Add Milestone</DialogTitle></DialogHeader>
                  <form onSubmit={submitMilestone} className="space-y-3">
                    <div className="space-y-2"><Label>Student</Label><Select value={milestoneForm.student_id} onValueChange={v => setMilestoneForm({...milestoneForm, student_id: v})}><SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger><SelectContent>{students.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent></Select></div>
                    <div className="space-y-2"><Label>Title</Label><Input value={milestoneForm.title} onChange={e => setMilestoneForm({...milestoneForm, title: e.target.value})} required /></div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-2"><Label>Deadline</Label><Input type="date" value={milestoneForm.deadline} onChange={e => setMilestoneForm({...milestoneForm, deadline: e.target.value})} /></div>
                      <div className="space-y-2"><Label>Status</Label><Select value={milestoneForm.status} onValueChange={v => setMilestoneForm({...milestoneForm, status: v})}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Pending">Pending</SelectItem><SelectItem value="In Progress">In Progress</SelectItem><SelectItem value="Completed">Completed</SelectItem></SelectContent></Select></div>
                    </div>
                    <div className="space-y-2"><Label>Notes</Label><Textarea value={milestoneForm.notes} onChange={e => setMilestoneForm({...milestoneForm, notes: e.target.value})} rows={2} /></div>
                    <Button type="submit" className="w-full">Add Milestone</Button>
                  </form></DialogContent></Dialog>}
            </CardHeader>
            <CardContent>
              {filteredMilestones.length === 0 ? <p className="text-center py-8 text-slate-500">No milestones</p> : (
                <Table><TableHeader><TableRow><TableHead>Student</TableHead><TableHead>Milestone</TableHead><TableHead>Deadline</TableHead><TableHead>Status</TableHead>{isAdmin && <TableHead className="text-right">Action</TableHead>}</TableRow></TableHeader>
                  <TableBody>{filteredMilestones.map(m => (
                    <TableRow key={m.id}><TableCell>{getStudentName(m.student_id)}</TableCell><TableCell>{m.title}</TableCell><TableCell>{m.deadline || '-'}</TableCell><TableCell><StatusBadge status={m.status} /></TableCell>
                      {isAdmin && <TableCell className="text-right"><Button variant="ghost" size="sm" className="text-red-600" onClick={() => deleteMilestone(m.id)}><Trash size={14} /></Button></TableCell>}
                    </TableRow>
                  ))}</TableBody></Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* MEETINGS */}
        <TabsContent value="meetings">
          <Card className="border-slate-200 rounded-sm">
            <CardHeader className="flex flex-row items-center justify-between flex-wrap gap-2">
              <CardTitle>Meeting Notes</CardTitle>
              {isAdmin && <Dialog open={meetingDialog} onOpenChange={setMeetingDialog}><DialogTrigger asChild><Button size="sm" data-testid="add-meeting"><Plus size={16} className="mr-1" />Add</Button></DialogTrigger>
                <DialogContent><DialogHeader><DialogTitle>Add Meeting</DialogTitle></DialogHeader>
                  <form onSubmit={submitMeeting} className="space-y-3">
                    <div className="space-y-2"><Label>Student</Label><Select value={meetingForm.student_id} onValueChange={v => setMeetingForm({...meetingForm, student_id: v})}><SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger><SelectContent>{students.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent></Select></div>
                    <div className="space-y-2"><Label>Date</Label><Input type="date" value={meetingForm.date} onChange={e => setMeetingForm({...meetingForm, date: e.target.value})} required /></div>
                    <div className="space-y-2"><Label>Notes</Label><Textarea value={meetingForm.notes} onChange={e => setMeetingForm({...meetingForm, notes: e.target.value})} rows={3} required /></div>
                    <div className="space-y-2"><Label>Action Items</Label><Textarea value={meetingForm.action_items} onChange={e => setMeetingForm({...meetingForm, action_items: e.target.value})} rows={2} /></div>
                    <Button type="submit" className="w-full">Add Meeting</Button>
                  </form></DialogContent></Dialog>}
            </CardHeader>
            <CardContent>
              {filteredMeetings.length === 0 ? <p className="text-center py-8 text-slate-500">No meetings</p> : (
                <div className="space-y-3">{filteredMeetings.map(m => (
                  <div key={m.id} className="p-4 border border-slate-200 rounded-sm">
                    <div className="flex justify-between items-start">
                      <div><p className="text-sm font-medium">{getStudentName(m.student_id)} - {m.date}</p><p className="text-sm text-slate-600 mt-1">{m.notes}</p>{m.action_items && <p className="text-xs text-slate-500 mt-1">Action: {m.action_items}</p>}</div>
                      {isAdmin && <Button variant="ghost" size="sm" className="text-red-600" onClick={() => deleteMeeting(m.id)}><Trash size={14} /></Button>}
                    </div>
                  </div>
                ))}</div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="publications">
          <PublicationsPanel publications={publications} isAdmin={isAdmin} onSubmit={submitPub} onDelete={deletePub}
            downloadPDF={() => downloadPDF(`${API}/research/publications/export-pdf`, 'publications.pdf')} StatusBadge={StatusBadge} />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Research;
