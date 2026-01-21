import "dotenv/config";
import path from "path";
import { fileURLToPath } from "url";
import express from "express";
import cors from "cors";
import { prisma } from "./db";
import { requireAuth, signToken } from "./auth";
import { calculateEligibleSlots, generateJustification } from "./attendanceLogic";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

// —— Auth ——
app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    res.status(400).json({ error: "Email and password required" });
    return;
  }
  const bcrypt = await import("bcrypt");
  const admin = await prisma.admin.findUnique({ where: { email: String(email).toLowerCase().trim() } });
  if (!admin) {
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }
  const ok = await bcrypt.compare(String(password), admin.passwordHash);
  if (!ok) {
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }
  const token = signToken({ adminId: admin.id, email: admin.email });
  res.json({
    token,
    admin: { id: admin.id, email: admin.email, name: admin.name },
  });
});

// —— Volunteers (scoped to logged-in admin) ——
app.get("/api/volunteers", requireAuth, async (req, res) => {
  const list = await prisma.volunteer.findMany({
    where: { adminId: req.admin!.id },
    orderBy: { createdAt: "desc" },
  });
  res.json(
    list.map((v) => ({
      id: v.id,
      name: v.name,
      teamId: v.teamId,
      rollNo: v.rollNo ?? null,
      registrationNo: v.registrationNo ?? null,
      year: v.year ?? null,
      department: v.department ?? null,
    }))
  );
});

app.post("/api/volunteers", requireAuth, async (req, res) => {
  const { name, teamId, rollNo, registrationNo, year, department } = req.body || {};
  if (!name || !teamId) {
    res.status(400).json({ error: "name and teamId required" });
    return;
  }
  const v = await prisma.volunteer.create({
    data: {
      name: String(name).trim(),
      teamId: String(teamId),
      adminId: req.admin!.id,
      rollNo: rollNo != null && String(rollNo).trim() !== "" ? String(rollNo).trim() : null,
      registrationNo: registrationNo != null && String(registrationNo).trim() !== "" ? String(registrationNo).trim() : null,
      year: year != null && String(year).trim() !== "" ? String(year).trim() : null,
      department: department != null && String(department).trim() !== "" ? String(department).trim() : null,
    },
  });
  res.status(201).json({
    id: v.id,
    name: v.name,
    teamId: v.teamId,
    rollNo: v.rollNo ?? null,
    registrationNo: v.registrationNo ?? null,
    year: v.year ?? null,
    department: v.department ?? null,
  });
});

app.delete("/api/volunteers/:id", requireAuth, async (req, res) => {
  const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  if (!id) {
    res.status(404).json({ error: "Volunteer not found" });
    return;
  }
  const v = await prisma.volunteer.findFirst({
    where: { id, adminId: req.admin!.id },
  });
  if (!v) {
    res.status(404).json({ error: "Volunteer not found" });
    return;
  }
  await prisma.volunteer.delete({ where: { id: v.id } });
  res.status(204).send();
});

// —— Attendance (only for volunteers belonging to this admin) ——
app.get("/api/attendance", requireAuth, async (req, res) => {
  const volunteers = await prisma.volunteer.findMany({
    where: { adminId: req.admin!.id },
    select: { id: true, name: true, teamId: true },
  });
  const volMap = new Map(volunteers.map((v) => [v.id, v]));

  const records = await prisma.attendanceRecord.findMany({
    where: { adminId: req.admin!.id },
    include: { volunteer: true },
    orderBy: { createdAt: "desc" },
  });

  // Map to frontend shape (volunteerTeam, volunteerTeamColor from constants)
  const TEAM_COLORS: Record<string, string> = {
    "execution-cell": "bg-blue-500/20 text-blue-300 border-blue-500/50",
    "volunteer-event-manager": "bg-purple-500/20 text-purple-300 border-purple-500/50",
    finance: "bg-emerald-500/20 text-emerald-300 border-emerald-500/50",
    tech: "bg-cyan-500/20 text-cyan-300 border-cyan-500/50",
    media: "bg-rose-500/20 text-rose-300 border-rose-500/50",
    branding: "bg-amber-500/20 text-amber-300 border-amber-500/50",
    documentation: "bg-indigo-500/20 text-indigo-300 border-indigo-500/50",
    decoration: "bg-violet-500/20 text-violet-300 border-violet-500/50",
  };
  const TEAM_NAMES: Record<string, string> = {
    "execution-cell": "Execution Cell",
    "volunteer-event-manager": "Volunteer/Event Manager",
    finance: "Finance",
    tech: "Tech",
    media: "Media",
    branding: "Branding",
    documentation: "Documentation",
    decoration: "Decoration",
  };

  const out = records.map((r) => {
    const v = r.volunteer;
    return {
      id: r.id,
      volunteerId: r.volunteerId,
      volunteerName: v.name,
      volunteerTeam: TEAM_NAMES[v.teamId] || v.teamId,
      volunteerTeamColor: TEAM_COLORS[v.teamId] || "bg-slate-500/20 text-slate-300 border-slate-500/50",
      date: r.date,
      assignedStartTime: r.assignedStartTime,
      assignedEndTime: r.assignedEndTime,
      coreTeamMember: r.coreTeamMember,
      eligibleSlots: r.eligibleSlots,
      timestamp: r.createdAt.toLocaleString(),
      justification: r.justification,
    };
  });
  res.json(out);
});

