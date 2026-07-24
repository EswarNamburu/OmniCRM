import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowLeft, Bot, BriefcaseBusiness, Building2, CalendarClock, Check,
  ChevronRight, CircleDollarSign, Clock3, FileText, LayoutDashboard,
  LogOut, Mail, Menu, MessageSquareText, MoreHorizontal, Pencil, Phone,
  Plus, Search, Sparkles, Trash2, UserRound, UsersRound, X
} from "lucide-react";
import "./styles.css";

const API = import.meta.env.VITE_API_URL || "/api";
const emptyCustomer = {
  first_name: "", last_name: "", email: "", phone: "", company: "", role: "",
  status: "lead", value: "", owner: "", next_follow_up: ""
};
const statuses = ["lead", "qualified", "proposal", "customer", "inactive"];

async function request(path, options = {}) {
  const response = await fetch(`${API}${path}`, {
    headers: { "Content-Type": "application/json", ...options.headers },
    ...options
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.detail || "Something went wrong");
  }
  return response.status === 204 ? null : response.json();
}

function Logo() {
  return <div className="logo"><span><Sparkles size={18} /></span> orbit<span className="logo-dot">.</span></div>;
}

function Login({ onLogin }) {
  const [email, setEmail] = useState("alex@orbitcrm.io");
  const [password, setPassword] = useState("demo");
  return (
    <main className="login-page">
      <div className="login-art">
        <Logo />
        <div className="orb orb-one" /><div className="orb orb-two" />
        <div className="login-quote">
          <p>“The best sales tools disappear into the work.”</p>
          <span>Meet your calmer, smarter CRM.</span>
        </div>
      </div>
      <section className="login-panel">
        <form className="login-card" onSubmit={(e) => { e.preventDefault(); onLogin(); }}>
          <div className="mobile-logo"><Logo /></div>
          <p className="eyebrow">WELCOME BACK</p>
          <h1>Sign in to Orbit</h1>
          <p className="muted">Your pipeline is waiting for you.</p>
          <label>Work email<input type="email" value={email} onChange={e => setEmail(e.target.value)} required /></label>
          <label>Password<input type="password" value={password} onChange={e => setPassword(e.target.value)} required /></label>
          <div className="login-row"><label className="check"><input type="checkbox" defaultChecked /> Keep me signed in</label><a>Forgot password?</a></div>
          <button className="primary wide" type="submit">Sign in <ChevronRight size={17} /></button>
          <p className="demo-note"><Sparkles size={14} /> Demo login — any valid email and password work</p>
        </form>
      </section>
    </main>
  );
}

function Sidebar({ onLogout, onAdd }) {
  return (
    <aside className="sidebar">
      <Logo />
      <nav>
        <button className="active"><LayoutDashboard size={19} /> Customers</button>
        <button onClick={onAdd}><Plus size={19} /> Add customer</button>
        <button><Bot size={19} /> AI workspace <span className="soon">4</span></button>
      </nav>
      <div className="sidebar-bottom">
        <div className="avatar">AS</div><div><strong>Alex Smith</strong><span>Sales Executive</span></div>
        <button className="icon-btn" onClick={onLogout} title="Sign out"><LogOut size={17} /></button>
      </div>
    </aside>
  );
}

function Status({ value }) {
  return <span className={`status status-${value}`}><i />{value}</span>;
}

