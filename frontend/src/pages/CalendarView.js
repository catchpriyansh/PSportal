import React, { useEffect, useState, useCallback, useMemo } from 'react';
import axios from 'axios';
import { Calendar } from '@/components/ui/calendar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Target, CalendarBlank, Briefcase, Flask, Megaphone, Users } from '@phosphor-icons/react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const TYPE_CONFIG = {
  milestone: { label: 'Milestone', color: 'bg-violet-500', textColor: 'text-violet-700', bgLight: 'bg-violet-50', icon: Target },
  meeting: { label: 'Meeting', color: 'bg-blue-500', textColor: 'text-blue-700', bgLight: 'bg-blue-50', icon: Users },
  grant: { label: 'Grant End', color: 'bg-amber-500', textColor: 'text-amber-700', bgLight: 'bg-amber-50', icon: Flask },
  'grant-start': { label: 'Grant Start', color: 'bg-emerald-500', textColor: 'text-emerald-700', bgLight: 'bg-emerald-50', icon: Flask },
  consultancy: { label: 'Consultancy', color: 'bg-rose-500', textColor: 'text-rose-700', bgLight: 'bg-rose-50', icon: Briefcase },
  event: { label: 'Event', color: 'bg-cyan-500', textColor: 'text-cyan-700', bgLight: 'bg-cyan-50', icon: Megaphone },
};