app.post("/api/attendance", requireAuth, async (req, res) => {
  const { volunteerId, date, startTime, endTime, coreTeamMember } = req.body || {};
  if (!volunteerId || !date || !startTime || !endTime || !coreTeamMember) {
    res.status(400).json({ error: "volunteerId, date, startTime, endTime, coreTeamMember required" });
    return;
  }

  const volunteer = await prisma.volunteer.findFirst({
    where: { id: volunteerId, adminId: req.admin!.id },
  });
  if (!volunteer) {
    res.status(404).json({ error: "Volunteer not found" });
    return;
  }

  const eligibleSlots = calculateEligibleSlots(String(startTime), String(endTime));
  const justification = generateJustification(eligibleSlots);

  const r = await prisma.attendanceRecord.create({
    data: {
      volunteerId: volunteer.id,
      date: String(date),
      assignedStartTime: String(startTime),
      assignedEndTime: String(endTime),
      coreTeamMember: String(coreTeamMember),
      eligibleSlots,
      justification,
      adminId: req.admin!.id,
    },
    include: { volunteer: true },
  });

  const TEAM_COLORS: Record<string, string> = {
    "execution-cell": "bg-blue-500/20 text-blue-300 border-blue-500/50",
    "volunteer-event-manager": "bg-purple-500/20 text-purple-300 border-purple-500/50",
    finance: "bg-emerald-500/20 text-emerald-300 border-emerald-500/50",
    tech: "bg-cyan-500/20 text-cyan-300 border-cyan-500/50",
    media: "bg-rose-500/20 text-rose-300 border-rose-500/50",
    branding: "bg-amber-500/20 text-amber-300 border-amber-500/50",
    documentation: "bg-indigo-500/20 text-indigo-300 border-indigo-500/50",
    decoration: "bg-violet-500/20 text-violet-300 border-violet-500/50",
  };
  const TEAM_NAMES: Record<string, string> = {
    "execution-cell": "Execution Cell",
    "volunteer-event-manager": "Volunteer/Event Manager",
    finance: "Finance",
    tech: "Tech",
    media: "Media",
    branding: "Branding",
    documentation: "Documentation",
    decoration: "Decoration",
  };

  res.status(201).json({
    id: r.id,
    volunteerId: r.volunteerId,
    volunteerName: r.volunteer.name,
    volunteerTeam: TEAM_NAMES[r.volunteer.teamId] || r.volunteer.teamId,
    volunteerTeamColor: TEAM_COLORS[r.volunteer.teamId] || "bg-slate-500/20 text-slate-300 border-slate-500/50",
    date: r.date,
    assignedStartTime: r.assignedStartTime,
    assignedEndTime: r.assignedEndTime,
    coreTeamMember: r.coreTeamMember,
    eligibleSlots: r.eligibleSlots,
    timestamp: r.createdAt.toLocaleString(),
    justification: r.justification,
  });
});

app.delete("/api/attendance/:id", requireAuth, async (req, res) => {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!id || typeof id !== "string") {
      res.status(404).json({ error: "Attendance record not found" });
      return;
    }
    const r = await prisma.attendanceRecord.findFirst({
      where: { id, adminId: req.admin!.id },
    });
    if (!r) {
      res.status(404).json({ error: "Attendance record not found" });
      return;
    }
    await prisma.attendanceRecord.delete({ where: { id: r.id } });
    res.status(204).send();
  } catch (err) {
    console.error("[DELETE /api/attendance/:id]", err);
    res.status(500).json({ error: err instanceof Error ? err.message : "Failed to delete" });
  }
});

// —— Production: serve React build (must be after /api routes) ——
const distPath = path.join(__dirname, "..", "dist");
try {
  const { existsSync } = await import("fs");
  if (existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get("*", (_req, res) => res.sendFile(path.join(distPath, "index.html")));
  }
} catch {}

const PORT = Number(process.env.PORT) || 3001;
app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
