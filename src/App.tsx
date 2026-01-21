import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { 
  Users, 
  Clock, 
  ShieldCheck, 
  FileSpreadsheet, 
  Plus, 
  Search, 
  Download,
  Calendar,
  UserCheck,
  AlertCircle,
  AlertTriangle,
  UserPlus,
  Filter,
  Trash2,
  Info,
  LogOut,
  Menu,
  X
} from 'lucide-react';
import { CLASS_SLOTS, CORE_TEAM_MEMBERS, VOLUNTEER_TEAMS, YEARS, DEPARTMENTS } from './constants';
import { Volunteer } from './types';
import { calculateEligibleSlots } from './utils/attendanceLogic';
import { fetchVolunteers, createVolunteer, deleteVolunteer, fetchAttendance, createAttendance, deleteAttendance, type AttendanceRecordResponse } from './api';
import Login from './Login';

type Auth = { token: string; admin: { id: string; email: string; name: string } };

const App: React.FC = () => {
  const [auth, setAuthState] = useState<Auth | null>(() => {
    try {
      const s = localStorage.getItem('auth');
      return s ? JSON.parse(s) : null;
    } catch { return null; }
  });
  const setAuth = useCallback((a: Auth | null) => {
    setAuthState(a);
    if (a) localStorage.setItem('auth', JSON.stringify(a));
    else localStorage.removeItem('auth');
  }, []);

  useEffect(() => {
    const onLogout = () => setAuth(null);
    window.addEventListener('auth-logout', onLogout);
    return () => window.removeEventListener('auth-logout', onLogout);
  }, [setAuth]);

  // State for data (admin-scoped, from API) — hooks must run before any conditional return
  const [volunteers, setVolunteers] = useState<Volunteer[]>([]);
  const [records, setRecords] = useState<AttendanceRecordResponse[]>([]);
  
  // UI States
  const [searchTerm, setSearchTerm] = useState("");
  const [teamFilter, setTeamFilter] = useState("all");
  const [showAttendanceForm, setShowAttendanceForm] = useState(false);
  const [showVolunteerForm, setShowVolunteerForm] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [recordToDelete, setRecordToDelete] = useState<AttendanceRecordResponse | null>(null);
  const [volunteerToDelete, setVolunteerToDelete] = useState<Volunteer | null>(null);
  const [deleteAttendanceError, setDeleteAttendanceError] = useState("");
  const [deleteVolunteerError, setDeleteVolunteerError] = useState("");
  const [volunteerError, setVolunteerError] = useState("");
  const [attendanceError, setAttendanceError] = useState("");

  // Volunteer Form State
  const [newVolunteer, setNewVolunteer] = useState({
    name: "",
    teamId: VOLUNTEER_TEAMS[0].id,
    rollNo: "",
    registrationNo: "",
    year: YEARS[0],
    department: DEPARTMENTS[0],
  });
  const [departmentOther, setDepartmentOther] = useState("");

  // Attendance Form State
  const [attendanceData, setAttendanceData] = useState({
    volunteerId: "",
    date: new Date().toISOString().split('T')[0],
    startTime: "09:30",
    endTime: "13:30",
    coreTeamMember: CORE_TEAM_MEMBERS[0]
  });

  const loadVolunteers = useCallback(async () => {
    try {
      const v = await fetchVolunteers();
      setVolunteers(v);
    } catch {
      setVolunteers([]);
    }
  }, []);
  const loadRecords = useCallback(async () => {
    try {
      const r = await fetchAttendance();
      setRecords(r);
    } catch {
      setRecords([]);
    }
  }, []);

  useEffect(() => {
    if (!auth?.admin?.id) return;
    loadVolunteers();
    loadRecords();
  }, [auth?.admin?.id, loadVolunteers, loadRecords]);

  // Calculate stats
  const stats = useMemo(() => {
    const totalClasses = records.reduce((sum, r) => sum + r.eligibleSlots.length, 0);
    return {
      totalRecords: records.length,
      totalClassesMarked: totalClasses,
      totalVolunteers: volunteers.length,
    };
  }, [records, volunteers]);

  if (!auth) return <Login onSuccess={(d) => setAuth(d)} />;

  // Actions
  const handleAddVolunteer = async (e: React.FormEvent) => {
    e.preventDefault();
    setVolunteerError("");
    try {
      await createVolunteer({
        name: newVolunteer.name,
        teamId: newVolunteer.teamId,
        rollNo: newVolunteer.rollNo || undefined,
        registrationNo: newVolunteer.registrationNo || undefined,
        year: newVolunteer.year || undefined,
        department: newVolunteer.department === "Other" ? (departmentOther?.trim() || undefined) : (newVolunteer.department || undefined),
      });
      setNewVolunteer({
        name: "",
        teamId: VOLUNTEER_TEAMS[0].id,
        rollNo: "",
        registrationNo: "",
        year: YEARS[0],
        department: DEPARTMENTS[0],
      });
      setDepartmentOther("");
      setShowVolunteerForm(false);
      loadVolunteers();
    } catch (err) {
      setVolunteerError(err instanceof Error ? err.message : "Failed to add volunteer");
    }
  };

  const handleMarkAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    setAttendanceError("");
    try {
      await createAttendance({
        volunteerId: attendanceData.volunteerId,
        date: attendanceData.date,
        startTime: attendanceData.startTime,
        endTime: attendanceData.endTime,
        coreTeamMember: attendanceData.coreTeamMember,
      });
      setShowAttendanceForm(false);
      setAttendanceData((prev) => ({ ...prev, volunteerId: "" }));
      loadRecords();
    } catch (err) {
      setAttendanceError(err instanceof Error ? err.message : "Failed to mark attendance");
    }
  };

  const handleDeleteVolunteer = async (id: string) => {
    setDeleteVolunteerError("");
    try {
      await deleteVolunteer(id);
      loadVolunteers();
      setVolunteerToDelete(null);
    } catch (err) {
      setDeleteVolunteerError(err instanceof Error ? err.message : "Failed to delete volunteer");
    }
  };

  const handleDeleteAttendance = async (id: string) => {
    setDeleteAttendanceError("");
    try {
      await deleteAttendance(id);
      loadRecords();
      setRecordToDelete(null);
    } catch (err) {
      setDeleteAttendanceError(err instanceof Error ? err.message : "Failed to delete attendance record");
    }
  };

  const filteredRecords = records.filter(r => {
    const matchesSearch = r.volunteerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        r.coreTeamMember.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesTeam = teamFilter === "all" || r.volunteerTeam.toLowerCase() === teamFilter.toLowerCase();
    return matchesSearch && matchesTeam;
  });

  return (
    <div className="min-h-screen pb-12 bg-black">
      {/* Header */}
      <header className="bg-black/95 border-b border-white/60 sticky top-0 z-10 no-print backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-14 sm:h-16">
            <div className="flex items-center gap-2 min-w-0">
              <img src="/logo2.png" alt="Signifiya" className="w-8 h-8 sm:w-9 sm:h-9 object-contain shrink-0" />
              <div className="hidden sm:block min-w-0">
                <h1 className="text-xl font-bold text-slate-100 leading-tight truncate">Signifiya</h1>
                <p className="text-[10px] text-indigo-400 font-bold uppercase tracking-tighter">Academic Attendance System</p>
              </div>
              <h1 className="text-lg font-bold text-slate-100 sm:hidden truncate">Signifiya</h1>
            </div>
            
            {/* Desktop nav */}
            <div className="hidden md:flex items-center gap-2 lg:gap-3">
              <span className="text-slate-400 text-sm hidden lg:inline truncate max-w-[120px]">{auth.admin.name}</span>
              <button 
                onClick={() => { setVolunteerError(""); setShowVolunteerForm(true); }}
                className="text-slate-300 hover:text-indigo-400 px-2 py-2 lg:px-3 rounded-lg flex items-center gap-2 text-sm font-semibold transition-all border border-transparent hover:border-white/50"
              >
                <UserPlus className="w-4 h-4 shrink-0" />
                <span className="hidden lg:inline">Volunteer Registry</span>
              </button>
              <button 
                onClick={() => { setAttendanceError(""); setShowAttendanceForm(true); }}
                className="bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-2 lg:px-4 rounded-lg flex items-center gap-2 text-sm font-semibold transition-colors shadow-sm"
              >
                <Plus className="w-4 h-4 shrink-0" />
                Mark Attendance
              </button>
              <button 
                onClick={() => setAuth(null)}
                className="text-slate-400 hover:text-slate-200 p-2 rounded-lg flex items-center gap-2 text-sm font-medium transition-all"
                title="Log out"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden lg:inline">Log out</span>
              </button>
            </div>

            {/* Mobile: hamburger */}
            <button
              onClick={() => setMobileNavOpen((o) => !o)}
              className="md:hidden p-2 -mr-2 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-white/10 transition-colors"
              aria-label={mobileNavOpen ? "Close menu" : "Open menu"}
            >
              {mobileNavOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>

          {/* Mobile menu panel */}
          {mobileNavOpen && (
            <div className="md:hidden border-t border-white/60 py-3 flex flex-col gap-0.5">
              <div className="px-3 py-2 text-slate-400 text-sm font-medium">{auth.admin.name}</div>
              <button 
                onClick={() => { setMobileNavOpen(false); setVolunteerError(""); setShowVolunteerForm(true); }}
                className="text-left px-4 py-3 rounded-lg text-slate-200 hover:bg-white/10 flex items-center gap-3 text-sm font-semibold transition-colors"
              >
                <UserPlus className="w-5 h-5 text-slate-400" />
                Volunteer Registry
              </button>
              <button 
                onClick={() => { setMobileNavOpen(false); setAttendanceError(""); setShowAttendanceForm(true); }}
                className="text-left px-4 py-3 rounded-lg bg-indigo-600/20 text-indigo-300 hover:bg-indigo-600/30 flex items-center gap-3 text-sm font-semibold transition-colors"
              >
                <Plus className="w-5 h-5" />
                Mark Attendance
              </button>
              <button 
                onClick={() => { setMobileNavOpen(false); setAuth(null); }}
                className="text-left px-4 py-3 rounded-lg text-slate-400 hover:bg-white/10 hover:text-slate-200 flex items-center gap-3 text-sm font-medium transition-colors"
              >
                <LogOut className="w-5 h-5" />
                Log out
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8 no-print">
          <StatCard 
            title="Total Records" 
            value={stats.totalRecords} 
            icon={<FileSpreadsheet className="w-6 h-6 text-blue-400" />}
            color="bg-blue-500/20"
          />
          <StatCard 
            title="Classes Validated" 
            value={stats.totalClassesMarked} 
            icon={<UserCheck className="w-6 h-6 text-emerald-400" />}
            color="bg-emerald-500/20"
          />
          <StatCard 
            title="Active Volunteers" 
            value={stats.totalVolunteers} 
            icon={<Users className="w-6 h-6 text-indigo-400" />}
            color="bg-indigo-500/20"
          />
        </div>

        {/* Audit Log Table */}
        <div className="bg-black rounded-xl shadow-lg border border-white/60 overflow-hidden mb-8">
          <div className="p-6 border-b border-white/50 flex flex-col md:flex-row md:items-center justify-between gap-4 no-print">
            <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
              <Clock className="w-5 h-5 text-slate-400" />
              Attendance Audit Log
            </h2>
            <div className="flex flex-col sm:flex-row items-center gap-3">
              <div className="flex items-center gap-2 bg-black border border-white/50 rounded-lg px-2 h-10 w-full sm:w-auto">
                <Filter className="w-4 h-4 text-slate-400" />
                <select 
                  className="bg-transparent border-none text-sm text-slate-300 focus:outline-none pr-4"
                  value={teamFilter}
                  onChange={(e) => setTeamFilter(e.target.value)}
                >
                  <option value="all">All Teams</option>
                  {VOLUNTEER_TEAMS.map(team => (
                    <option key={team.id} value={team.name}>{team.name}</option>
                  ))}
                </select>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input 
                  type="text" 
                  placeholder="Volunteer or Core Member..." 
                  className="pl-9 pr-4 py-2 border border-white/50 rounded-lg text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent bg-black transition-all w-full h-10"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <button 
                onClick={() => window.print()}
                className="p-2 border border-white/50 rounded-lg hover:bg-white/10 text-slate-400 transition-all h-10 w-10 flex items-center justify-center"
              >
                <Download className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-black text-slate-400 font-semibold uppercase text-[10px] tracking-wider border-b border-white/50">
                <tr>
                  <th className="px-6 py-4">Volunteer</th>
                  <th className="px-6 py-4">Team</th>
                  <th className="px-6 py-4">Date</th>
                  <th className="px-6 py-4 text-center">Classes</th>
                  <th className="px-6 py-4">Hours Assigned</th>
                  <th className="px-6 py-4">Validator</th>
                  <th className="px-6 py-4 text-right no-print">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/40">
                {filteredRecords.length > 0 ? filteredRecords.map((record) => (
                  <tr key={record.id} className="hover:bg-white/5 transition-colors">
                    <td className="px-6 py-4">
                      <div className="font-semibold text-slate-100">{record.volunteerName}</div>
                      <div className="text-[10px] text-slate-500 font-mono uppercase">{record.id}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${record.volunteerTeamColor}`}>
                        {record.volunteerTeam}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-400 tabular-nums">{record.date}</td>
                    <td className="px-6 py-4">
                      <div className="flex justify-center gap-1">
                        {record.eligibleSlots.length > 0 ? (
                           <div className="flex -space-x-1">
                              {record.eligibleSlots.map(sid => (
                                <div key={sid} className="w-5 h-5 rounded-full bg-indigo-500 text-white flex items-center justify-center text-[9px] font-bold ring-2 ring-slate-800 border border-indigo-400/50" title={`Class Slot ${sid}`}>
                                  {sid}
                                </div>
                              ))}
                           </div>
                        ) : <span className="text-slate-500 italic">None</span>}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-slate-300 font-medium tabular-nums">{record.assignedStartTime} - {record.assignedEndTime}</div>
                      <p className="text-[10px] text-slate-500 line-clamp-1">{record.justification ?? ""}</p>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-indigo-500/30 border border-indigo-500/50 flex items-center justify-center text-[10px] font-bold text-indigo-300 shadow-sm">
                          {record.coreTeamMember.split(' ').map(n => n[0]).join('')}
                        </div>
                        <span className="text-slate-400 truncate max-w-[120px] font-medium">{record.coreTeamMember}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right no-print">
                      <button
                        onClick={() => { setDeleteAttendanceError(""); setRecordToDelete(record); }}
                        className="p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-500/20 rounded-xl transition-all"
                        title="Delete attendance record"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={7} className="px-6 py-20 text-center">
                      <div className="flex flex-col items-center gap-2 text-slate-500">
                        <AlertCircle className="w-10 h-10" />
                        <p className="text-sm font-medium">No audit records match your current filters</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Schedule & Policy Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 no-print">
          {/* Timetable / Schedule Reference */}
          <div className="bg-black p-6 rounded-xl border border-white/60 shadow-lg">
            <h3 className="text-sm font-bold text-slate-100 mb-5 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-indigo-400" />
              Standard Timetable (2024-25)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {CLASS_SLOTS.map(slot => (
                <div 
                  key={slot.id} 
                  className={`p-3 rounded-xl border flex items-center justify-between transition-all ${slot.isBreak ? 'bg-amber-500/10 border-amber-500/40' : 'bg-black border-white/50 hover:border-indigo-500/50'}`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-[10px] font-bold ${slot.isBreak ? 'bg-amber-500/30 text-amber-300' : 'bg-indigo-500/30 text-indigo-300'}`}>
                      {slot.id}
                    </div>
                    <div>
                      <p className={`text-xs font-bold ${slot.isBreak ? 'text-amber-300' : 'text-slate-200'}`}>{slot.label}</p>
                      <p className="text-[10px] text-slate-500 tabular-nums font-medium">{slot.startTime} - {slot.endTime}</p>
                    </div>
                  </div>
                  {slot.isBreak && (
                    <div className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-[8px] font-black text-amber-400 uppercase tracking-tighter">
                      Break
                    </div>
                  )}
                </div>
              ))}
            </div>
            <div className="mt-4 flex items-center gap-2 p-3 bg-blue-500/10 rounded-lg border border-blue-500/30">
              <Info className="w-4 h-4 text-blue-400 shrink-0" />
              <p className="text-[10px] text-blue-300 font-medium">Class slots are exactly 60 minutes. Attendance is credited for each full slot covered during service.</p>
            </div>
          </div>

          {/* Validation Policy */}
          <div className="bg-black text-slate-200 p-7 rounded-xl shadow-xl border border-white/60 relative overflow-hidden flex flex-col justify-between">
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-bold flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-indigo-400" />
                  Validation Policy
                </h3>
                <span className="bg-indigo-600/30 text-indigo-300 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-widest border border-indigo-500/30">Official</span>
              </div>
              <ul className="space-y-4 text-sm text-slate-300">
                <li className="flex gap-3">
                  <span className="text-indigo-400 font-black mt-0.5">01</span>
                  <p>Attendance is calculated <strong>class-wise</strong>. Partial class coverage does not grant credit for that hour.</p>
                </li>
                <li className="flex gap-3">
                  <span className="text-indigo-400 font-black mt-0.5">02</span>
                  <p>The 13:30–14:30 lunch break is <strong>automatically blacklisted</strong> from calculations regardless of shift timing.</p>
                </li>
                <li className="flex gap-3">
                  <span className="text-indigo-400 font-black mt-0.5">03</span>
                  <p>Core team members must verify and sign each entry. Manual overrides of class count are <strong>not permitted</strong> by the system.</p>
                </li>
                <li className="flex gap-3">
                  <span className="text-indigo-400 font-black mt-0.5">04</span>
                  <p>All records are stored with a high-precision timestamp for academic audit and verification.</p>
                </li>
              </ul>
            </div>
            <div className="relative z-10 mt-8 pt-6 border-t border-white/40 flex items-center justify-between">
              <div className="flex flex-col">
                <span className="text-[10px] text-slate-500 font-bold uppercase">System Authority</span>
                <span className="text-xs font-semibold text-slate-300">Signifiya Core Team</span>
              </div>
              <ShieldCheck className="w-10 h-10 text-indigo-500/20" />
            </div>
            <div className="absolute -right-12 -bottom-12 opacity-5 pointer-events-none">
              <ShieldCheck className="w-64 h-64" />
            </div>
          </div>
        </div>
      </main>

      {/* Delete Attendance Warning Modal */}
      {recordToDelete && (
        <div
          className="fixed inset-0 bg-black/70 backdrop-blur-md z-50 flex items-center justify-center p-4"
          onClick={() => setRecordToDelete(null)}
        >
          <div
            className="bg-black rounded-2xl shadow-2xl border border-white/60 w-full max-w-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6">
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 w-12 h-12 rounded-full bg-rose-500/20 border border-rose-500/50 flex items-center justify-center">
                  <AlertTriangle className="w-6 h-6 text-rose-400" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-100 mb-1">Delete attendance record?</h2>
                  <p className="text-sm text-slate-400 mb-4">
                    This will permanently remove this record from the audit log. This action cannot be undone.
                  </p>
                  <div className="bg-black rounded-xl border border-white/50 p-3 text-sm">
                    <p className="text-slate-200 font-medium">{recordToDelete.volunteerName}</p>
                    <p className="text-slate-500 text-xs mt-0.5">
                      {recordToDelete.date} · {recordToDelete.assignedStartTime} – {recordToDelete.assignedEndTime} · {recordToDelete.coreTeamMember}
                    </p>
                  </div>
                  {deleteAttendanceError && (
                    <p className="mt-3 text-rose-400 text-sm flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      {deleteAttendanceError}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setRecordToDelete(null)}
                  className="flex-1 py-3 px-4 border border-white/50 text-slate-300 font-semibold rounded-xl hover:bg-white/10 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteAttendance(recordToDelete.id)}
                  className="flex-1 py-3 px-4 bg-rose-600 text-white font-semibold rounded-xl hover:bg-rose-500 transition-colors flex items-center justify-center gap-2"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Volunteer Warning Modal */}
      {volunteerToDelete && (
        <div
          className="fixed inset-0 bg-black/70 backdrop-blur-md z-[60] flex items-center justify-center p-4"
          onClick={() => { setDeleteVolunteerError(""); setVolunteerToDelete(null); }}
        >
          <div
            className="bg-black rounded-2xl shadow-2xl border border-white/60 w-full max-w-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6">
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 w-12 h-12 rounded-full bg-rose-500/20 border border-rose-500/50 flex items-center justify-center">
                  <AlertTriangle className="w-6 h-6 text-rose-400" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-100 mb-1">Remove volunteer?</h2>
                  <p className="text-sm text-slate-400 mb-4">
                    This will permanently remove this volunteer from the registry. Any attendance records for them will also be deleted. This cannot be undone.
                  </p>
                  <div className="bg-black rounded-xl border border-white/50 p-3 text-sm">
                    <p className="text-slate-200 font-medium">{volunteerToDelete.name}</p>
                    <p className="text-slate-500 text-xs mt-0.5">
                      {VOLUNTEER_TEAMS.find(t => t.id === volunteerToDelete.teamId)?.name ?? volunteerToDelete.teamId}
                      {(volunteerToDelete.rollNo || volunteerToDelete.department) && (
                        <span> · {[volunteerToDelete.rollNo, volunteerToDelete.department].filter(Boolean).join(" · ")}</span>
                      )}
                    </p>
                  </div>
                  {deleteVolunteerError && (
                    <p className="mt-3 text-rose-400 text-sm flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      {deleteVolunteerError}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => { setDeleteVolunteerError(""); setVolunteerToDelete(null); }}
                  className="flex-1 py-3 px-4 border border-white/50 text-slate-300 font-semibold rounded-xl hover:bg-white/10 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteVolunteer(volunteerToDelete.id)}
                  className="flex-1 py-3 px-4 bg-rose-600 text-white font-semibold rounded-xl hover:bg-rose-500 transition-colors flex items-center justify-center gap-2"
                >
                  <Trash2 className="w-4 h-4" />
                  Remove
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Attendance Form Modal */}
      {showAttendanceForm && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-black rounded-2xl shadow-2xl border border-white/60 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-6 border-b border-white/50 flex justify-between items-center bg-black">
              <div>
                <h2 className="text-xl font-bold text-slate-100">Mark Official Attendance</h2>
                <p className="text-xs text-slate-400 font-medium">Verified by Signifiya Core Team</p>
              </div>
              <button onClick={() => setShowAttendanceForm(false)} className="text-slate-400 hover:text-slate-200 text-2xl transition-all hover:rotate-90">&times;</button>
            </div>
            
            <form onSubmit={handleMarkAttendance} className="p-6 space-y-5">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Select Volunteer</label>
                <select 
                  required
                  className="w-full border border-white/50 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 appearance-none bg-black transition-all font-medium"
                  value={attendanceData.volunteerId}
                  onChange={(e) => setAttendanceData({...attendanceData, volunteerId: e.target.value})}
                >
                  <option value="">Choose a volunteer...</option>
                  {VOLUNTEER_TEAMS.map(team => {
                    const teamVols = volunteers.filter(v => v.teamId === team.id);
                    if (teamVols.length === 0) return null;
                    return (
                      <optgroup key={team.id} label={team.name}>
                        {teamVols.map(v => (
                          <option key={v.id} value={v.id}>
                            {v.name}{v.rollNo ? ` (${v.rollNo})` : ""}
                          </option>
                        ))}
                      </optgroup>
                    );
                  })}
                </select>
                {volunteers.length === 0 && (
                  <p className="text-[10px] text-amber-400 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> No volunteers registered. Go to Registry first.
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest text-nowrap">Service Date</label>
                  <input 
                    required type="date"
                    className="w-full border border-white/50 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-black font-medium tabular-nums"
                    value={attendanceData.date}
                    onChange={(e) => setAttendanceData({...attendanceData, date: e.target.value})}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest text-nowrap">Core Validator</label>
                  <select 
                    className="w-full border border-white/50 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-black font-medium"
                    value={attendanceData.coreTeamMember}
                    onChange={(e) => setAttendanceData({...attendanceData, coreTeamMember: e.target.value})}
                  >
                    {CORE_TEAM_MEMBERS.map(m => <option key={m} value={m}>{m}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Shift Starts</label>
                  <input 
                    required type="time"
                    className="w-full border border-white/50 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-black tabular-nums font-medium"
                    value={attendanceData.startTime}
                    onChange={(e) => setAttendanceData({...attendanceData, startTime: e.target.value})}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Shift Ends</label>
                  <input 
                    required type="time"
                    className="w-full border border-white/50 rounded-xl px-4 py-3 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-black tabular-nums font-medium"
                    value={attendanceData.endTime}
                    onChange={(e) => setAttendanceData({...attendanceData, endTime: e.target.value})}
                  />
                </div>
              </div>

              {attendanceError && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-900/40 border border-rose-700/50 text-rose-300 text-sm">
                  <AlertCircle className="w-4 h-4 shrink-0" /> {attendanceError}
                </div>
              )}
              <div className="bg-indigo-500/10 p-4 rounded-2xl flex gap-3 border border-indigo-500/30">
                <AlertCircle className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
                <div className="text-[11px] text-indigo-200 leading-relaxed">
                  <p className="font-bold uppercase tracking-tight mb-1">Live Eligibility Preview</p>
                  <p>Shift: <span className="font-bold">{attendanceData.startTime} – {attendanceData.endTime}</span> maps to <span className="underline font-bold text-indigo-400">{calculateEligibleSlots(attendanceData.startTime, attendanceData.endTime).length} class hours</span>.</p>
                </div>
              </div>

              <div className="pt-2 flex gap-3">
                <button type="submit" className="flex-1 px-4 py-4 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-500 transition-all shadow-lg flex items-center justify-center gap-2">
                  <ShieldCheck className="w-4 h-4" />
                  Authorize & Sign
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Volunteer Management Modal */}
      {showVolunteerForm && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-black rounded-2xl shadow-2xl border border-white/60 w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in duration-200 max-h-[90vh] flex flex-col">
            <div className="p-6 border-b border-white/50 flex justify-between items-center bg-black">
              <div>
                <h2 className="text-xl font-bold text-slate-100">Volunteer Registry</h2>
                <p className="text-xs text-slate-400 font-medium">Manage volunteer profiles and team assignments</p>
              </div>
              <button onClick={() => setShowVolunteerForm(false)} className="text-slate-400 hover:text-slate-200 text-2xl transition-all hover:rotate-90">&times;</button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 space-y-8">
              {/* Add Volunteer Section */}
              <form onSubmit={handleAddVolunteer} className="bg-black p-5 rounded-2xl border border-white/50 space-y-4">
                <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Register New Volunteer</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Full Name</label>
                    <input 
                      required type="text" placeholder="e.g. Alex Johnson"
                      className="w-full border border-white/50 rounded-xl px-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-black font-medium"
                      value={newVolunteer.name}
                      onChange={(e) => setNewVolunteer({...newVolunteer, name: e.target.value})}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Assign Team</label>
                    <select 
                      className="w-full border border-white/50 rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-black font-medium cursor-pointer"
                      value={newVolunteer.teamId}
                      onChange={(e) => setNewVolunteer({...newVolunteer, teamId: e.target.value})}
                    >
                      {VOLUNTEER_TEAMS.map(team => <option key={team.id} value={team.id}>{team.name}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Roll No.</label>
                    <input 
                      type="text" placeholder="e.g. 21CS001"
                      className="w-full border border-white/50 rounded-xl px-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-black font-medium"
                      value={newVolunteer.rollNo}
                      onChange={(e) => setNewVolunteer({...newVolunteer, rollNo: e.target.value})}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Registration No.</label>
                    <input 
                      type="text" placeholder="e.g. 2021ABC123"
                      className="w-full border border-white/50 rounded-xl px-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-black font-medium"
                      value={newVolunteer.registrationNo}
                      onChange={(e) => setNewVolunteer({...newVolunteer, registrationNo: e.target.value})}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Year</label>
                    <select 
                      className="w-full border border-white/50 rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-black font-medium cursor-pointer"
                      value={newVolunteer.year}
                      onChange={(e) => setNewVolunteer({...newVolunteer, year: e.target.value})}
                    >
                      {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Department</label>
                    <select 
                      className="w-full border border-white/50 rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-black font-medium cursor-pointer"
                      value={newVolunteer.department}
                      onChange={(e) => setNewVolunteer({...newVolunteer, department: e.target.value})}
                    >
                      {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                    {newVolunteer.department === "Other" && (
                      <>
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mt-2">Specify department</label>
                        <input 
                          type="text" 
                          placeholder="e.g. Aeronautical, Biotech"
                          className="w-full border border-white/50 rounded-xl px-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-black font-medium"
                          value={departmentOther}
                          onChange={(e) => setDepartmentOther(e.target.value)}
                        />
                      </>
                    )}
                  </div>
                </div>
                {volunteerError && (
                  <p className="text-rose-400 text-sm flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" /> {volunteerError}
                  </p>
                )}
                <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 rounded-xl text-sm transition-all flex items-center justify-center gap-2">
                  <UserPlus className="w-4 h-4" /> Add to Database
                </button>
              </form>

              {/* List Section */}
              <div className="space-y-4">
                <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] flex items-center justify-between">
                  Registered Personnel
                  <span className="bg-white/20 text-slate-200 px-2 py-0.5 rounded-full text-[9px] tabular-nums font-bold">{volunteers.length} Active</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {volunteers.map(v => {
                    const team = VOLUNTEER_TEAMS.find(t => t.id === v.teamId);
                    return (
                      <div key={v.id} className="flex items-center justify-between p-3.5 rounded-2xl border border-white/50 bg-black hover:border-indigo-500/50 transition-all group relative overflow-hidden">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-sm font-black shadow-sm ${team?.color.split(' ')[0]} ${team?.color.split(' ')[1]}`}>
                            {v.name[0]}
                          </div>
                          <div>
                            <p className="text-sm font-bold text-slate-100">{v.name}</p>
                            <p className={`text-[9px] font-black uppercase tracking-widest ${team?.color.split(' ')[1]}`}>{team?.name}</p>
                            {(v.rollNo || v.year || v.department) && (
                              <p className="text-[10px] text-slate-500 mt-0.5">
                                {[v.rollNo && `Roll: ${v.rollNo}`, v.registrationNo && `Reg: ${v.registrationNo}`, v.year && `Year ${v.year}`, v.department].filter(Boolean).join(" • ")}
                              </p>
                            )}
                          </div>
                        </div>
                        <button 
                          onClick={() => setVolunteerToDelete(v)}
                          className="p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-500/20 rounded-xl transition-all"
                          title="Remove Volunteer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })}
                  {volunteers.length === 0 && (
                    <div className="col-span-full py-16 text-center bg-black rounded-2xl border-2 border-dashed border-white/50">
                      <Users className="w-12 h-12 text-slate-500 mx-auto mb-3" />
                      <p className="text-slate-400 text-sm font-bold">No volunteers found in registry</p>
                      <p className="text-slate-500 text-xs">Add a new volunteer using the form above</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
            
            <div className="p-4 bg-black border-t border-white/50">
              <button onClick={() => setShowVolunteerForm(false)} className="w-full py-3 text-slate-400 font-bold text-sm hover:text-slate-200 transition-all uppercase tracking-widest">Close Registry</button>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="mt-16 text-center no-print">
        <div className="flex justify-center items-center gap-4 mb-4 opacity-30">
          <div className="h-px w-12 bg-white/50"></div>
          <ShieldCheck className="w-4 h-4 text-slate-500" />
          <div className="h-px w-12 bg-white/50"></div>
        </div>
        <p className="text-slate-500 text-[9px] uppercase tracking-[0.4em] font-black">
          Signifiya Official Academic Audit Log &bull; Secure Protocol 2.4.1
        </p>
      </footer>
    </div>
  );
};

interface StatCardProps {
  title: string;
  value: number;
  icon: React.ReactNode;
  color: string;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, icon, color }) => (
  <div className="bg-black p-6 rounded-2xl border border-white/60 shadow-lg flex items-center gap-5 group hover:border-indigo-500/50 transition-all cursor-default">
    <div className={`${color} p-4 rounded-xl group-hover:scale-110 transition-all`}>
      {icon}
    </div>
    <div>
      <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.15em] mb-1">{title}</p>
      <p className="text-3xl font-black text-slate-100 tabular-nums leading-none tracking-tight">{value}</p>
    </div>
  </div>
);

export default App;
