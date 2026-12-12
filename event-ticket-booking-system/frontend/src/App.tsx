import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { ArrowUpRight, CalendarDays, Ticket, Search, MapPin, LogOut, Plus, X, CheckCircle2, ShieldCheck } from 'lucide-react';
import { api, setToken } from './api';
import type { Booking, EventItem, User } from './types';

function App() {
  const [user, setUser] = useState<User | null>(() => {
    const raw = localStorage.getItem('gather_user');
    return raw ? JSON.parse(raw) as User : null;
  });
  const navigate = useNavigate();

  function signOut() {
    setToken(null); localStorage.removeItem('gather_user'); setUser(null); navigate('/');
  }
  function signedIn(nextUser: User, token: string) {
    setToken(token); localStorage.setItem('gather_user', JSON.stringify(nextUser)); setUser(nextUser); navigate('/');
  }

  return <div className="min-h-screen">
    <header className="topbar">
      <Link to="/" className="brand"><span className="brand-mark">g.</span> gather</Link>
      <nav>
        <Link to="/">Discover</Link>
        {user && <Link to="/bookings">My bookings</Link>}
        {user?.role === 'ADMIN' && <Link to="/admin">Admin</Link>}
      </nav>
      <div className="nav-actions">
        {user ? <><span className="user-chip">{user.name}</span><button className="icon-button" onClick={signOut} title="Sign out"><LogOut size={17}/></button></> :
          <><Link className="nav-login" to="/login">Log in</Link><Link className="button button-small" to="/register">Get started <ArrowUpRight size={15}/></Link></>}
      </div>
    </header>
    <main>
      <Routes>
        <Route path="/" element={<Home user={user} />} />
        <Route path="/login" element={user ? <Navigate to="/" /> : <Auth mode="login" onSuccess={signedIn}/>} />
        <Route path="/register" element={user ? <Navigate to="/" /> : <Auth mode="register" onSuccess={signedIn}/>} />
        <Route path="/bookings" element={user ? <MyBookings /> : <Navigate to="/login" />} />
        <Route path="/admin" element={user?.role === 'ADMIN' ? <Admin /> : <Navigate to="/" />} />
      </Routes>
    </main>
    <footer><span>gather © 2026</span><span>Make room for a good time.</span></footer>
  </div>;
}

