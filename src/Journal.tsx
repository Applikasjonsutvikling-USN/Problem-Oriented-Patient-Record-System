import { useState } from "react";
import type { FormEvent } from "react";
import { addLog, date, entryTypes, nameOf, newId, statuses, times } from "./data.js";
import type { Data, Entry, Note, Patient, Problem, Status, User, Version } from "./data.js";

interface Props {
  data: Data;
  user: User;
  patient: Patient;
  save: (data: Data) => boolean;
  back?: () => void;
}

function value(form: FormData, key: string) {
  return String(form.get(key) || "").trim();
}

function soap(form: FormData, user: User, reason: string): Version {
  return {
    subjective: value(form, "subjective"), objective: value(form, "objective"),
    assessment: value(form, "assessment"), plan: value(form, "plan"),
    author: user.name, date: new Date().toLocaleString("sv-SE"), reason
  };
}

function validSoap(version: Version) {
  return Boolean(version.subjective && version.objective && version.assessment && version.plan);
}

function SoapFields({ version }: { version?: Version }) {
  return <>
    <label>S – Subjektivt<textarea name="subjective" defaultValue={version?.subjective} required /></label>
    <label>O – Objektivt<textarea name="objective" defaultValue={version?.objective} required /></label>
    <label>A – Vurdering<textarea name="assessment" defaultValue={version?.assessment} required /></label>
    <label>P – Plan<textarea name="plan" defaultValue={version?.plan} required /></label>
  </>;
}

function VersionText({ version }: { version: Version }) {
  return <div className="note-text">
    <p><b>Subjektivt:</b> {version.subjective}</p>
    <p><b>Objektivt:</b> {version.objective}</p>
    <p><b>Vurdering:</b> {version.assessment}</p>
    <p><b>Plan:</b> {version.plan}</p>
    <small>{version.author} · {version.date} · {version.reason}</small>
  </div>;
}

function ProblemForm({ data, user, patient, save, problem, close }: Props & { problem?: Problem; close: (id?: string) => void }) {
  const [error, setError] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const status = value(form, "status") as Status;
    const next: Problem = {
      id: problem?.id || newId(), patientId: patient.id, title: value(form, "title"),
      code: value(form, "code"), description: value(form, "description"),
      date: value(form, "date"), status, warning: value(form, "warning"),
      followUp: form.get("followUp") === "on",
      endDate: status === "Løst" ? value(form, "endDate") || date() : "",
      related: form.getAll("related").map(String)
    };
    if (!next.title || !next.description) { setError("Fyll inn navn og beskrivelse."); return; }
    if (next.endDate && next.endDate < next.date) { setError("Sluttdato kan ikke være før startdato."); return; }
    const firstNote = soap(form, user, "Første notat");
    if (!problem && !validSoap(firstNote)) { setError("Fyll inn alle SOAP-feltene."); return; }
    const updated = { ...data, problems: problem ? data.problems.map(p => p.id === next.id ? next : p) : [...data.problems, next] };
    if (!problem) updated.notes = [...data.notes, { id: newId(), problemIds: [next.id],
      versions: [firstNote] }];
    if (save(addLog(updated, user, patient.id, problem ? "Endret problem" : "Opprettet problem"))) close(next.id);
  }
  return <section className="panel">
    <h2>{problem ? "Rediger problem" : "Nytt problem"}</h2>
    <form onSubmit={submit}>
      <label>Navn på problem<input name="title" required defaultValue={problem?.title}/></label>
      <label>Diagnosekode (valgfritt)<input name="code" defaultValue={problem?.code}/></label>
      <label>Beskrivelse<textarea name="description" required defaultValue={problem?.description}/></label>
      <div className="form-row">
        <label>Startdato<input name="date" type="date" required defaultValue={problem?.date || date()}/></label>
        <label>Status<select name="status" defaultValue={problem?.status || "Aktiv"}>
          {statuses.map(status => <option key={status}>{status}</option>)}</select></label>
        <label>Sluttdato (hvis løst)<input name="endDate" type="date" defaultValue={problem?.endDate}/></label>
      </div>
      <label>Varsel<select name="warning" defaultValue={problem?.warning || ""}>
        <option value="">Ingen</option><option>Allergi</option><option>Kritisk tilstand</option><option>Smitte</option>
      </select></label>
      <label className="check"><input type="checkbox" name="followUp" defaultChecked={problem?.followUp ?? false}/> Følg med på mulig tilbakefall</label>
      <fieldset><legend>Relaterte problemer</legend>
        {data.problems.filter(p => p.patientId === patient.id && p.id !== problem?.id).map(p =>
          <label className="check" key={p.id}><input type="checkbox" name="related" value={p.id}
            defaultChecked={problem?.related.includes(p.id)}/>{p.title}</label>)}
      </fieldset>
      {!problem && <><h3>Første SOAP-notat</h3><SoapFields/></>}
      {error && <p className="error" role="alert">{error}</p>}
      <div className="actions"><button>Lagre</button><button type="button" className="secondary" onClick={() => close()}>Avbryt</button></div>
    </form>
  </section>;
}

