import { useState } from "react";
import type { FormEvent } from "react";
import { addLog, createData, nameOf, newId, patientName, roles, matchesPatient, date } from "./data.js";
import type { Data, Patient, Role, User } from "./data.js";

interface Props {
  data: Data;
  user: User;
  save: (data: Data) => boolean;
  openJournal: (id: string) => void;
}

function field(form: FormData, key: string) {
  return String(form.get(key) || "").trim();
}

function UserForm({ data, user, save, account, close }: Props & { account?: User; close: () => void }) {
  const [error, setError] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = field(form, "email").toLowerCase();
    const role = field(form, "role") as Role;
    const active = form.get("active") === "on";
    if (data.users.some(u => u.email.toLowerCase() === email && u.id !== account?.id)) {
      setError("E-postadressen er allerede i bruk."); return;
    }
    if (account?.id === user.id && (!active || role !== "administrator")) {
      setError("Du kan ikke deaktivere eller endre rollen til din egen konto."); return;
    }
    if (account && data.patients.some(p => p.doctorId === account.id) && (!active || role !== "lege")) {
      if (!confirm("Fjern legens journaltilgang og fastlegetildeling? Kommende timer hos legen avbestilles.")) return;
    }
    if (account && data.patients.some(p => p.userId === account.id) && role !== "pasient") {
      setError("En registrert pasient må beholde pasientrollen."); return;
    }
    const name = field(form, "name");
    if (!name) { setError("Fyll inn navn."); return; }
    const next = { id: account?.id || newId(), name, email, role, active };
    const users = account ? data.users.map(u => u.id === next.id ? next : u) : [...data.users, next];
    const revoke = account?.role === "lege" && (!active || role !== "lege");
    const patients = revoke ? data.patients.map(p => p.doctorId === account.id ? { ...p, doctorId: "" } : p) : data.patients;
    const appointments = revoke ? data.appointments.map(a => a.doctorId === account.id && a.status === "Bestilt" && a.date >= date()
      ? { ...a, status: "Avbestilt" as const } : a) : data.appointments;
    let updated = addLog({ ...data, users, patients, appointments }, user, "", account ? "Endret brukerkonto: " + next.name : "Opprettet brukerkonto: " + next.name);
    if (revoke) {
      for (const p of data.patients.filter(p => p.doctorId === account.id))
        updated = addLog(updated, user, p.id, "Fjernet journaltilgang for " + account.name);
    }
    if (save(updated)) close();
  }
  return <section className="panel">
    <h2>{account ? "Rediger bruker" : "Ny bruker"}</h2>
    <form onSubmit={submit}>
      <label>Navn<input name="name" defaultValue={account?.name} required/></label>
      <label>E-post<input name="email" type="email" defaultValue={account?.email} required/></label>
      <label>Rolle<select name="role" defaultValue={account?.role || "pasient"}>{roles.map(r => <option key={r}>{r}</option>)}</select></label>
      <label className="check"><input name="active" type="checkbox" defaultChecked={account?.active ?? true}/> Aktiv konto</label>
      {error && <p className="error">{error}</p>}
      <div className="actions"><button>Lagre bruker</button><button className="secondary" type="button" onClick={close}>Avbryt</button></div>
    </form>
  </section>;
}

function PatientForm({ data, user, save, patient, close }: Props & { patient?: Patient; close: () => void }) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const next: Patient = { id: patient?.id || newId(), userId: patient?.userId || field(form, "user"),
      birthDate: field(form, "birthDate"), doctorId: field(form, "doctor"), address: field(form, "address"), phone: field(form, "phone") };
    if (!data.users.some(u => u.id === next.userId && u.role === "pasient") || (!patient && data.patients.some(p => p.userId === next.userId))) return;
    const patients = patient ? data.patients.map(p => p.id === next.id ? next : p) : [...data.patients, next];
    const appointments = data.appointments.map(a => a.patientId === next.id && a.doctorId !== next.doctorId && a.status === "Bestilt" && a.date >= date()
      ? { ...a, status: "Avbestilt" as const } : a);
    if (save(addLog({ ...data, patients, appointments }, user, next.id, patient ? "Oppdaterte pasient og legetildeling" : "Registrerte pasient"))) close();
  }
  const available = data.users.filter(u => u.role === "pasient" && u.active && !data.patients.some(p => p.userId === u.id));
  return <section className="panel">
    <h2>{patient ? "Rediger pasient" : "Registrer pasient"}</h2>
    {!patient && available.length === 0 ? <p>Opprett en pasientbruker under Brukere først.</p> : <form onSubmit={submit}>
      {patient ? <p><b>{nameOf(data, patient.userId)}</b></p> : <label>Pasientbruker<select name="user" required>
        <option value="">Velg bruker</option>{available.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}</select></label>}
      <label>Fødselsdato<input type="date" name="birthDate" required max={date()} defaultValue={patient?.birthDate}/></label>
      <label>Telefon<input name="phone" defaultValue={patient?.phone}/></label>
      <label>Adresse<input name="address" defaultValue={patient?.address}/></label>
      <label>Fastlege<select name="doctor" defaultValue={patient?.doctorId || ""}>
        <option value="">Ingen lege tildelt</option>{data.users.filter(u => u.role === "lege" && u.active)
          .map(u => <option key={u.id} value={u.id}>{u.name}</option>)}</select></label>
      <button>Lagre pasient</button>
    </form>}
    <button className="secondary" onClick={close}>Tilbake</button>
  </section>;
}

