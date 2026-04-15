import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  EnvelopeSimple, Phone, MapPin, GraduationCap, BookOpen, Users, Flask,
  Briefcase, LinkedinLogo, GithubLogo, XLogo, ArrowSquareOut, Lock,
  Megaphone, Microphone, Image, Handshake, Lightning, ArrowRight, List, X
} from '@phosphor-icons/react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const LOGO_LIGHT = 'https://customer-assets.emergentagent.com/job_research-teach/artifacts/o2tn65l6_Untitled-6.png';
const LOGO_DARK = 'https://customer-assets.emergentagent.com/job_research-teach/artifacts/4kisxqbi_Untitled-13.png';

const Portfolio = () => {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [pubs, setPubs] = useState([]);
  const [students, setStudents] = useState([]);
  const [grants, setGrants] = useState([]);
  const [consultancy, setConsultancy] = useState([]);
  const [courses, setCourses] = useState([]);
  const [news, setNews] = useState([]);
  const [talks, setTalks] = useState([]);
  const [responsibilities, setResponsibilities] = useState([]);
  const [activities, setActivities] = useState([]);
  const [gallery, setGallery] = useState([]);
  const [mobileNav, setMobileNav] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const fetchData = useCallback(() => {
    Promise.all([
      axios.get(`${API}/public/profile`), axios.get(`${API}/public/publications`),
      axios.get(`${API}/public/students`), axios.get(`${API}/public/grants`),
      axios.get(`${API}/public/consultancy`), axios.get(`${API}/public/courses`),
      axios.get(`${API}/public/news`).catch(() => ({ data: [] })),
      axios.get(`${API}/public/talks`).catch(() => ({ data: [] })),
      axios.get(`${API}/public/responsibilities`).catch(() => ({ data: [] })),
      axios.get(`${API}/public/activities`).catch(() => ({ data: [] })),
      axios.get(`${API}/public/gallery`).catch(() => ({ data: [] })),
    ]).then(([p, pub, st, gr, con, co, nw, tk, resp, act, gal]) => {
      setProfile(p.data); setPubs(pub.data); setStudents(st.data);
      setGrants(gr.data); setConsultancy(con.data); setCourses(co.data);
      setNews(nw.data); setTalks(tk.data); setResponsibilities(resp.data);
      setActivities(act.data); setGallery(gal.data);
    }).catch(console.error);
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handler, { passive: true });
    return () => window.removeEventListener('scroll', handler);
  }, []);

  const journals = useMemo(() => pubs.filter(p => p.category === 'Journal'), [pubs]);
  const conferences = useMemo(() => pubs.filter(p => p.category === 'Conference'), [pubs]);
  const bookPubs = useMemo(() => pubs.filter(p => ['Book', 'Book Chapter'].includes(p.category)), [pubs]);
  const phd = useMemo(() => students.filter(s => s.program === 'PhD'), [students]);
  const mtech = useMemo(() => students.filter(s => s.program === 'MTech'), [students]);
  const btech = useMemo(() => students.filter(s => s.program === 'BTech'), [students]);

  const navItems = ['About', 'Research', 'Publications', 'Students', 'Teaching', 'Talks', 'Service', 'Gallery', 'Contact'];
  const scrollTo = (id) => { document.getElementById(id.toLowerCase())?.scrollIntoView({ behavior: 'smooth' }); setMobileNav(false); };

  if (!profile) return (
    <div className="min-h-screen flex items-center justify-center bg-white">
      <div className="w-10 h-10 border-2 border-slate-200 border-t-blue-600 rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="min-h-screen bg-white overflow-x-hidden" style={{ fontFamily: "'IBM Plex Sans', sans-serif" }}>
      <style>{`
        @keyframes fadeUp { from { opacity:0; transform:translateY(24px); } to { opacity:1; transform:translateY(0); } }
        .anim-fade { animation: fadeUp 0.6s ease both; }
        .anim-d1 { animation-delay: 0.1s; }
        .anim-d2 { animation-delay: 0.2s; }
        .anim-d3 { animation-delay: 0.3s; }
        .anim-d4 { animation-delay: 0.4s; }
      `}</style>

      {/* ═══ HEADER ═══ */}
      <header className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${scrolled ? 'bg-white/90 backdrop-blur-md shadow-sm' : 'bg-transparent'}`} data-testid="portfolio-header">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between h-16">
          <a href="/" data-testid="portfolio-logo"><img src={LOGO_LIGHT} alt="PS" className="h-9" /></a>
          <nav className="hidden lg:flex items-center gap-1">
            {navItems.map(s => (
              <button key={s} onClick={() => scrollTo(s)} className="px-3 py-1.5 text-sm text-slate-600 hover:text-slate-900 font-medium transition-colors" data-testid={`nav-${s.toLowerCase()}`}>{s}</button>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => navigate('/login')} className="hidden sm:flex" data-testid="admin-login-button"><Lock size={14} className="mr-1.5" />Admin</Button>
            <button className="lg:hidden p-2" onClick={() => setMobileNav(!mobileNav)}>{mobileNav ? <X size={24} /> : <List size={24} />}</button>
          </div>
        </div>
        {/* Mobile nav */}
        {mobileNav && (
          <div className="lg:hidden bg-white border-t border-slate-100 shadow-lg">
            <div className="px-4 py-3 space-y-1">
              {navItems.map(s => (
                <button key={s} onClick={() => scrollTo(s)} className="block w-full text-left px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-sm">{s}</button>
              ))}
              <Button variant="outline" size="sm" onClick={() => navigate('/login')} className="w-full mt-2"><Lock size={14} className="mr-1.5" />Admin Panel</Button>
            </div>
          </div>
        )}
      </header>

      {/* ═══ HERO ═══ */}
      <section id="about" className="pt-28 sm:pt-32 pb-16 sm:pb-20 relative" data-testid="section-about">
        <div className="absolute inset-0 bg-gradient-to-b from-slate-50 to-white" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 relative">
          <div className="flex flex-col md:flex-row gap-8 md:gap-12 items-start">
            <div className="anim-fade flex-shrink-0">
              <img src={profile.avatar} alt={profile.name} className="w-36 h-36 sm:w-44 sm:h-44 rounded-sm object-cover border border-slate-200" data-testid="profile-avatar" />
            </div>
            <div className="flex-1 anim-fade anim-d1">
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight" style={{ fontFamily: 'Manrope, sans-serif' }} data-testid="profile-name">{profile.name}</h1>
              <p className="text-base sm:text-lg text-slate-600 mt-2">{profile.designation}</p>
              <p className="text-sm sm:text-base text-blue-700 font-medium">{profile.department}, {profile.institution}</p>
              <p className="text-sm text-slate-600 leading-relaxed mt-4 max-w-2xl">{profile.bio}</p>
              <div className="flex flex-wrap gap-2 mt-5">
                {[
                  { href: profile.social?.google_scholar, icon: GraduationCap, label: 'Scholar' },
                  { href: profile.social?.linkedin, icon: LinkedinLogo, label: 'LinkedIn' },
                  { href: profile.social?.github, icon: GithubLogo, label: 'GitHub' },
                  { href: profile.social?.twitter, icon: XLogo, label: 'X' },
                ].filter(s => s.href).map(s => (
                  <a key={s.label} href={s.href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 px-3 py-2 border border-slate-200 hover:border-slate-400 text-xs font-medium rounded-sm transition-all hover:-translate-y-0.5"><s.icon size={14} />{s.label}</a>
                ))}
              </div>
            </div>
          </div>
          {/* Quick stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-10 anim-fade anim-d2">
            {[
              { n: pubs.length, l: 'Publications' }, { n: students.length, l: 'Students' },
              { n: grants.length + consultancy.length, l: 'Projects' }, { n: courses.length, l: 'Courses' },
            ].map(s => (
              <div key={s.l} className="text-center py-4 border border-slate-200 rounded-sm bg-white">
                <div className="text-2xl sm:text-3xl font-bold tracking-tight" style={{ fontFamily: 'Manrope' }}>{s.n}</div>
                <div className="text-xs text-slate-500 mt-0.5">{s.l}</div>
              </div>
            ))}
          </div>
          {/* Education + Interests */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-12 anim-fade anim-d3">
            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-500 mb-3">Research Interests</h3>
              <ul className="space-y-1.5">{profile.interests?.map(i => <li key={i} className="flex items-start gap-2 text-sm text-slate-700"><span className="w-1.5 h-1.5 rounded-full bg-blue-600 mt-1.5 flex-shrink-0" />{i}</li>)}</ul>
            </div>
            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-500 mb-3">Education</h3>
              <div className="space-y-2">{profile.education?.map(e => <div key={e.degree} className="flex gap-2"><GraduationCap size={15} className="text-blue-600 mt-0.5 flex-shrink-0" /><div><p className="text-sm font-medium">{e.degree}, {e.year}</p><p className="text-xs text-slate-500">{e.institution}</p></div></div>)}</div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══ NEWS TICKER ═══ */}
      {news.length > 0 && (
        <div className="bg-slate-900 text-white" id="news" data-testid="section-news">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
            <div className="flex items-center gap-2 mb-6"><Megaphone size={22} weight="bold" className="text-amber-400" /><h2 className="text-xl sm:text-2xl font-bold" style={{ fontFamily: 'Manrope' }}>Latest Updates</h2></div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {news.slice(0, 6).map(n => (
                <div key={n.id} className={`p-4 rounded-sm border ${n.pinned ? 'border-amber-500/40 bg-slate-800' : 'border-slate-700 bg-slate-800/60'}`}>
                  {n.pinned && <span className="text-[10px] uppercase tracking-wider text-amber-400 font-bold">Pinned</span>}
                  <p className="font-medium text-sm">{n.title}</p>
                  <p className="text-xs text-slate-400 mt-1 line-clamp-2">{n.content}</p>
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-xs text-slate-500">{n.date}</span>
                    <span className="text-[10px] px-2 py-0.5 bg-slate-700 rounded-sm capitalize">{n.category}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ═══ RESEARCH / GRANTS ═══ */}
      <section id="research" className="py-14 sm:py-16" data-testid="section-research">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mb-6 flex items-center gap-2" style={{ fontFamily: 'Manrope' }}><Flask size={24} className="text-blue-600" />Research & Projects</h2>
          {grants.length === 0 && consultancy.length === 0 ? <p className="text-sm text-slate-500">Details will be updated from the admin portal.</p> : (
            <div className="space-y-2">{[...grants.map(g => ({...g, _k: `g-${g.id}`})), ...consultancy.map(c => ({...c, _k: `c-${c.id}`, title: c.project_title, funding_agency: c.client_name}))].map(g => (
              <div key={g._k} className="group flex items-start justify-between p-4 border border-slate-200 rounded-sm hover:border-slate-300 transition-all">
                <div className="flex-1 min-w-0"><p className="font-medium text-sm truncate">{g.title || g.project_title}</p><p className="text-xs text-slate-500 mt-0.5">{g.funding_agency || g.client_name}{g.start_date && ` | ${g.start_date} - ${g.end_date || 'ongoing'}`}</p></div>
                <span className={`ml-3 flex-shrink-0 px-2 py-0.5 text-xs font-medium rounded-sm ${g.status === 'Active' || g.status === 'Approved' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{g.status}</span>
              </div>
            ))}</div>
          )}
        </div>
      </section>

      {/* ═══ PUBLICATIONS ═══ */}
      <section id="publications" className="py-14 sm:py-16 bg-slate-50 border-y border-slate-100" data-testid="section-publications">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mb-6 flex items-center gap-2" style={{ fontFamily: 'Manrope' }}><BookOpen size={24} className="text-blue-600" />Publications <span className="text-base font-normal text-slate-500 ml-1">({pubs.length})</span></h2>
          {pubs.length === 0 ? <p className="text-sm text-slate-500">Add publications from admin portal.</p> : (
            <Tabs defaultValue="all" data-testid="pub-tabs">
              <TabsList className="flex-wrap h-auto gap-1 bg-white mb-5">
                <TabsTrigger value="all">All ({pubs.length})</TabsTrigger>
                {journals.length > 0 && <TabsTrigger value="j">Journals ({journals.length})</TabsTrigger>}
                {conferences.length > 0 && <TabsTrigger value="c">Conferences ({conferences.length})</TabsTrigger>}
                {bookPubs.length > 0 && <TabsTrigger value="b">Books ({bookPubs.length})</TabsTrigger>}
              </TabsList>
              {[{v:'all',d:pubs},{v:'j',d:journals},{v:'c',d:conferences},{v:'b',d:bookPubs}].map(t => (
                <TabsContent key={t.v} value={t.v}>
                  <div className="space-y-2">{t.d.map((p, idx) => (
                    <div key={p.id} className="p-4 bg-white border border-slate-200 rounded-sm">
                      <div className="flex items-start gap-3">
                        <span className="text-xs font-bold text-slate-400 mt-0.5 w-6 flex-shrink-0">[{idx+1}]</span>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm">{p.title}</p>
                          <p className="text-xs text-slate-600 mt-0.5">{p.authors}</p>
                          <p className="text-xs text-slate-500 mt-0.5"><em>{p.journal_conference}</em>{p.volume && `, Vol. ${p.volume}`}{p.pages && `, pp. ${p.pages}`} ({p.year})</p>
                          <div className="flex items-center gap-2 mt-1.5">
                            <span className="text-[10px] px-1.5 py-0.5 bg-slate-100 rounded-sm font-medium">{p.category}</span>
                            {p.doi && <a href={p.doi.startsWith('http') ? p.doi : `https://doi.org/${p.doi}`} target="_blank" rel="noreferrer" className="text-[11px] text-blue-600 hover:underline flex items-center gap-0.5"><ArrowSquareOut size={10} />DOI</a>}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}</div>
                </TabsContent>
              ))}
            </Tabs>
          )}
        </div>
      </section>

      {/* ═══ STUDENTS ═══ */}
      <section id="students" className="py-14 sm:py-16" data-testid="section-students">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mb-6 flex items-center gap-2" style={{ fontFamily: 'Manrope' }}><Users size={24} className="text-blue-600" />Research Students</h2>
          {students.length === 0 ? <p className="text-sm text-slate-500">Add students from admin portal.</p> : (
            <div className="space-y-8">
              {[{l:'PhD',d:phd},{l:'MTech',d:mtech},{l:'BTech',d:btech}].filter(g => g.d.length > 0).map(g => (
                <div key={g.l}>
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-500 mb-3">{g.l} Students ({g.d.length})</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {g.d.map(s => (
                      <div key={s.id} className="p-4 border border-slate-200 rounded-sm">
                        <div className="flex items-start justify-between">
                          <div className="min-w-0">
                            <p className="font-medium text-sm">{s.name}</p>
                            {s.thesis_title && <p className="text-xs text-slate-600 mt-1 italic line-clamp-2">"{s.thesis_title}"</p>}
                            {s.research_area && <p className="text-xs text-slate-500 mt-0.5">{s.research_area}</p>}
                          </div>
                          <span className={`ml-2 flex-shrink-0 px-2 py-0.5 text-[10px] font-medium rounded-sm ${s.status === 'Active' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{s.status}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ═══ TEACHING ═══ */}
      <section id="teaching" className="py-14 sm:py-16 bg-slate-50 border-y border-slate-100" data-testid="section-teaching">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mb-6 flex items-center gap-2" style={{ fontFamily: 'Manrope' }}><GraduationCap size={24} className="text-blue-600" />Courses Taught</h2>
          {courses.length === 0 ? <p className="text-sm text-slate-500">Add courses from admin portal.</p> : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {courses.map(c => (
                <div key={c.id} className={`p-4 bg-white border border-slate-200 rounded-sm transition-all hover:-translate-y-0.5 hover:shadow-sm ${c.archived ? 'opacity-50' : ''}`}>
                  <span className="text-xs font-bold text-blue-700">{c.code}</span>
                  <p className="font-medium text-sm mt-0.5">{c.name}</p>
                  <p className="text-xs text-slate-500 mt-1">{c.semester} {c.year}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ═══ TALKS ═══ */}
      {talks.length > 0 && (
        <section id="talks" className="py-14 sm:py-16" data-testid="section-talks">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mb-6 flex items-center gap-2" style={{ fontFamily: 'Manrope' }}><Microphone size={24} className="text-blue-600" />Talks & Lectures</h2>
            <div className="space-y-2">{talks.map(t => (
              <div key={t.id} className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 p-4 border border-slate-200 rounded-sm">
                <div className="min-w-0"><p className="font-medium text-sm">{t.title}</p><p className="text-xs text-slate-500 mt-0.5">{t.event}{t.location && ` | ${t.location}`}</p></div>
                <span className="text-xs text-slate-400 flex-shrink-0">{t.date}</span>
              </div>
            ))}</div>
          </div>
        </section>
      )}

      {/* ═══ SERVICE ═══ */}
      {responsibilities.length > 0 && (
        <section id="service" className="py-14 sm:py-16 bg-slate-50 border-y border-slate-100" data-testid="section-responsibilities">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mb-6 flex items-center gap-2" style={{ fontFamily: 'Manrope' }}><Handshake size={24} className="text-blue-600" />Responsibilities & Service</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{responsibilities.map(r => (
              <div key={r.id} className="p-4 bg-white border border-slate-200 rounded-sm flex justify-between items-start gap-2">
                <div><p className="font-medium text-sm">{r.title}</p>{r.organization && <p className="text-xs text-slate-500 mt-0.5">{r.organization}</p>}{r.description && <p className="text-xs text-slate-600 mt-1">{r.description}</p>}</div>
                <span className="text-xs text-slate-400 whitespace-nowrap">{r.current ? 'Current' : r.period}</span>
              </div>
            ))}</div>
          </div>
        </section>
      )}

      {/* ═══ ACTIVITIES ═══ */}
      {activities.length > 0 && (
        <section id="activities" className="py-14 sm:py-16" data-testid="section-activities">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mb-6 flex items-center gap-2" style={{ fontFamily: 'Manrope' }}><Lightning size={24} className="text-blue-600" />Other Activities</h2>
            <div className="space-y-2">{activities.map(a => (
              <div key={a.id} className="flex items-start justify-between gap-2 p-4 border border-slate-200 rounded-sm">
                <div><p className="font-medium text-sm">{a.title}</p>{a.description && <p className="text-xs text-slate-600 mt-1">{a.description}</p>}</div>
                <span className="text-xs text-slate-400 whitespace-nowrap">{a.date}</span>
              </div>
            ))}</div>
          </div>
        </section>
      )}

      {/* ═══ GALLERY ═══ */}
      {gallery.length > 0 && (
        <section id="gallery" className="py-14 sm:py-16 bg-slate-50 border-y border-slate-100" data-testid="section-gallery">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mb-6 flex items-center gap-2" style={{ fontFamily: 'Manrope' }}><Image size={24} className="text-blue-600" />Gallery</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {gallery.map(g => (
                <div key={g.id} className="aspect-square bg-slate-200 rounded-sm overflow-hidden relative group cursor-pointer">
                  {g.image_url ? <img src={g.image_url} alt={g.title} className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" /> : <div className="w-full h-full flex items-center justify-center text-slate-400"><Image size={32} /></div>}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-3">
                    <p className="text-white text-xs font-medium">{g.title}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ═══ CONTACT ═══ */}
      <section id="contact" className="py-14 sm:py-16" data-testid="section-contact">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mb-6" style={{ fontFamily: 'Manrope' }}>Get in Touch</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { icon: EnvelopeSimple, lbl: 'Email', val: profile.contact?.email, href: `mailto:${profile.contact?.email}` },
              { icon: Phone, lbl: 'Phone', val: profile.contact?.phone },
              { icon: MapPin, lbl: 'Office', val: profile.contact?.office },
              { icon: MapPin, lbl: 'Address', val: profile.contact?.address },
            ].map(c => (
              <div key={c.lbl} className="flex gap-3 p-4 border border-slate-200 rounded-sm">
                <c.icon size={18} className="text-blue-600 mt-0.5 flex-shrink-0" />
                <div><p className="text-[11px] uppercase tracking-wider text-slate-400 font-medium">{c.lbl}</p>{c.href ? <a href={c.href} className="text-sm text-blue-700 hover:underline">{c.val}</a> : <p className="text-sm">{c.val}</p>}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══ FOOTER ═══ */}
      <footer className="bg-slate-900 text-white py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
            <a href="/" className="flex items-center gap-4">
              <img src={LOGO_DARK} alt="PS" className="h-12" />
              <div><p className="text-sm font-medium">{profile.name}</p><p className="text-xs text-slate-400">{profile.designation}, {profile.institution}</p></div>
            </a>
            <div className="flex items-center gap-4">
              {[
                { href: profile.social?.google_scholar, icon: GraduationCap },
                { href: profile.social?.linkedin, icon: LinkedinLogo },
                { href: profile.social?.github, icon: GithubLogo },
              ].filter(s => s.href).map(s => <a key={s.href} href={s.href} target="_blank" rel="noreferrer" className="text-slate-400 hover:text-white transition-colors"><s.icon size={20} /></a>)}
            </div>
          </div>
          <div className="mt-6 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-2">
            <p className="text-xs text-slate-500">Created by Prof Priyansh Singh (priyansh@iiti.ac.in)</p>
            <Button variant="ghost" size="sm" className="text-slate-500 hover:text-white text-xs" onClick={() => navigate('/login')}>Admin Panel</Button>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Portfolio;