function NoteForm({ data, user, patient, save, problem, note, close }: Props & { problem: Problem; note?: Note; close: () => void }) {
  const [error, setError] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const version = soap(form, user, note ? value(form, "reason") : "Nytt notat");
    if (!validSoap(version) || (note && !version.reason)) { setError("Fyll inn alle feltene."); return; }
    const ids = [problem.id, ...form.getAll("problems").map(String)];
    const notes = note ? data.notes.map(n => n.id === note.id ? { ...n, versions: [...n.versions, version] } : n)
      : [...data.notes, { id: newId(), problemIds: ids, versions: [version] }];
    if (save(addLog({ ...data, notes }, user, patient.id, note ? "Rettet notat" : "Opprettet notat"))) close();
  }
  return <section className="panel">
    <h3>{note ? "Rett notat" : "Nytt SOAP-notat"}</h3>
    <form onSubmit={submit}>
      <SoapFields version={note?.versions[note.versions.length - 1]}/>
      {note ? <label>Begrunnelse for retting<textarea name="reason" required/></label> :
        <fieldset><legend>Knytt også til andre problemer</legend>
          {data.problems.filter(p => p.patientId === patient.id && p.id !== problem.id).map(p =>
            <label key={p.id} className="check"><input name="problems" type="checkbox" value={p.id}/>{p.title}</label>)}
        </fieldset>}
      {error && <p className="error" role="alert">{error}</p>}
      <div className="actions"><button>Lagre notat</button><button type="button" className="secondary" onClick={close}>Avbryt</button></div>
    </form>
  </section>;
}

