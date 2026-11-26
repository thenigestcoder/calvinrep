
const KEY = 'calvinAirlinesBookings';
const FEES = 350;

const FLIGHTS = [
  { id: 'CA101', from: 'Manila', to: 'Cebu',    time: '06:00 AM', fare: 2500 },
  { id: 'CA202', from: 'Manila', to: 'Davao',   time: '09:30 AM', fare: 3200 },
  { id: 'CA303', from: 'Manila', to: 'Boracay', time: '01:15 PM', fare: 2800 },
  { id: 'CA404', from: 'Cebu',   to: 'Manila',  time: '05:45 PM', fare: 2500 }
];

const SEATS = [];
['1', '2', '3'].forEach(r => ['A', 'B', 'C', 'D'].forEach(c => SEATS.push(r + c)));

const $ = id => document.getElementById(id);
const peso = n => '₱' + Number(n).toLocaleString();
const flightOf = id => FLIGHTS.find(f => f.id === id);
const routeOf = b => { const f = flightOf(b.flight); return f ? f.from + ' → ' + f.to : b.flight; };
const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let toastTimer;
function notify(text, isError) {
  const m = $('msg');
  m.textContent = text;
  m.className = isError ? 'error' : 'ok';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { m.textContent = ''; }, 4000);
}

function loadBookings() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(data) ? data.filter(b => b && b.ref && b.name && b.flight) : [];
  } catch (e) {
    return [];
  }
}
let bookings = loadBookings();
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(bookings)); }
  catch (e) { notify('Could not save: browser storage is unavailable.', true); }
}

function renderFlights() {
  $('flightList').innerHTML = FLIGHTS.map(f => `
    <div class="card">
      <h3>${f.from} → ${f.to}</h3>
      <p>Flight ${f.id}<br>Departs ${f.time}<br><strong>${peso(f.fare)}</strong></p>
      <button type="button" data-id="${f.id}">Book this flight</button>
    </div>`).join('');
  $('flight').innerHTML = '<option value="">-- Select flight --</option>' +
    FLIGHTS.map(f => `<option value="${f.id}">${f.id}: ${f.from} → ${f.to}, ${f.time} (${peso(f.fare)})</option>`).join('');
}

const takenSeats = (flight, date) =>
  bookings.filter(b => b.flight === flight && b.date === date && b.status !== 'Cancelled').map(b => b.seat);

function updateSeats() {
  const taken = takenSeats($('flight').value, $('date').value);
  const keep = $('seat').value;
  $('seat').innerHTML = '<option value="">-- Select seat --</option>' +
    SEATS.map(s => `<option value="${s}"${taken.includes(s) ? ' disabled' : ''}>${s}${taken.includes(s) ? ' (taken)' : ''}</option>`).join('');
  if (!taken.includes(keep)) $('seat').value = keep;
}

