import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeft } from '@phosphor-icons/react';
import { toast } from 'sonner';
import StudentsTab from '../components/class/StudentsTab';
import AttendanceTab from '../components/class/AttendanceTab';
import MarksTab from '../components/class/MarksTab';
import TAsTab from '../components/class/TAsTab';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const ClassDetail = () => {
  const { classId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [classData, setClassData] = useState(null);
  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [marks, setMarks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [attendanceDate, setAttendanceDate] = useState(new Date().toISOString().split('T')[0]);
  const [attendanceState, setAttendanceState] = useState({});
  const [availableTAs, setAvailableTAs] = useState([]);

  const fetchAll = useCallback(() => {
    Promise.all([
      axios.get(`${API}/classes/${classId}`, { withCredentials: true }),
      axios.get(`${API}/classes/${classId}/students`, { withCredentials: true }),
      axios.get(`${API}/classes/${classId}/attendance`, { withCredentials: true }),
      axios.get(`${API}/classes/${classId}/marks`, { withCredentials: true }),
      axios.get(`${API}/users?role=ta`, { withCredentials: true }),
    ]).then(([c, s, a, m, t]) => {
      setClassData(c.data);
      setStudents(s.data);
      setAttendance(a.data);
      setMarks(m.data);
      setAvailableTAs(t.data);
    }).catch(console.error).finally(() => setLoading(false));
  }, [classId]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  useEffect(() => {
    const attState = {};
    students.forEach(st => {
      const existing = attendance.find(at => at.student_id === st.id && at.date === attendanceDate);
      attState[st.id] = existing?.status === 'present';
    });
    setAttendanceState(attState);
  }, [attendanceDate, attendance, students]);

  const marksComponents = useMemo(() => [...new Set(marks.map(m => m.component))].sort(), [marks]);
  const canEdit = user?.role === 'admin' || user?.role === 'ta';
  const isAdmin = user?.role === 'admin';

  const downloadPDF = async (url, filename) => {
    try {
      const response = await axios.get(url, { withCredentials: true, responseType: 'blob' });
      const blobUrl = window.URL.createObjectURL(new Blob([response.data]));
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = filename;
      a.click();
      window.URL.revokeObjectURL(blobUrl);
    } catch { toast.error('PDF export failed'); }
  };

  const handleAddStudent = async (form) => {
    try {
      await axios.post(`${API}/classes/${classId}/students`, form, { withCredentials: true });
      toast.success('Student added');
      fetchAll();
    } catch (err) { toast.error(err.response?.data?.detail || 'Failed'); }
  };

  const handleDeleteStudent = async (studentId) => {
    try {
      await axios.delete(`${API}/classes/${classId}/students/${studentId}`, { withCredentials: true });
      toast.success('Student removed');
      fetchAll();
    } catch { toast.error('Failed'); }
  };

  const handleImportStudents = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    try {
      const { data } = await axios.post(`${API}/classes/${classId}/students/import`, formData, { withCredentials: true, headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success(data.message);
      fetchAll();
    } catch { toast.error('Import failed'); }
    e.target.value = '';
  };

  const handleSaveAttendance = async () => {
    const records = students.map(s => ({
      student_id: s.id, date: attendanceDate,
      status: attendanceState[s.id] ? 'present' : 'absent'
    }));
    try {
      await axios.post(`${API}/classes/${classId}/attendance`, records, { withCredentials: true });
      toast.success('Attendance saved');
      fetchAll();
    } catch { toast.error('Failed'); }
  };

  const handleSaveMarks = async (component, maxMarks, data) => {
    if (!component.trim()) { toast.error('Enter component name'); return; }
    const records = students.map(s => ({
      student_id: s.id, component, max_marks: maxMarks,
      obtained_marks: parseFloat(data[s.id] || 0)
    }));
    try {
      await axios.post(`${API}/classes/${classId}/marks`, records, { withCredentials: true });
      toast.success('Marks saved');
      fetchAll();
    } catch { toast.error('Failed'); }
  };

  const handleAssignTA = async (taId, perms) => {
    if (!taId) { toast.error('Select a TA'); return; }
    try {
      await axios.post(`${API}/classes/${classId}/ta-permissions`, { ta_user_id: taId, ...perms }, { withCredentials: true });
      toast.success('TA assigned');
      fetchAll();
    } catch { toast.error('Failed'); }
  };

  const handleRemoveTA = async (taId) => {
    try {
      await axios.delete(`${API}/classes/${classId}/ta-permissions/${taId}`, { withCredentials: true });
      toast.success('TA removed');
      fetchAll();
    } catch { toast.error('Failed'); }
  };

  if (loading) return <div className="p-8 text-center">Loading...</div>;

  return (
    <div className="p-6 md:p-8 max-w-7xl">
      <div className="flex items-center gap-4 mb-6">
        <Button variant="ghost" onClick={() => navigate('/teaching')} data-testid="back-to-teaching">
          <ArrowLeft size={20} />
        </Button>
        <div>
          <h2 className="text-2xl font-bold tracking-tight" style={{ fontFamily: 'Manrope, sans-serif' }} data-testid="class-heading">
            {classData?.code} - {classData?.name}
          </h2>
          <p className="text-sm text-slate-500">{classData?.semester} {classData?.year}</p>
        </div>
      </div>

      <Tabs defaultValue="students" className="space-y-4" data-testid="class-tabs">
        <TabsList>
          <TabsTrigger value="students" data-testid="tab-students">Students</TabsTrigger>
          <TabsTrigger value="attendance" data-testid="tab-attendance">Attendance</TabsTrigger>
          <TabsTrigger value="marks" data-testid="tab-marks">Marks</TabsTrigger>
          {isAdmin && <TabsTrigger value="tas" data-testid="tab-tas">TAs</TabsTrigger>}
        </TabsList>

        <TabsContent value="students" data-testid="students-content">
          <StudentsTab students={students} classId={classId} classData={classData} canEdit={canEdit} isAdmin={isAdmin}
            onAddStudent={handleAddStudent} onDeleteStudent={handleDeleteStudent} onImport={handleImportStudents} downloadPDF={downloadPDF} API={API} />
        </TabsContent>

        <TabsContent value="attendance" data-testid="attendance-content">
          <AttendanceTab students={students} attendance={attendance} attendanceDate={attendanceDate} setAttendanceDate={setAttendanceDate}
            attendanceState={attendanceState} setAttendanceState={setAttendanceState} canEdit={canEdit} onSave={handleSaveAttendance}
            classId={classId} classData={classData} downloadPDF={downloadPDF} API={API} />
        </TabsContent>

        <TabsContent value="marks" data-testid="marks-content">
          <MarksTab students={students} marks={marks} marksComponents={marksComponents} canEdit={canEdit}
            onSaveMarks={handleSaveMarks} classId={classId} classData={classData} downloadPDF={downloadPDF} API={API} />
        </TabsContent>

        {isAdmin && (
          <TabsContent value="tas" data-testid="tas-content">
            <TAsTab classData={classData} availableTAs={availableTAs} onAssignTA={handleAssignTA} onRemoveTA={handleRemoveTA} />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
};

export default ClassDetail;