export default function Admin(props: Props) {
  const { data, save, openJournal } = props;
  const [tab, setTab] = useState("Brukere");
  const [form, setForm] = useState("");
  const [id, setId] = useState("");
  const [search, setSearch] = useState("");
  function openForm(type: string, itemId = "") { setForm(type); setId(itemId); }
  function close() { setForm(""); }
  return <>
    <h1>Administrasjon</h1>
    <div className="tabs main-tabs">{["Brukere", "Pasientregister", "Tilgangslogg", "Demo"].map(t =>
      <button key={t} className={tab === t ? "selected" : "secondary"} onClick={() => { setTab(t); setForm(""); setSearch(""); }}>{t}</button>)}</div>
    {form === "user" ? <UserForm {...props} account={data.users.find(u => u.id === id)} close={close}/> :
      form === "patient" ? <PatientForm {...props} patient={data.patients.find(p => p.id === id)} close={close}/> :
      tab === "Brukere" ? <section className="panel">
        <div className="heading"><h2>Brukere</h2><button onClick={() => openForm("user")}>Ny bruker</button></div>
        <label>Søk bruker<input value={search} onChange={e => setSearch(e.target.value)}/></label>
        <div className="table-wrap"><table><thead><tr><th>Navn</th><th>E-post</th><th>Rolle</th><th>Status</th><th></th></tr></thead>
          <tbody>{data.users.filter(u => (u.name + " " + u.email + " " + u.role).toLowerCase().includes(search.toLowerCase()))
            .map(u => <tr key={u.id}><td>{u.name}</td><td>{u.email}</td><td>{u.role}</td><td>{u.active ? "Aktiv" : "Deaktivert"}</td>
              <td><button className="secondary" onClick={() => openForm("user", u.id)}>Rediger</button></td></tr>)}</tbody>
        </table></div>
      </section> : tab === "Pasientregister" ? <section className="panel">
        <div className="heading"><h2>Pasientregister</h2><button onClick={() => openForm("patient")}>Registrer pasient</button></div>
        <p className="muted">Vanlig administrasjon krever ikke journalinnsyn. Ved behov kan administrator åpne journalen i lesemodus med begrunnelse.</p>
        <label>Søk pasient<input value={search} onChange={e => setSearch(e.target.value)}/></label>
        <div className="table-wrap"><table><thead><tr><th>Navn</th><th>Fødselsdato</th><th>Fastlege</th><th></th></tr></thead>
          <tbody>{data.patients.filter(p => matchesPatient(data, p, search))
            .map(p => <tr key={p.id}><td>{nameOf(data, p.userId)}</td><td>{p.birthDate}</td><td>{nameOf(data, p.doctorId)}</td>
              <td><div className="actions"><button className="secondary" onClick={() => openForm("patient", p.id)}>Rediger / tildel lege</button>
                <button className="secondary" onClick={() => openJournal(p.id)}>Journalinnsyn</button></div></td></tr>)}</tbody>
        </table></div>
      </section> : tab === "Tilgangslogg" ? <section className="panel">
        <h2>Tilgangslogg</h2><p className="muted">Viser hvem som har åpnet eller endret journalen. Administrativt journalinnsyn krever begrunnelse og loggføres.</p>
        <div className="table-wrap"><table><thead><tr><th>Tidspunkt</th><th>Bruker</th><th>Pasient</th><th>Handling</th></tr></thead>
          <tbody>{data.logs.map((l, i) => <tr key={i}><td>{l.date}</td><td>{l.user}</td><td>{l.patientId ? patientName(data, l.patientId) : "–"}</td><td>{l.action}</td></tr>)}</tbody>
        </table></div>
        {data.logs.length === 0 && <p>Ingen hendelser registrert.</p>}
      </section> : <section className="panel"><h2>Demodata</h2>
        <p>Kun for denne demoversjonen. Opprett de opprinnelige fiktive dataene på nytt. Dette er ikke en funksjon for å slette journaler i et virkelig system.</p>
        <button className="secondary" onClick={() => { if (confirm("Vil du tilbakestille lokale demodata?")) save(createData()); }}>Tilbakestill demodata</button>
      </section>}
  </>;
}