const CalendarView = () => {
  const [events, setEvents] = useState([]);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [filterType, setFilterType] = useState('all');

  const fetchEvents = useCallback(() => {
    axios.get(`${API}/calendar/events`, { withCredentials: true })
      .then(r => setEvents(r.data))
      .catch(console.error);
  }, []);

  useEffect(() => { fetchEvents(); }, [fetchEvents]);

  const filtered = useMemo(() => {
    if (filterType === 'all') return events;
    return events.filter(e => e.type === filterType);
  }, [events, filterType]);

  const eventDates = useMemo(() => {
    const map = {};
    filtered.forEach(e => {
      if (e.date) {
        const key = e.date;
        if (!map[key]) map[key] = [];
        map[key].push(e);
      }
    });
    return map;
  }, [filtered]);

  const selectedDateStr = selectedDate ? `${selectedDate.getFullYear()}-${String(selectedDate.getMonth() + 1).padStart(2, '0')}-${String(selectedDate.getDate()).padStart(2, '0')}` : '';
  const selectedEvents = eventDates[selectedDateStr] || [];

  // Dates that have events (for calendar highlighting)
  const highlightDates = useMemo(() => {
    return Object.keys(eventDates).map(d => {
      const [y, m, day] = d.split('-').map(Number);
      return new Date(y, m - 1, day);
    });
  }, [eventDates]);

  // Upcoming events (next 30 days)
  const today = new Date().toISOString().split('T')[0];
  const upcoming = useMemo(() => filtered.filter(e => e.date >= today).slice(0, 15), [filtered, today]);

  // Overdue milestones
  const overdue = useMemo(() => filtered.filter(e => e.date < today && e.type === 'milestone' && e.status !== 'Completed'), [filtered, today]);

  const typeCounts = useMemo(() => {
    const counts = {};
    events.forEach(e => { counts[e.type] = (counts[e.type] || 0) + 1; });
    return counts;
  }, [events]);

  return (
    <div className="p-6 md:p-8 max-w-7xl">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-2">
        <div>
          <h2 className="text-3xl font-bold tracking-tight mb-1" style={{ fontFamily: 'Manrope, sans-serif' }} data-testid="calendar-heading">Calendar</h2>
          <p className="text-slate-500">Deadlines, meetings, milestones and events</p>
        </div>
        <Select value={filterType} onValueChange={setFilterType}>
          <SelectTrigger className="w-44" data-testid="calendar-filter"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Events ({events.length})</SelectItem>
            {Object.entries(TYPE_CONFIG).map(([k, v]) => typeCounts[k] ? <SelectItem key={k} value={k}>{v.label} ({typeCounts[k]})</SelectItem> : null)}
          </SelectContent>
        </Select>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-3 mb-5">
        {Object.entries(TYPE_CONFIG).map(([k, v]) => (
          <div key={k} className="flex items-center gap-1.5 text-xs">
            <span className={`w-2.5 h-2.5 rounded-full ${v.color}`} />
            <span className="text-slate-600">{v.label}</span>
          </div>
        ))}
      </div>

      {/* Overdue alert */}
      {overdue.length > 0 && (
        <Card className="border-red-200 bg-red-50 rounded-sm mb-5" data-testid="overdue-alert">
          <CardContent className="py-3 px-4">
            <p className="text-sm font-medium text-red-800">Overdue Milestones ({overdue.length})</p>
            <div className="mt-1 space-y-1">
              {overdue.map(e => (
                <p key={e.id} className="text-xs text-red-700">{e.date} - {e.title} ({e.detail})</p>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Calendar */}
        <Card className="border-slate-200 rounded-sm lg:col-span-1">
          <CardContent className="p-4">
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={(d) => d && setSelectedDate(d)}
              modifiers={{ hasEvent: highlightDates }}
              modifiersClassNames={{ hasEvent: 'bg-blue-100 font-bold text-blue-900 rounded-sm' }}
              className="w-full"
              data-testid="calendar-widget"
            />
            {/* Selected date events */}
            <div className="mt-4 border-t border-slate-200 pt-3">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                {selectedDate ? selectedDate.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : 'Select a date'}
              </p>
              {selectedEvents.length === 0 ? (
                <p className="text-xs text-slate-400">No events on this date</p>
              ) : (
                <div className="space-y-2">
                  {selectedEvents.map(e => {
                    const cfg = TYPE_CONFIG[e.type] || TYPE_CONFIG.event;
                    return (
                      <div key={e.id} className={`p-2.5 rounded-sm ${cfg.bgLight} border border-slate-200`}>
                        <div className="flex items-start gap-2">
                          <span className={`w-2 h-2 rounded-full ${cfg.color} mt-1 flex-shrink-0`} />
                          <div className="min-w-0">
                            <p className={`text-xs font-medium ${cfg.textColor}`}>{e.title}</p>
                            {e.detail && <p className="text-[11px] text-slate-500 mt-0.5 truncate">{e.detail}</p>}
                            {e.status && <span className="text-[10px] px-1.5 py-0.5 bg-white rounded-sm mt-1 inline-block">{e.status}</span>}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Upcoming Events */}
        <Card className="border-slate-200 rounded-sm lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-sm">Upcoming Events & Deadlines</CardTitle>
          </CardHeader>
          <CardContent>
            {upcoming.length === 0 ? (
              <p className="text-center py-8 text-slate-500 text-sm">No upcoming events. Add milestones, meetings, or grant deadlines from the Research module.</p>
            ) : (
              <div className="space-y-2">
                {upcoming.map(e => {
                  const cfg = TYPE_CONFIG[e.type] || TYPE_CONFIG.event;
                  const Icon = cfg.icon;
                  const daysUntil = Math.ceil((new Date(e.date) - new Date()) / 86400000);
                  return (
                    <div key={e.id} className="flex items-start gap-3 p-3 border border-slate-200 rounded-sm hover:bg-slate-50 transition-colors" data-testid={`event-${e.id}`}>
                      <div className={`w-8 h-8 rounded-sm ${cfg.bgLight} flex items-center justify-center flex-shrink-0`}>
                        <Icon size={16} className={cfg.textColor} weight="bold" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-sm font-medium truncate">{e.title}</p>
                            {e.detail && <p className="text-xs text-slate-500 mt-0.5 truncate">{e.detail}</p>}
                          </div>
                          <div className="flex-shrink-0 text-right">
                            <p className="text-xs font-medium">{e.date}</p>
                            <p className={`text-[10px] mt-0.5 ${daysUntil <= 3 ? 'text-red-600 font-semibold' : daysUntil <= 7 ? 'text-amber-600' : 'text-slate-400'}`}>
                              {daysUntil === 0 ? 'Today' : daysUntil === 1 ? 'Tomorrow' : `${daysUntil}d left`}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 mt-1.5">
                          <span className={`text-[10px] px-1.5 py-0.5 rounded-sm ${cfg.bgLight} ${cfg.textColor} font-medium`}>{cfg.label}</span>
                          {e.status && <span className="text-[10px] px-1.5 py-0.5 bg-slate-100 rounded-sm">{e.status}</span>}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default CalendarView;