function CustomerList({ onSelect, onAdd, refreshKey }) {
  const [data, setData] = useState({ items: [], total: 0 });
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(true);
      request(`/customers?search=${encodeURIComponent(search)}&status=${filter}`)
        .then(setData).catch(e => setError(e.message)).finally(() => setLoading(false));
    }, 180);
    return () => clearTimeout(timer);
  }, [search, filter, refreshKey]);

  return (
    <section className="page">
      <header className="topbar"><button className="mobile-menu"><Menu /></button><div /><button className="icon-btn"><MessageSquareText size={19} /></button><div className="avatar small">AS</div></header>
      <div className="page-content">
        <div className="title-row">
          <div><p className="eyebrow">RELATIONSHIPS</p><h1>Customers</h1><p className="muted">Keep every conversation moving forward.</p></div>
          <button className="primary" onClick={onAdd}><Plus size={18} /> Add customer</button>
        </div>
        <div className="metrics">
          <div><span>Total relationships</span><strong>{data.total}</strong><UsersRound /></div>
          <div><span>Active pipeline</span><strong>{data.items.filter(c => !["customer", "inactive"].includes(c.status)).length}</strong><BriefcaseBusiness /></div>
          <div><span>Customers won</span><strong>{data.items.filter(c => c.status === "customer").length}</strong><Check /></div>
        </div>
        <div className="table-card">
          <div className="toolbar">
            <div className="search"><Search size={18} /><input placeholder="Search name, company, or email…" value={search} onChange={e => setSearch(e.target.value)} /></div>
            <select value={filter} onChange={e => setFilter(e.target.value)}><option value="">All stages</option>{statuses.map(s => <option key={s}>{s}</option>)}</select>
          </div>
          {error && <div className="alert">{error}</div>}
          {loading ? <div className="empty">Loading relationships…</div> : data.items.length === 0 ? (
            <div className="empty"><div className="empty-icon"><UsersRound /></div><h3>No customers found</h3><p>Add your first relationship or change the filters.</p><button className="secondary" onClick={onAdd}><Plus size={17}/> Add customer</button></div>
          ) : (
            <div className="table-scroll"><table><thead><tr><th>Customer</th><th>Company</th><th>Stage</th><th>Owner</th><th>Next follow-up</th><th /></tr></thead>
              <tbody>{data.items.map(c => <tr key={c.id} onClick={() => onSelect(c.id)}>
                <td><div className="person"><div className="avatar">{c.first_name[0]}{c.last_name[0]}</div><div><strong>{c.first_name} {c.last_name}</strong><span>{c.email}</span></div></div></td>
                <td><strong>{c.company || "—"}</strong><span className="sub">{c.role || ""}</span></td>
                <td><Status value={c.status} /></td><td>{c.owner || "Unassigned"}</td>
                <td>{c.next_follow_up ? new Date(c.next_follow_up).toLocaleDateString() : <span className="muted">Not scheduled</span>}</td>
                <td><ChevronRight size={18} /></td>
              </tr>)}</tbody></table></div>
          )}
        </div>
      </div>
    </section>
  );
}

function CustomerForm({ customer, onClose, onSaved }) {
  const [form, setForm] = useState(customer ? {
    ...customer, next_follow_up: customer.next_follow_up ? customer.next_follow_up.slice(0, 16) : ""
  } : emptyCustomer);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const submit = async (e) => {
    e.preventDefault(); setSaving(true); setError("");
    const payload = { ...form, next_follow_up: form.next_follow_up || null };
    ["id", "created_at", "updated_at"].forEach(k => delete payload[k]);
    try {
      const saved = await request(customer ? `/customer/${customer.id}` : "/customers", {
        method: customer ? "PUT" : "POST", body: JSON.stringify(payload)
      });
      onSaved(saved);
    } catch (e) { setError(e.message); } finally { setSaving(false); }
  };
  return (
    <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <form className="modal form-modal" onSubmit={submit}>
        <div className="modal-head"><div><p className="eyebrow">{customer ? "UPDATE RELATIONSHIP" : "NEW RELATIONSHIP"}</p><h2>{customer ? "Edit customer" : "Add a customer"}</h2></div><button type="button" className="icon-btn" onClick={onClose}><X /></button></div>
        {error && <div className="alert">{error}</div>}
        <div className="form-grid">
          <label>First name<input value={form.first_name} onChange={set("first_name")} required /></label>
          <label>Last name<input value={form.last_name} onChange={set("last_name")} required /></label>
          <label className="span-2">Work email<input type="email" value={form.email} onChange={set("email")} required /></label>
          <label>Phone<input value={form.phone || ""} onChange={set("phone")} /></label>
          <label>Company<input value={form.company || ""} onChange={set("company")} /></label>
          <label>Role<input value={form.role || ""} onChange={set("role")} /></label>
          <label>Pipeline stage<select value={form.status} onChange={set("status")}>{statuses.map(s => <option key={s}>{s}</option>)}</select></label>
          <label>Potential value<input value={form.value || ""} placeholder="$25,000" onChange={set("value")} /></label>
          <label>Owner<input value={form.owner || ""} onChange={set("owner")} /></label>
          <label className="span-2">Next follow-up<input type="datetime-local" value={form.next_follow_up || ""} onChange={set("next_follow_up")} /></label>
        </div>
        <div className="modal-actions"><button type="button" className="ghost" onClick={onClose}>Cancel</button><button className="primary" disabled={saving}>{saving ? "Saving…" : customer ? "Save changes" : "Create customer"}</button></div>
      </form>
    </div>
  );
}