function EntryForm({ data, user, patient, save, problem, close }: Props & { problem: Problem; close: () => void }) {
  const [error, setError] = useState("");
  const [type, setType] = useState("Legemiddel");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const entry: Entry = { id: newId(), problemId: problem.id, type, title: value(form, "title"),
      text: value(form, "text"), date: value(form, "date"), author: user.name };
    if (!entry.title || !entry.text) { setError("Fyll inn tittel og detaljer."); return; }

    function finish() {
      if (save(addLog({ ...data, entries: [...data.entries, entry] }, user, patient.id, "La til " + type.toLowerCase()))) close();
    }

    const file = form.get("file");
    if ((type === "Bilde" || type === "Dokument") && (!(file instanceof File) || !file.size)) {
      setError("Velg et vedlegg som ikke er tomt."); return;
    }
    if (file instanceof File && file.size > 0) {
      if (file.size > 1024 * 1024) { setError("Velg en fil under 1 MB."); return; }
      if (type === "Bilde" && !file.type.startsWith("image/")) { setError("Velg et bilde."); return; }
      const reader = new FileReader();
      reader.onload = () => { entry.fileName = file.name; entry.fileUrl = String(reader.result); finish(); };
      reader.onerror = () => setError("Kunne ikke lese filen.");
      reader.readAsDataURL(file);
    } else finish();
  }
  return <section className="panel">
    <h3>Ny oppføring</h3>
    <form onSubmit={submit}>
      <label>Type<select value={type} onChange={e => setType(e.target.value)}>{entryTypes.map(t => <option key={t}>{t}</option>)}</select></label>
      <label>{type === "Legemiddel" ? "Legemiddelnavn" : "Tittel"}<input name="title" required /></label>
      <label>{type === "Legemiddel" ? "Reseptdetaljer (kun demo)" : "Detaljer"}<textarea name="text" required /></label>
      <label>Dato<input type="date" name="date" defaultValue={date()} required/></label>
      {(type === "Dokument" || type === "Bilde") && <label>Vedlegg (maks 1 MB)<input name="file" type="file" required accept={type === "Bilde" ? "image/*" : undefined}/></label>}
      {error && <p className="error">{error}</p>}
      <div className="actions"><button>Lagre</button><button type="button" className="secondary" onClick={close}>Avbryt</button></div>
    </form>
  </section>;
}

function EntryText({ entry }: { entry: Entry }) {
  return <article className="record">
    <strong>{entry.title}</strong><span className="muted"> · {entry.type} · {entry.date}</span>
    <p>{entry.text}</p>
    {entry.fileUrl && entry.type === "Bilde" && <img className="attachment" src={entry.fileUrl} alt={entry.title}/>}
    {entry.fileUrl && <p><a href={entry.fileUrl} download={entry.fileName || "vedlegg"}>Last ned {entry.fileName}</a></p>}
    <small>{entry.author}</small>
  </article>;
}

