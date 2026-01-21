/**
 * API client. Assumes Vite dev proxy: /api -> http://localhost:3001
 */
function getAuth(): { token?: string } {
  try {
    return JSON.parse(localStorage.getItem("auth") || "{}");
  } catch {
    return {};
  }
}

async function apiFetch(path: string, options: RequestInit = {}): Promise<Response> {
  const { token } = getAuth();
  const hasBody = options.body != null && options.body !== "";
  const res = await fetch(`/api${path}`, {
    ...options,
    headers: {
      ...(hasBody ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  if (res.status === 401) {
    localStorage.removeItem("auth");
    window.dispatchEvent(new Event("auth-logout"));
  }
  return res;
}

// —— Auth ——
export async function login(email: string, password: string): Promise<{ token: string; admin: { id: string; email: string; name: string } }> {
  const res = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) {
    const j = await res.json().catch(() => ({}));
    throw new Error(j.error || "Login failed");
  }
  return res.json();
}

// —— Volunteers ——
export async function fetchVolunteers(): Promise<
  { id: string; name: string; teamId: string; rollNo?: string | null; registrationNo?: string | null; year?: string | null; department?: string | null }[]
> {
  const res = await apiFetch("/volunteers");
  if (!res.ok) throw new Error("Failed to fetch volunteers");
  return res.json();
}

export async function createVolunteer(data: {
  name: string;
  teamId: string;
  rollNo?: string;
  registrationNo?: string;
  year?: string;
  department?: string;
}): Promise<{ id: string; name: string; teamId: string; rollNo?: string | null; registrationNo?: string | null; year?: string | null; department?: string | null }> {
  const res = await apiFetch("/volunteers", { method: "POST", body: JSON.stringify(data) });
  if (!res.ok) {
    const j = await res.json().catch(() => ({}));
    throw new Error(j.error || "Failed to create volunteer");
  }
  return res.json();
}

export async function deleteVolunteer(id: string): Promise<void> {
  const res = await apiFetch(`/volunteers/${encodeURIComponent(id)}`, { method: "DELETE" });
  if (!res.ok) {
    const text = await res.text();
    let j: { error?: string; message?: string } = {};
    try {
      j = text ? JSON.parse(text) : {};
    } catch {
      // non-JSON response
    }
    const msg = j.error || j.message || (text && text.length < 120 ? text : `Request failed (${res.status})`);
    throw new Error(msg);
  }
}

// —— Attendance ——
export async function fetchAttendance(): Promise<AttendanceRecordResponse[]> {
  const res = await apiFetch("/attendance", { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch attendance");
  return res.json();
}

export async function createAttendance(data: {
  volunteerId: string;
  date: string;
  startTime: string;
  endTime: string;
  coreTeamMember: string;
}): Promise<AttendanceRecordResponse> {
  const res = await apiFetch("/attendance", { method: "POST", body: JSON.stringify(data) });
  if (!res.ok) {
    const j = await res.json().catch(() => ({}));
    throw new Error(j.error || "Failed to mark attendance");
  }
  return res.json();
}

export async function deleteAttendance(id: string): Promise<void> {
  const res = await apiFetch(`/attendance/${encodeURIComponent(id)}`, { method: "DELETE" });
  if (!res.ok) {
    const text = await res.text();
    let j: { error?: string; message?: string } = {};
    try {
      j = text ? JSON.parse(text) : {};
    } catch {
      // non-JSON response (e.g. HTML error page)
    }
    const msg = j.error || j.message || (text && text.length < 120 ? text : `Request failed (${res.status})`);
    throw new Error(msg);
  }
}

export interface AttendanceRecordResponse {
  id: string;
  volunteerId: string;
  volunteerName: string;
  volunteerTeam: string;
  volunteerTeamColor: string;
  date: string;
  assignedStartTime: string;
  assignedEndTime: string;
  coreTeamMember: string;
  eligibleSlots: number[];
  timestamp: string;
  justification: string | null;
}