const aiFeatures = [
  ["follow-up-email", Mail, "Follow-up email", "Draft a personal email"],
  ["summarize-notes", FileText, "Summarize notes", "Distill key context"],
  ["next-best-action", Sparkles, "Next best action", "Get a smart recommendation"],
  ["meeting-summary", MessageSquareText, "Meeting summary", "Turn notes into actions"]
];

function AIPanel({ customer, onActivity }) {
  const [active, setActive] = useState(null);
  const [instruction, setInstruction] = useState("");
  const [transcript, setTranscript] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const run = async () => {
    setLoading(true); setResult(null);
    try {
      const response = await request(`/ai/${active}/${customer.id}`, {
        method: "POST", body: JSON.stringify({ instruction: instruction || null, meeting_transcript: transcript || null })
      });
      setResult(response); onActivity();
    } catch (e) { setResult({ result: e.message, provider: "error" }); } finally { setLoading(false); }
  };
  return (
    <div className="ai-card">
      <div className="ai-title"><div className="ai-icon"><Bot /></div><div><p className="eyebrow">ORBIT AI</p><h3>Your sales copilot</h3></div></div>
      {!active ? <div className="ai-actions">{aiFeatures.map(([key, Icon, title, text]) =>
        <button key={key} onClick={() => setActive(key)}><Icon size={18} /><span><strong>{title}</strong><small>{text}</small></span><ChevronRight size={16} /></button>
      )}</div> : <div className="ai-run">
        <button className="back-link" onClick={() => { setActive(null); setResult(null); }}><ArrowLeft size={15} /> All actions</button>
        <h3>{aiFeatures.find(f => f[0] === active)[2]}</h3>
        {active === "meeting-summary" && <textarea rows="5" placeholder="Paste a meeting transcript (optional)…" value={transcript} onChange={e => setTranscript(e.target.value)} />}
        <textarea rows="2" placeholder="Add a custom instruction (optional)…" value={instruction} onChange={e => setInstruction(e.target.value)} />
        <button className="primary wide" onClick={run} disabled={loading}><Sparkles size={16} /> {loading ? "Thinking…" : "Generate"}</button>
        {result && <div className="ai-result"><div><span>Generated result</span><small>{result.provider}</small></div><pre>{result.result}</pre><button className="secondary" onClick={() => navigator.clipboard.writeText(result.result)}>Copy to clipboard</button></div>}
      </div>}
    </div>
  );
}