function ProblemDetail(props: Props & { problem: Problem; open: (id: string) => void; close: () => void }) {
  const { data, patient, user, save, problem, open, close } = props;
  const doctor = user.role === "lege";
  const [form, setForm] = useState("");
  const [editing, setEditing] = useState<Note>();
  const [filter, setFilter] = useState("Alle");
  const notes = data.notes.filter(n => n.problemIds.includes(problem.id));
  const entries = data.entries.filter(e => e.problemId === problem.id);
  const corrections = data.corrections.filter(c => c.problemId === problem.id);
  function correct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const text = value(formData, "text");
    if (!text) return;
    if (save(addLog({ ...data, corrections: [...data.corrections,
      { id: newId(), problemId: problem.id, text, date: date(), done: false }] }, user, patient.id, "Sendte rettingsforespørsel"))) setForm("");
  }
  const latest = (note: Note) => note.versions[note.versions.length - 1];

  if (form === "edit") return <ProblemForm {...props} problem={problem} close={() => setForm("")}/>;
  return <>
    <button className="secondary" onClick={close}>Til problemoversikt</button>
    <section className="panel">
      <div className="heading"><div><h2>{problem.title}</h2><p className="muted">{problem.code || "Ingen diagnosekode"} · {problem.status}</p></div>
        {doctor && <button className="secondary" onClick={() => setForm("edit")}>Rediger problem</button>}</div>
      {problem.warning && <p className="warning">{problem.warning}</p>}
      {problem.followUp && <p className="follow-up">Obs: mulig tilbakefall – følg med på dette problemet.</p>}
      <p>{problem.description}</p>
      <p>Start: {problem.date}{problem.endDate && " · Avsluttet: " + problem.endDate}</p>
      {problem.related.length > 0 && <div className="actions"><span>Relaterte problemer:</span>
        {data.problems.filter(p => p.patientId === patient.id && problem.related.includes(p.id))
          .map(p => <button className="secondary" key={p.id} onClick={() => open(p.id)}>{p.title}</button>)}</div>}
    </section>
    <div className="actions">
      {doctor ? <><button onClick={() => { setEditing(undefined); setForm("note"); }}>Nytt SOAP-notat</button>
        <button onClick={() => setForm("entry")}>Legg til oppføring</button></> :
        user.role === "pasient" && <button onClick={() => setForm("correction")}>Meld fra om feil</button>}
    </div>
    {form === "note" && <NoteForm key={editing?.id || "new"} {...props} note={editing} close={() => setForm("")}/>}
    {form === "entry" && <EntryForm {...props} close={() => setForm("")}/>}
    {form === "correction" && <section className="panel"><form onSubmit={correct}>
      <label>Hva er feil?<textarea name="text" required /></label><div className="actions"><button>Send forespørsel</button><button type="button" className="secondary" onClick={() => setForm("")}>Avbryt</button></div>
    </form></section>}
    <section className="panel">
      <h2>Historikk</h2>
      <div className="tabs">{["Alle", "Notater", ...entryTypes].map(t =>
        <button key={t} className={filter === t ? "selected" : "secondary"} onClick={() => setFilter(t)}>{t}</button>)}</div>
      {[
        ...notes.filter(() => filter === "Alle" || filter === "Notater").map(n => ({ id: n.id, date: n.versions[0].date, note: n })),
        ...entries.filter(e => filter === "Alle" || filter === e.type).map(e => ({ id: e.id, date: e.date, entry: e }))
      ].sort((a, b) => b.date.localeCompare(a.date)).map(item =>
        "note" in item ? <article key={item.id} className="record">
          <strong>SOAP-notat</strong>
          <p className="small muted">Opprettet av {item.note.versions[0].author} · {item.note.versions[0].date}</p>
          {item.note.versions.length > 1 && <p className="small muted">Sist rettet av {latest(item.note).author} · {latest(item.note).date}</p>}
          <VersionText version={latest(item.note)}/>
          {item.note.versions.length > 1 && <details><summary>Endringshistorikk ({item.note.versions.length} versjoner)</summary>
            {item.note.versions.map((version, i) => <div className="old-version" key={i}><b>Versjon {i + 1}</b><VersionText version={version}/></div>)}</details>}
          {doctor && <button className="secondary" onClick={() => { setEditing(item.note); setForm("note"); window.scrollTo(0, 0); }}>Rett notat</button>}
        </article> : <EntryText key={item.id} entry={item.entry}/>)}
      {(filter === "Alle" ? notes.length + entries.length === 0 : filter === "Notater" ? notes.length === 0 : !entries.some(e => e.type === filter)) && <p>Ingen oppføringer.</p>}
    </section>
    {corrections.length > 0 && <section className="panel"><h2>Rettingsforespørsler</h2>
      {corrections.map(c => <div className="record" key={c.id}><p>{c.text}</p><p className="muted">{c.date} · {c.done ? "Behandlet" : "Åpen"}</p>
        {doctor && !c.done && <button onClick={() => save(addLog({ ...data, corrections: data.corrections.map(x => x.id === c.id ? { ...x, done: true } : x) }, user, patient.id, "Behandlet rettingsforespørsel"))}>Marker som behandlet</button>}</div>)}
    </section>}
  </>;
}

