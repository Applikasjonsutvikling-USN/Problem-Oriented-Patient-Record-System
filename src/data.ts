export type Role = "lege" | "pasient" | "administrator";
export type Status = "Aktiv" | "Inaktiv" | "Løst";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  active: boolean;
}

export interface Patient {
  id: string;
  userId: string;
  birthDate: string;
  doctorId: string;
  phone: string;
  address: string;
}

export interface Problem {
  id: string;
  patientId: string;
  title: string;
  code: string;
  description: string;
  date: string;
  endDate: string;
  status: Status;
  warning: string;
  followUp?: boolean;
  related: string[];
}

export interface Version {
  subjective: string;
  objective: string;
  assessment: string;
  plan: string;
  author: string;
  date: string;
  reason: string;
}

export interface Note {
  id: string;
  problemIds: string[];
  versions: Version[];
}

export interface Entry {
  id: string;
  problemId: string;
  type: string;
  title: string;
  text: string;
  date: string;
  author: string;
  fileName?: string;
  fileUrl?: string;
}

export interface Appointment {
  id: string;
  patientId: string;
  doctorId: string;
  date: string;
  time: string;
  reason: string;
  status: "Bestilt" | "Avbestilt" | "Fullført";
}

export interface Log {
  date: string;
  user: string;
  patientId: string;
  action: string;
}

export interface Correction {
  id: string;
  problemId: string;
  text: string;
  date: string;
  done: boolean;
}

export interface Data {
  users: User[];
  patients: Patient[];
  problems: Problem[];
  notes: Note[];
  entries: Entry[];
  appointments: Appointment[];
  logs: Log[];
  corrections: Correction[];
}

export const password = "Demo123!";
export const roles: Role[] = ["lege", "pasient", "administrator"];
export const statuses: Status[] = ["Aktiv", "Inaktiv", "Løst"];
export const entryTypes = ["Legemiddel", "Tiltak", "Prøvesvar", "Dokument", "Bilde"];
export const times = ["09:00", "09:30", "10:00", "10:30", "11:00", "13:00", "13:30", "14:00"];

export function date(offset = 0) {
  const value = new Date();
  value.setDate(value.getDate() + offset);
  return value.toLocaleDateString("sv-SE");
}

export function newId() {
  return crypto.randomUUID();
}

export function createData(): Data {
  const doctors = ["Ingrid Solberg", "Marius Dahl", "Sara Nilsen"];
  const names = ["Emma Hansen", "Oliver Berg", "Nora Johansen", "Lukas Olsen",
    "Sofie Larsen", "Isak Moen", "Maja Eriksen", "Noah Andersen", "Ella Kristiansen",
    "William Pedersen", "Anna Vik", "Henrik Strand", "Ida Haug", "Aksel Lund", "Leah Bakke"];
  const users: User[] = [];
  const patients: Patient[] = [];
  const problems: Problem[] = [];
  const notes: Note[] = [];
  const entries: Entry[] = [];
  const appointments: Appointment[] = [];

  doctors.forEach((name, i) => {
    users.push({ id: "d" + i, name, email: name.toLowerCase().replace(" ", ".") + "@demo.no",
      role: "lege", active: true });
  });

  names.forEach((name, i) => {
    const patientId = "p" + i;
    users.push({ id: patientId, name, email: name.toLowerCase().replace(" ", ".") + "@demo.no",
      role: "pasient", active: true });
    patients.push({ id: patientId, userId: patientId, birthDate: (1985 + i) + "-04-12",
      doctorId: "d" + Math.floor(i / 5), phone: "000 00 " + (100 + i), address: "Fiktivveien " + (i + 1) });

    const examples = [
      { title: "Diabetes type 2", code: "T90", description: "Regelmessige kontroller og oppfølging.", warning: "", status: "Aktiv" },
      { title: "Hypertensjon", code: "K86", description: "Oppfølging av blodtrykk.", warning: "", status: "Aktiv" },
      { title: "Penicillinallergi", code: "A12", description: "Registrert allergi mot penicillin.", warning: "Allergi", status: "Aktiv" },
      { title: "Luftveisinfeksjon", code: "R74", description: "Tidligere infeksjon.", warning: "", status: "Løst" },
      { title: "Tilbakevendende ryggplager", code: "", description: "Tidligere plager. Bør følges med på.", warning: "", status: "Løst", followUp: true },
      { title: "Smittefare (demo)", code: "", description: "Fiktivt eksempel på kritisk informasjon.", warning: "Smitte", status: "Aktiv" }
    ];

    const selected = i === 0 ? examples : [examples[i % 3], examples[3]];
    selected.forEach((example, j) => {
      const problemId = patientId + "-" + j;
      problems.push({ ...example, status: example.status as Status, id: problemId, patientId,
        date: date(-90 - j * 10), endDate: example.status === "Løst" ? date(-30) : "", related: [] });
      notes.push({ id: "n-" + problemId, problemIds: [problemId], versions: [{
        subjective: "Pasienten møter til kontroll.", objective: "Tilstanden er vurdert.",
        assessment: example.description, plan: "Videre oppfølging ved behov.",
        author: doctors[Math.floor(i / 5)], date: date(-5) + " 10:00", reason: "Første notat"
      }] });
    });

    if (i % 5 < 2) appointments.push({ id: "a-" + i, patientId,
      doctorId: "d" + Math.floor(i / 5), date: date(), time: times[i % 5],
      reason: "Kontroll", status: "Bestilt" });
  });

  users.push({ id: "admin", name: "Kari Holm", email: "admin@demo.no", role: "administrator", active: true });

  entries.push(
    { id: "e1", problemId: "p0-0", type: "Legemiddel", title: "Metformin",
      text: "Fiktiv legemiddeloppføring.", date: date(-10), author: doctors[0] },
    { id: "e2", problemId: "p0-0", type: "Prøvesvar", title: "Blodprøve",
      text: "Oppfølging ved neste kontroll.", date: date(-5), author: doctors[0] },
    { id: "e3", problemId: "p0-0", type: "Dokument", title: "Kontrollrapport",
      text: "Eksempel på vedlegg.", date: date(-5), author: doctors[0],
      fileName: "kontrollrapport.txt", fileUrl: "/kontrollrapport.txt" },
    { id: "e4", problemId: "p0-3", type: "Bilde", title: "Røntgen (illustrasjon)",
      text: "Fiktivt demobilde.", date: date(-30), author: doctors[0],
      fileName: "rontgen.svg", fileUrl: "/rontgen.svg" }
  );

  return { users, patients, problems, notes, entries, appointments, logs: [], corrections: [] };
}

export function nameOf(data: Data, id: string) {
  return data.users.find(user => user.id === id)?.name || "Ikke tildelt";
}

export function patientName(data: Data, id: string) {
  const patient = data.patients.find(p => p.id === id);
  return patient ? nameOf(data, patient.userId) : "Ukjent pasient";
}

export function matchesPatient(data: Data, patient: Patient, search: string) {
  const norwegianDate = patient.birthDate.split("-").reverse().join(".");
  return (nameOf(data, patient.userId) + " " + patient.birthDate + " " + norwegianDate)
    .toLowerCase().includes(search.trim().toLowerCase());
}

export function addLog(data: Data, user: User, patientId: string, action: string): Data {
  return { ...data, logs: [{ date: new Date().toLocaleString("nb-NO"), user: user.name,
    patientId, action }, ...data.logs] };
}