function CustomerDetail({ id, onBack, onEdit, onDeleted }) {
  const [customer, setCustomer] = useState(null);
  const [notes, setNotes] = useState([]);
  const [timeline, setTimeline] = useState([]);
  const [note, setNote] = useState("");
  const [tab, setTab] = useState("notes");
  const [error, setError] = useState("");
  const loadActivity = () => {
    request(`/notes/${id}`).then(setNotes);
    request(`/timeline/${id}`).then(setTimeline);
  };
  useEffect(() => {
    request(`/customer/${id}`).then(setCustomer).catch(e => setError(e.message));
    loadActivity();
  }, [id]);
  const addNote = async (e) => {
    e.preventDefault();
    if (!note.trim()) return;
    await request("/notes", { method: "POST", body: JSON.stringify({ customer_id: id, content: note, author: "Alex Smith" }) });
    setNote(""); loadActivity();
  };
  const remove = async () => {
    if (!confirm(`Delete ${customer.first_name} ${customer.last_name}? This cannot be undone.`)) return;
    await request(`/customer/${id}`, { method: "DELETE" }); onDeleted();
  };
  if (error) return <section className="page"><div className="page-content"><div className="alert">{error}</div></div></section>;
  if (!customer) return <section className="page"><div className="empty">Loading customer…</div></section>;
  return (
    <section className="page detail-page">
      <header className="topbar"><button className="back-link" onClick={onBack}><ArrowLeft size={17} /> Customers</button><div /><button className="secondary" onClick={() => onEdit(customer)}><Pencil size={16} /> Edit</button><button className="icon-btn danger" onClick={remove}><Trash2 size={18} /></button></header>
      <div className="page-content detail-content">
        <div className="profile-head">
          <div className="avatar hero">{customer.first_name[0]}{customer.last_name[0]}</div>
          <div><div className="profile-name"><h1>{customer.first_name} {customer.last_name}</h1><Status value={customer.status} /></div><p>{customer.role || "Contact"} at <strong>{customer.company || "Independent"}</strong></p></div>
        </div>
        <div className="detail-grid">
          <div className="detail-main">
            <div className="info-card">
              <div><Mail /><span>Email</span><a href={`mailto:${customer.email}`}>{customer.email}</a></div>
              <div><Phone /><span>Phone</span><strong>{customer.phone || "Not provided"}</strong></div>
              <div><CircleDollarSign /><span>Potential value</span><strong>{customer.value || "Not set"}</strong></div>
              <div><CalendarClock /><span>Next follow-up</span><strong>{customer.next_follow_up ? new Date(customer.next_follow_up).toLocaleString() : "Not scheduled"}</strong></div>
            </div>
            <div className="activity-card">
              <div className="tabs"><button className={tab === "notes" ? "active" : ""} onClick={() => setTab("notes")}>Notes <span>{notes.length}</span></button><button className={tab === "timeline" ? "active" : ""} onClick={() => setTab("timeline")}>Timeline <span>{timeline.length}</span></button></div>
              {tab === "notes" ? <>
                <form className="note-form" onSubmit={addNote}><textarea placeholder="Add a note about this customer…" value={note} onChange={e => setNote(e.target.value)} rows="3" /><div><span>Logged as Alex Smith</span><button className="primary" disabled={!note.trim()}>Add note</button></div></form>
                <div className="feed">{notes.length === 0 ? <div className="empty compact">No notes yet. Capture the first conversation.</div> : notes.map(n => <article key={n.id}><div className="avatar small">{n.author.slice(0,2).toUpperCase()}</div><div><div className="feed-meta"><strong>{n.author}</strong><time>{new Date(n.created_at).toLocaleString()}</time></div><p>{n.content}</p></div></article>)}</div>
              </> : <div className="timeline">{timeline.map((item, i) => <article key={item.id}><div className="timeline-mark">{item.kind === "note_added" ? <MessageSquareText /> : item.kind === "ai_generated" ? <Sparkles /> : <Clock3 />}</div><div><strong>{item.title}</strong><p>{item.detail}</p><time>{new Date(item.created_at).toLocaleString()}</time></div>{i < timeline.length - 1 && <i />}</article>)}</div>}
            </div>
          </div>
          <aside><AIPanel customer={customer} onActivity={loadActivity} />
            <div className="owner-card"><p className="eyebrow">RELATIONSHIP OWNER</p><div className="person"><div className="avatar">AS</div><div><strong>{customer.owner || "Unassigned"}</strong><span>Sales Executive</span></div></div></div>
          </aside>
        </div>
      </div>
    </section>
  );
}

function App() {
  const [loggedIn, setLoggedIn] = useState(() => localStorage.getItem("orbit-session") === "1");
  const [selected, setSelected] = useState(null);
  const [editing, setEditing] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  if (!loggedIn) return <Login onLogin={() => { localStorage.setItem("orbit-session", "1"); setLoggedIn(true); }} />;
  const add = () => { setEditing(null); setFormOpen(true); };
  return <div className="app-shell">
    <Sidebar onAdd={add} onLogout={() => { localStorage.removeItem("orbit-session"); setLoggedIn(false); }} />
    {selected ? <CustomerDetail id={selected} onBack={() => setSelected(null)} onEdit={c => { setEditing(c); setFormOpen(true); }} onDeleted={() => { setSelected(null); setRefreshKey(x => x + 1); }} />
      : <CustomerList onSelect={setSelected} onAdd={add} refreshKey={refreshKey} />}
    {formOpen && <CustomerForm customer={editing} onClose={() => setFormOpen(false)} onSaved={c => { setFormOpen(false); setRefreshKey(x => x + 1); if (editing) { setSelected(null); setTimeout(() => setSelected(c.id), 0); } else setSelected(c.id); }} />}
  </div>;
}

createRoot(document.getElementById("root")).render(<React.StrictMode><App /></React.StrictMode>);