function Appointments({ data, user, patient, save }: Props) {
  const [day, setDay] = useState(date(1));
  const [time, setTime] = useState("");
  const [message, setMessage] = useState("");
  const doctor = data.users.find(u => u.id === patient.doctorId && u.active && u.role === "lege");
  const freeTimes = times.filter(t => !data.appointments.some(a => a.doctorId === patient.doctorId && a.date === day &&
    a.time === t && a.status !== "Avbestilt") && (day > date() || (day === date() && t > new Date().toTimeString().slice(0, 5))));
  function book(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    if (!doctor || !freeTimes.includes(time)) { setMessage("Velg en ledig time."); return; }
    const form = new FormData(event.currentTarget);
    const reason = value(form, "reason");
    if (!reason) { setMessage("Skriv inn årsak."); return; }
    if (save(addLog({ ...data, appointments: [...data.appointments, { id: newId(), patientId: patient.id,
      doctorId: doctor.id, date: day, time, reason, status: "Bestilt" }] },
      user, patient.id, "Bestilte time"))) {
      setMessage("Bekreftelse: Time hos " + doctor.name + " er bestilt " + day + " kl. " + time + ".");
      setTime("");
      event.currentTarget.reset();
    }
  }
  return <>
    {user.role === "pasient" && <section className="panel"><h2>Bestill time</h2>
      <p>Fastlege: {doctor?.name || "Ikke tildelt"}</p>
      {doctor && <form onSubmit={book}>
        <label>Dato<input type="date" min={date()} value={day} onChange={e => { setDay(e.target.value); setTime(""); }} required/></label>
        <label>Ledige tider<select value={time} onChange={e => setTime(e.target.value)} required>
          <option value="">Velg tidspunkt</option>{freeTimes.map(t => <option key={t}>{t}</option>)}</select></label>
        {freeTimes.length === 0 && <p>Ingen ledige tider denne dagen.</p>}
        <label>Årsak<input name="reason" required/></label>
        <button disabled={!freeTimes.includes(time)}>Bestill</button>
      </form>}
    </section>}
    {message && <p className="panel" role="status">{message}</p>}
    <section className="panel"><h2>Timeavtaler</h2>
      {data.appointments.filter(a => a.patientId === patient.id).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).map(a =>
        <div className="record" key={a.id}><b>{a.date} kl. {a.time}</b><p>{a.reason} · {nameOf(data, a.doctorId)}</p>
          <p>{a.status}</p>{a.status === "Bestilt" && <div className="actions">
            {user.role === "pasient" && (a.date > date() || (a.date === date() && a.time > new Date().toTimeString().slice(0, 5))) &&
              <button className="secondary" onClick={() => {
                setMessage("");
                if (save(addLog({ ...data, appointments: data.appointments.map(x =>
                  x.id === a.id ? { ...x, status: "Avbestilt" } : x) }, user, patient.id, "Avbestilte time")))
                  setMessage("Bekreftelse: Timen " + a.date + " kl. " + a.time + " er avbestilt.");
              }}>Avbestill</button>}
            {user.role === "lege" && a.doctorId === user.id && a.date <= date() && <button onClick={() => save(addLog({ ...data, appointments: data.appointments.map(x =>
              x.id === a.id ? { ...x, status: "Fullført" } : x) }, user, patient.id, "Fullførte time"))}>Fullført</button>}
          </div>}</div>)}
      {!data.appointments.some(a => a.patientId === patient.id) && <p>Ingen avtaler.</p>}
    </section>
  </>;
}

