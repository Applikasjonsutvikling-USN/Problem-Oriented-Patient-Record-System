import { useState } from "react";
import type { FormEvent } from "react";
import { createData, password, nameOf, patientName, addLog, date, matchesPatient } from "./data.js";
import type { Data, User, Role } from "./data.js";
import Journal from "./Journal.js";
import Admin from "./Admin.js";

function Login({ data, onLogin }: { data: Data; onLogin: (user: User) => void }) {
  const [email, setEmail] = useState("");
  const [secret, setSecret] = useState("");
  const [error, setError] = useState("");
  function login(event: FormEvent) {
    event.preventDefault();
    const user = data.users.find(u => u.email.toLowerCase() === email.trim().toLowerCase() && u.active);
    if (user && secret === password) onLogin(user);
    else setError("Feil e-post eller passord.");
  }

  function demo(role: Role) {
    const user = data.users.find(u => u.active && u.role === role);
    if (user) onLogin(user);
    else setError("Ingen aktiv demokonto med denne rollen.");
  }

  return <main className="login">
    <section className="panel">
      <h1>Journaloversikt</h1>
      <p className="muted">Problemorientert pasientjournal</p>
      <form onSubmit={login}>
        <label>E-post<input type="email" required value={email} onChange={e => setEmail(e.target.value)} /></label>
        <label>Passord<input type="password" required value={secret} onChange={e => setSecret(e.target.value)} /></label>
        {error && <p className="error">{error}</p>}
        <button>Logg inn</button>
      </form>
      <hr/>
      <p>Prøv en demokonto:</p>
      <div className="actions">
        <button className="secondary" onClick={() => demo("lege")}>Lege</button>
        <button className="secondary" onClick={() => demo("pasient")}>Pasient</button>
        <button className="secondary" onClick={() => demo("administrator")}>Administrator</button>
      </div>
      <p className="small muted">Studentprosjekt · Gruppe 21 · Kun fiktive data</p>
    </section>
  </main>;
}

export default function App() {
  const [data, setData] = useState<Data>(() => {
    try { return JSON.parse(localStorage.getItem("journaloversikt-basic") || "null") || createData(); }
    catch { return createData(); }
  });
  const [userId, setUserId] = useState("");
  const [patientId, setPatientId] = useState("");
  const [search, setSearch] = useState("");
  const user = data.users.find(u => u.id === userId && u.active);
  const patients = data.patients.filter(p => p.doctorId === userId);
  const patient = data.patients.find(p => p.id === patientId);
  const ownPatient = data.patients.find(p => p.userId === userId);
  const [message, setMessage] = useState("");

  function save(next: Data) {
    try {
      localStorage.setItem("journaloversikt-basic", JSON.stringify(next));
      setData(next);
      setMessage("");
      return true;
    } catch {
      setMessage("Kunne ikke lagre. Nettleserens lagringsplass kan være full.");
      return false;
    }
  }

  function openPatient(id: string, currentUser: User) {
    const target = data.patients.find(p => p.id === id);
    if (!target || !currentUser.active) return;
    if (currentUser.role === "lege" && target.doctorId !== currentUser.id) return;
    if (currentUser.role === "pasient" && target.userId !== currentUser.id) return;
    let action = "Åpnet journal";
    if (currentUser.role === "administrator") {
      const reason = window.prompt("Administrativt journalinnsyn loggføres. Oppgi begrunnelse (kun fiktiv informasjon):");
      if (!reason?.trim()) return;
      action = "Administrativt journalinnsyn: " + reason.trim();
    }
    if (save(addLog(data, currentUser, id, action))) setPatientId(id);
  }

  function login(currentUser: User) {
    setUserId(currentUser.id);
    setPatientId("");
    setSearch("");
    setMessage("");
    if (currentUser.role === "pasient") {
      const p = data.patients.find(p => p.userId === currentUser.id);
      if (p) openPatient(p.id, currentUser);
    }
  }

  function logout() {
    setUserId("");
    setPatientId("");
    setMessage("");
  }

  if (!user) return <Login data={data} onLogin={login}/>;

  return <>
    <header>
      <div className="header-inner">
        <div><strong>Journaloversikt</strong><span className="header-note">Gruppe 21</span></div>
        <div className="header-user">{user.name} · {user.role} <button className="secondary" onClick={logout}>Logg ut</button></div>
      </div>
    </header>
    <main className="container">
      <p className="demo-note">Demoversjon – kun fiktive pasientopplysninger</p>
      {message && <p className="error">{message}</p>}
      {patient && (user.role === "administrator" ||
          (user.role === "lege" && patient.doctorId === user.id) ||
          (user.role === "pasient" && patient.userId === user.id)) ?
          <Journal key={patient.id} data={data} user={user} patient={patient} save={save}
            back={user.role !== "pasient" ? () => setPatientId("") : undefined}/> :
        user.role === "administrator" ? <Admin data={data} user={user} save={save} openJournal={id => openPatient(id, user)}/> :
        user.role === "lege" ? <>
          <h1>Mine pasienter</h1>
          <section className="panel">
            <h2>Dagens avtaler</h2>
            {data.appointments.filter(a => a.doctorId === user.id && patients.some(p => p.id === a.patientId) && a.date === date() && a.status === "Bestilt").length === 0 && <p>Ingen avtaler i dag.</p>}
            {data.appointments.filter(a => a.doctorId === user.id && patients.some(p => p.id === a.patientId) && a.date === date() && a.status === "Bestilt")
              .sort((a, b) => a.time.localeCompare(b.time)).map(a =>
                <div className="line" key={a.id}><span>{a.time} – {patientName(data, a.patientId)} · {a.reason}</span>
                  <button className="secondary" onClick={() => openPatient(a.patientId, user)}>Åpne journal</button></div>)}
          </section>
          <section className="panel">
            <label>Søk etter navn eller fødselsdato<input placeholder="Søk pasient..." value={search} onChange={e => setSearch(e.target.value)} /></label>
            {patients.filter(p => matchesPatient(data, p, search))
              .map(p => <div className="line" key={p.id}><div><strong>{nameOf(data, p.userId)}</strong><br/><span className="muted">{p.birthDate}</span></div>
                <button onClick={() => openPatient(p.id, user)}>Åpne journal</button></div>)}
            {!patients.some(p => matchesPatient(data, p, search)) && <p>Ingen pasienter funnet.</p>}
          </section>
        </> : ownPatient ? <button onClick={() => openPatient(ownPatient.id, user)}>Åpne egen journal</button>
          : <p>Ingen pasientjournal er registrert for denne kontoen.</p>}
    </main>
    <footer>Journaloversikt · APP2000</footer>
  </>;
}