function Home({ user }: { user: User | null }) {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<EventItem | null>(null);
  const [tickets, setTickets] = useState(1);
  const [notice, setNotice] = useState('');

  async function load() {
    setLoading(true); setError('');
    try {
      const params = new URLSearchParams();
      if (search) params.set('name', search);
      if (category) params.set('category', category);
      const result = await api.events(params.toString());
      setEvents(result.events);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  }
  useEffect(() => { const timer = setTimeout(() => { void load(); }, 250); return () => clearTimeout(timer); }, [search, category]);

  async function book() {
    if (!selected) return;
    try {
      await api.book(selected.id, tickets);
      setNotice('Your tickets are confirmed. Have a great time!');
      setSelected(null); await load();
    } catch (e) { setNotice((e as Error).message); }
  }

  return <>
    <section className="hero">
      <div className="hero-copy">
        <div className="eyebrow"><span className="eyebrow-dot"/> YOUR NEXT GREAT MEMORY STARTS HERE</div>
        <h1>Find your<br/><em>kind of</em> moment.</h1>
        <p>From front-row energy to ideas worth sharing. Discover experiences happening around you.</p>
        <a href="#events" className="button">Explore events <ArrowUpRight size={17}/></a>
      </div>
      <div className="hero-art">
        <div className="art-orbit orbit-one"/><div className="art-orbit orbit-two"/>
        <div className="ticket-art"><div className="ticket-top"><span>ADMIT ONE</span><Ticket size={22}/></div><div className="ticket-center">LIVE<br/><strong>MORE.</strong></div><div className="ticket-bottom"><span>GOOD TIMES AHEAD</span><span>✳ 2027</span></div></div>
        <div className="float-tag tag-one">✳ Make it memorable</div><div className="float-tag tag-two">Your people. Your place.</div>
      </div>
    </section>
    <section id="events" className="events-section">
      <div className="section-heading"><div><div className="eyebrow">THE LINEUP</div><h2>What's happening<span className="accent-dot">.</span></h2></div><span className="event-count">{events.length.toString().padStart(2, '0')} EVENTS</span></div>
      <div className="filters">
        <label className="searchbox"><Search size={18}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search events by name..."/></label>
        <select value={category} onChange={e => setCategory(e.target.value)}><option value="">All categories</option><option value="CONCERT">Concert</option><option value="CONFERENCE">Conference</option><option value="SPORTS">Sports</option><option value="THEATRE">Theatre</option><option value="OTHER">Other</option></select>
      </div>
      {notice && <div className="notice" role="status">{notice}<button onClick={() => setNotice('')}><X size={15}/></button></div>}
      {loading ? <div className="empty-state">Finding your next moment…</div> : error ? <div className="empty-state">{error}</div> : events.length === 0 ? <div className="empty-state">No events found. Try another search.</div> :
        <div className="event-grid">{events.map((event, index) => <article className="event-card" key={event.id}>
          <div className={`event-visual visual-${index % 4}`}><span className="visual-index">0{index + 1}</span><span className="visual-category">{event.category}</span><div className="visual-symbol">{['✳', '◒', '✦', '⌁'][index % 4]}</div></div>
          <div className="event-info"><div className="event-date"><CalendarDays size={14}/>{new Date(event.startsAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</div><h3>{event.name}</h3><div className="venue"><MapPin size={14}/>{event.venue}</div>
            <div className="event-bottom"><div><strong>₹{Number(event.ticketPrice).toLocaleString('en-IN')}</strong><small>{event.seatsAvailable} seats left</small></div><button className="book-button" disabled={!user || event.seatsAvailable < 1 || new Date(event.startsAt) <= new Date()} onClick={() => { setSelected(event); setTickets(1); }}>{!user ? 'Log in to book' : event.seatsAvailable < 1 ? 'Sold out' : 'Book tickets'} <ArrowUpRight size={15}/></button></div>
          </div>
        </article>)}</div>}
    </section>
    {selected && <div className="modal-backdrop" onClick={() => setSelected(null)}><div className="modal" onClick={e => e.stopPropagation()}><button className="modal-close" onClick={() => setSelected(null)}><X/></button><div className="eyebrow">RESERVE YOUR SPOT</div><h2>{selected.name}</h2><p>{selected.venue} · {new Date(selected.startsAt).toLocaleString()}</p><label className="field-label">Number of tickets</label><input className="field-input" type="number" min="1" max={selected.seatsAvailable} value={tickets} onChange={e => setTickets(Math.max(1, Math.min(selected.seatsAvailable, Number(e.target.value))))}/><div className="total-row"><span>Total</span><strong>₹{(Number(selected.ticketPrice) * tickets).toLocaleString('en-IN')}</strong></div><button className="button button-full" onClick={book} disabled={tickets < 1 || tickets > selected.seatsAvailable}>Confirm booking <ArrowUpRight size={17}/></button></div></div>}
  </>;
}

function Auth({ mode, onSuccess }: { mode: 'login' | 'register'; onSuccess: (u: User, token: string) => void }) {
  const [name, setName] = useState(''); const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError('');
    try {
      if (mode === 'register') await api.register({ name, email, password });
      const result = await api.login({ email, password }); onSuccess(result.user, result.token);
    } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  }
  return <section className="auth-wrap"><div className="auth-card"><div className="eyebrow">WELCOME TO GATHER</div><h1>{mode === 'login' ? 'Good to see you.' : 'Let’s get you in.'}</h1><p>{mode === 'login' ? 'Sign in to pick up where the good times begin.' : 'Create an account and find your next moment.'}</p>
    <form onSubmit={submit}>{mode === 'register' && <label className="form-field">Full name<input required minLength={2} value={name} onChange={e => setName(e.target.value)} placeholder="Your name"/></label>}<label className="form-field">Email address<input required type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com"/></label><label className="form-field">Password<input required minLength={8} type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 8 characters"/></label>
      {error && <div className="error-text">{error}</div>}<button className="button button-full" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Create account'} <ArrowUpRight size={17}/></button></form>
    <div className="auth-switch">{mode === 'login' ? <>New here? <Link to="/register">Create an account</Link></> : <>Already a member? <Link to="/login">Log in</Link></>}</div></div></section>;
}

function MyBookings() {
  const [bookings, setBookings] = useState<Booking[]>([]); const [error, setError] = useState('');
  async function load() { try { setBookings((await api.myBookings()).bookings); } catch (e) { setError((e as Error).message); } }
  useEffect(() => { void load(); }, []);
  async function cancel(id: string) { try { await api.cancel(id); await load(); } catch (e) { setError((e as Error).message); } }
  return <section className="page-section"><div className="eyebrow">YOUR PLANS</div><h1 className="page-title">My bookings<span className="accent-dot">.</span></h1><p className="page-subtitle">All your upcoming experiences, in one place.</p>{error && <div className="error-text">{error}</div>}
    {bookings.length === 0 ? <div className="empty-state">No bookings yet. Your next great memory is waiting.</div> : <div className="booking-list">{bookings.map(b => <article className="booking-row" key={b.id}><div className="booking-icon"><Ticket/></div><div className="booking-main"><span className="event-date">{new Date(b.event.startsAt).toLocaleString()}</span><h3>{b.event.name}</h3><p>{b.event.venue} · {b.tickets} ticket(s)</p></div><div className="booking-side"><strong>₹{Number(b.totalPrice).toLocaleString('en-IN')}</strong><span className={b.status === 'CONFIRMED' ? 'status-confirmed' : 'status-cancelled'}>{b.status}</span>{b.status === 'CONFIRMED' && new Date(b.event.startsAt) > new Date() && <button className="cancel-link" onClick={() => cancel(b.id)}>Cancel booking</button>}</div></article>)}</div>}
  </section>;
}

function Admin() {
  const [events, setEvents] = useState<EventItem[]>([]); const [message, setMessage] = useState('');
  const blank = { eventCode: '', name: '', venue: '', category: 'CONCERT', startsAt: '', ticketPrice: 0, seatsAvailable: 0 };
  const [form, setForm] = useState(blank);
  async function load() { try { setEvents((await api.events()).events); } catch (e) { setMessage((e as Error).message); } }
  useEffect(() => { void load(); }, []);
  async function create(e: React.FormEvent) {
    e.preventDefault();
    try { await api.createEvent({ ...form, startsAt: new Date(form.startsAt).toISOString(), ticketPrice: Number(form.ticketPrice), seatsAvailable: Number(form.seatsAvailable) }); setMessage('Event created.'); setForm(blank); await load(); }
    catch (err) { setMessage((err as Error).message); }
  }
  async function remove(id: string) { try { await api.deleteEvent(id); setMessage('Event deleted.'); await load(); } catch (e) { setMessage((e as Error).message); } }
  async function addSeats(id: string) { const seats = Number(prompt('How many seats should be added?')); if (!Number.isInteger(seats) || seats < 1) return; try { await api.addSeats(id, seats); await load(); } catch (e) { setMessage((e as Error).message); } }
  return <section className="page-section"><div className="eyebrow"><ShieldCheck size={14}/> ADMIN WORKSPACE</div><h1 className="page-title">Manage events<span className="accent-dot">.</span></h1>{message && <div className="notice">{message}<button onClick={() => setMessage('')}><X size={15}/></button></div>}
    <div className="admin-layout"><form className="admin-form" onSubmit={create}><h2><Plus size={19}/> Create an event</h2>
      <label className="form-field">Event code<input required value={form.eventCode} onChange={e => setForm({...form,eventCode:e.target.value})}/></label>
      <label className="form-field">Event name<input required value={form.name} onChange={e => setForm({...form,name:e.target.value})}/></label>
      <label className="form-field">Venue<input required value={form.venue} onChange={e => setForm({...form,venue:e.target.value})}/></label>
      <label className="form-field">Category<select value={form.category} onChange={e => setForm({...form,category:e.target.value})}><option>CONCERT</option><option>CONFERENCE</option><option>SPORTS</option><option>THEATRE</option><option>OTHER</option></select></label>
      <label className="form-field">Date and time<input required type="datetime-local" value={form.startsAt} onChange={e => setForm({...form,startsAt:e.target.value})}/></label>
      <div className="two-fields"><label className="form-field">Price (₹)<input required type="number" min="0" value={form.ticketPrice} onChange={e => setForm({...form,ticketPrice:Number(e.target.value)})}/></label><label className="form-field">Seats<input required type="number" min="0" value={form.seatsAvailable} onChange={e => setForm({...form,seatsAvailable:Number(e.target.value)})}/></label></div>
      <button className="button button-full">Create event <Plus size={16}/></button>
    </form><div className="admin-events"><h2>Upcoming events</h2>{events.map(ev => <div className="admin-event" key={ev.id}><div><strong>{ev.name}</strong><small>{ev.eventCode} · {ev.seatsAvailable} seats</small></div><div><button className="text-action" onClick={() => addSeats(ev.id)}>+ Seats</button><button className="text-action danger" onClick={() => remove(ev.id)}>Delete</button></div></div>)}</div></div>
  </section>;
}

export default App;