function validate() {
  const v = {
    flight: $('flight').value, date: $('date').value,
    name: $('name').value.trim(), email: $('email').value.trim(), seat: $('seat').value
  };
  const e = {};
  if (!v.flight) e.flight = 'Please choose a flight.';
  if (!v.date) e.date = 'Please choose a travel date.';
  else if (v.date < today()) e.date = 'Travel date cannot be in the past.';
  if (!/^[A-Za-z][A-Za-z .'-]+$/.test(v.name)) e.name = 'Enter a valid full name (letters only, at least 2 characters).';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) e.email = 'Enter a valid email, e.g. juan@example.com.';
  if (!v.seat) e.seat = 'Please select a seat.';
  else if (takenSeats(v.flight, v.date).includes(v.seat)) e.seat = 'That seat is already reserved for this flight and date.';
  ['flight', 'date', 'name', 'email', 'seat'].forEach(k => { $('err-' + k).textContent = e[k] || ''; });
  return Object.keys(e).length ? null : v;
}

$('bookForm').addEventListener('submit', ev => {
  ev.preventDefault();
  const v = validate();
  if (!v) return notify('Please fix the highlighted fields.', true);
  const fare = flightOf(v.flight).fare;
  const booking = Object.assign({
    ref: 'CA-' + Date.now().toString(36).toUpperCase(),
    fare: fare, total: fare + FEES, status: 'Confirmed', created: new Date().toLocaleString()
  }, v);
  bookings.push(booking);
  save();
  $('bookForm').reset();
  document.querySelectorAll('.err').forEach(s => { s.textContent = ''; });
  updateSeats();
  showConfirmation(booking);
  renderRecords();
  notify('Booking confirmed! (simulated)');
});

function showConfirmation(b) {
  $('summary').innerHTML = `
    <p class="ref">Reference No.: <strong>${esc(b.ref)}</strong></p>
    <dl>
      <dt>Passenger</dt><dd>${esc(b.name)} (${esc(b.email)})</dd>
      <dt>Flight</dt><dd>${esc(b.flight)}: ${esc(routeOf(b))}</dd>
      <dt>Date</dt><dd>${esc(b.date)}</dd>
      <dt>Seat</dt><dd>${esc(b.seat)}</dd>
      <dt>Fare</dt><dd>${peso(b.fare)}</dd>
      <dt>Fees</dt><dd>${peso(FEES)}</dd>
      <dt>Total</dt><dd><strong>${peso(b.total)}</strong></dd>
      <dt>Status</dt><dd>${esc(b.status)}</dd>
    </dl>`;
  $('confirmation').hidden = false;
  $('confirmation').scrollIntoView({ behavior: 'smooth' });
}

function renderRecords() {
  const q = $('search').value.trim().toLowerCase();
  const st = $('filter').value;
  const list = bookings.filter(b => (!st || b.status === st) && (!q || (b.name + ' ' + b.ref).toLowerCase().includes(q)));
  $('empty').hidden = list.length > 0;
  $('empty').textContent = bookings.length ? 'No bookings match your search.' : 'No bookings yet. Book a flight to get started.';
  $('rows').innerHTML = list.map(b => {
    const r = esc(b.ref);
    return `<tr>
      <td data-label="Ref">${r}</td>
      <td data-label="Passenger">${esc(b.name)}</td>
      <td data-label="Route">${esc(routeOf(b))}</td>
      <td data-label="Date">${esc(b.date)}</td>
      <td data-label="Seat">${esc(b.seat)}</td>
      <td data-label="Total">${peso(b.total)}</td>
      <td data-label="Status"><strong>${esc(b.status)}</strong></td>
      <td data-label="Actions">
        ${b.status === 'Confirmed' ? `<button data-act="checkin" data-ref="${r}">Check-in</button>` : ''}
        ${b.status !== 'Cancelled' ? `<button data-act="cancel" class="danger" data-ref="${r}">Cancel</button>` : ''}
        <button data-act="delete" class="danger" data-ref="${r}">Delete</button>
      </td>
    </tr>`;
  }).join('');
}

$('rows').addEventListener('click', ev => {
  const btn = ev.target.closest('button');
  if (!btn) return;
  const b = bookings.find(x => x.ref === btn.dataset.ref);
  if (!b) return;
  if (btn.dataset.act === 'checkin') {
    b.status = 'Checked-in';
    notify('Checked in: ' + b.ref);
  } else if (btn.dataset.act === 'cancel') {
    if (!confirm('Cancel booking ' + b.ref + '? Your seat will be released.')) return;
    b.status = 'Cancelled';
    notify('Booking cancelled.');
  } else if (btn.dataset.act === 'delete') {
    if (!confirm('Permanently delete booking ' + b.ref + '?')) return;
    bookings = bookings.filter(x => x !== b);
    notify('Booking deleted.');
  }
  save();
  renderRecords();
  updateSeats();
});

$('flightList').addEventListener('click', ev => {
  const btn = ev.target.closest('button');
  if (!btn) return;
  $('flight').value = btn.dataset.id;
  updateSeats();
  $('book').scrollIntoView({ behavior: 'smooth' });
  $('date').focus({ preventScroll: true });
});
$('flight').addEventListener('change', updateSeats);
$('date').addEventListener('change', updateSeats);
$('search').addEventListener('input', renderRecords);
$('filter').addEventListener('change', renderRecords);

$('date').min = today();
renderFlights();
updateSeats();
renderRecords();