export default function Journal(props: Props) {
  const { data, user, patient, back } = props;
  const [tab, setTab] = useState("Problemer");
  const [selected, setSelected] = useState("");
  const [creating, setCreating] = useState(false);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("Alle");
  const [since, setSince] = useState("");
  const problems = data.problems.filter(p => p.patientId === patient.id);
  const problem = problems.find(p => p.id === selected);
  const filtered = problems.filter(p => {
    const notes = data.notes.filter(n => n.problemIds.includes(p.id)).flatMap(n => n.versions);
    const entries = data.entries.filter(e => e.problemId === p.id);
    const text = [p.title, p.code, p.description, ...notes.map(n => n.subjective + " " + n.objective + " " + n.assessment + " " + n.plan),
      ...entries.map(e => e.title + " " + e.text)].join(" ").toLowerCase();
    return text.includes(search.toLowerCase()) && (status === "Alle" || p.status === status) && (!since || p.date >= since);
  }).sort((a, b) => statuses.indexOf(a.status) - statuses.indexOf(b.status));

  function open(id: string) { setTab("Problemer"); setSelected(id); setCreating(false); }
  return <>
    {back && <button className="secondary" onClick={back}>{user.role === "administrator" ? "Til administrasjon" : "Til pasientlisten"}</button>}
    {user.role === "administrator" && <p className="demo-note">Administrativt journalinnsyn – lesemodus. Åpningen er loggført.</p>}
    <div className="heading patient-heading"><div><h1>{nameOf(data, patient.userId)}</h1><p className="muted">Født {patient.birthDate} · Fastlege: {nameOf(data, patient.doctorId)}</p></div></div>
    {problems.filter(p => p.warning).map(p =>
      <button key={p.id} className="warning warning-button" onClick={() => open(p.id)}>{p.warning}: {p.title}</button>)}
    {problems.filter(p => p.followUp).map(p =>
      <button key={p.id} className="follow-up warning-button" onClick={() => open(p.id)}>Følg med: {p.title}</button>)}
    <div className="tabs main-tabs">{["Problemer", "Legemidler", "Timeavtaler", "Tilgangslogg"].map(t =>
      <button key={t} className={tab === t ? "selected" : "secondary"} onClick={() => { setTab(t); setSelected(""); setCreating(false); }}>{t}</button>)}</div>
    {tab === "Problemer" && (creating ? <ProblemForm {...props} close={id => { setCreating(false); if (id) open(id); }}/> :
      problem ? <ProblemDetail key={problem.id} {...props} problem={problem} open={open} close={() => setSelected("")}/> :
      <>
        <div className="heading"><h2>Problemoversikt</h2>{user.role === "lege" && <button onClick={() => setCreating(true)}>Nytt problem</button>}</div>
        <section className="panel form-row">
          <label>Søk<input placeholder="Problem, kode eller notat" value={search} onChange={e => setSearch(e.target.value)}/></label>
          <label>Status<select value={status} onChange={e => setStatus(e.target.value)}>{["Alle", ...statuses].map(s => <option key={s}>{s}</option>)}</select></label>
          <label>Startdato fra<input type="date" value={since} onChange={e => setSince(e.target.value)}/></label>
        </section>
        <div className="cards">{filtered.map(p => {
          const versions = data.notes.filter(n => n.problemIds.includes(p.id)).flatMap(n => n.versions).sort((a, b) => b.date.localeCompare(a.date));
          return <article className="panel problem-card" key={p.id}>
            <h3>{p.title}</h3><p className="muted">{p.code || "Ingen kode"} · {p.status}</p>
            {p.warning && <p className="warning">{p.warning}</p>}
            {p.followUp && <p className="follow-up">Følg med på mulig tilbakefall</p>}
            <p>{p.description}</p><small>Start: {p.date}</small>
            <p className="small">Siste notat: {versions[0]?.date || "Ingen"}</p>
            <button onClick={() => open(p.id)}>Åpne problem</button>
          </article>;
        })}</div>
        {filtered.length === 0 && <p>Ingen problemer funnet.</p>}
      </>)}
    {tab === "Legemidler" && <section className="panel"><h2>Legemidler</h2>
      {data.entries.filter(e => e.type === "Legemiddel" && problems.some(p => p.id === e.problemId))
        .map(e => <div key={e.id}><button className="text-button" onClick={() => open(e.problemId)}>{problems.find(p => p.id === e.problemId)?.title}</button><EntryText entry={e}/></div>)}
      {!data.entries.some(e => e.type === "Legemiddel" && problems.some(p => p.id === e.problemId)) && <p>Ingen legemidler registrert.</p>}
    </section>}
    {tab === "Timeavtaler" && <Appointments {...props}/>}
    {tab === "Tilgangslogg" && <section className="panel"><h2>Tilgangslogg</h2>
      {data.logs.filter(l => l.patientId === patient.id).map((l, i) => <div className="line" key={i}><span>{l.user} – {l.action}</span><small>{l.date}</small></div>)}
    </section>}
  </>;
}
