import { randomUUID } from 'node:crypto';

// ISO 3166-1 alpha-2 codes. A country choice records interest, not route eligibility.
const countries = new Set(`AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ
BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ
CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ
DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR
GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY
HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP
KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY
MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ
NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY
QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ
TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ
VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW`.split(/\s+/));
const applicationStatuses = new Set(['new', 'reviewing', 'contacted', 'matched', 'preparing', 'completed', 'closed']);
const volunteerStatuses = new Set(['new', 'reviewing', 'contacted', 'matched', 'completed', 'closed']);
const experiences = new Set(['first-time', 'previous', 'current']);
const timeframes = new Set(['flexible', '1-3-months', '3-6-months', '6-plus-months']);
const failure = (status, message) => Object.assign(new Error(message), { status });

function bodyObject(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw failure(400, 'Send a valid form.');
  return value;
}

function field(body, key, { required = false, max = 120, min = 0, label = key } = {}) {
  const value = body[key];
  if (value === undefined && !required) return '';
  if (typeof value !== 'string') throw failure(400, `Enter a valid ${label}.`);
  const result = value.trim();
  if ((required && !result) || result.length < min || result.length > max) {
    throw failure(400, `${label} must contain ${Math.max(min, required ? 1 : 0)} to ${max} characters.`);
  }
  return result;
}

function choice(body, key, values, label) {
  const value = field(body, key, { required: true, max: 40, label });
  if (!values.has(value)) throw failure(400, `Choose a valid ${label}.`);
  return value;
}

function airport(body, key, label) {
  const value = field(body, key, { max: 3, label }).toUpperCase();
  if (value && !/^[A-Z]{3}$/.test(value)) throw failure(400, `Use a three-letter code for ${label}, or leave it blank.`);
  return value;
}

function sharedFields(body) {
  const fullName = field(body, 'fullName', { required: true, max: 100, label: 'full name' });
  const email = field(body, 'email', { required: true, max: 254, label: 'email address' }).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw failure(400, 'Enter a valid email address.');
  const destinationCountry = field(body, 'destinationCountry', { required: true, max: 2, label: 'destination country' }).toUpperCase();
  if (!countries.has(destinationCountry) || destinationCountry === 'CN') throw failure(400, 'Choose an international destination using a valid two-letter country code.');
  const destinationCity = field(body, 'destinationCity', { required: true, label: 'destination city' });
  const destinationAirport = airport(body, 'destinationAirport', 'destination airport');
  if (body.consent !== true) throw failure(400, 'Agree to be contacted about this request.');
  if (body.requirementsAccepted !== true) throw failure(400, 'Acknowledge that travel requirements, availability and costs must be reviewed before anything is confirmed.');
  return { fullName, email, originCountry: 'CN', destinationCountry, destinationCity, destinationAirport, consent: true, requirementsAccepted: true };
}

function dateInShanghai() {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const get = type => parts.find(part => part.type === type).value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}

function departureDate(body) {
  const value = field(body, 'departureDate', { required: true, max: 10, label: 'departure date' });
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00.000Z`) : null;
  if (!parsed || !Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value || value < dateInShanghai()) {
    throw failure(400, 'Choose a valid departure date today or later (China time).');
  }
  return value;
}

function adminPatch(body, statuses, allowed) {
  bodyObject(body);
  if (!Object.keys(body).length || Object.keys(body).some(key => !allowed.includes(key))) throw failure(400, 'Send only the review fields you want to update.');
  const update = {};
  if (Object.hasOwn(body, 'status')) update.status = choice(body, 'status', statuses, 'review status');
  if (Object.hasOwn(body, 'notes')) update.notes = field(body, 'notes', { max: 2000, label: 'private notes' });
  return update;
}

export function registerInternationalRoutes(app, { db, admin }) {
  app.post('/api/international/applications', async (req, res) => {
    const body = bodyObject(req.body);
    const common = sharedFields(body);
    const animalId = field(body, 'animalId', { max: 100, label: 'dog selection' });
    const animal = animalId ? db.data.animals.find(item => item.id === animalId) : null;
    if (animalId && (!animal || animal.species !== 'dog')) throw failure(400, 'Choose a current dog story, or leave the selection open.');
    const experience = choice(body, 'experience', experiences, 'dog care experience');
    const timeframe = choice(body, 'timeframe', timeframes, 'timeframe');
    const message = field(body, 'message', { required: true, min: 10, max: 2000, label: 'message' });
    const application = {
      id: randomUUID(), ...common, animalId, animalName: animal?.name || '', isDemo: animal?.isDemo === true,
      experience, timeframe, message, status: 'new', notes: '', volunteerId: '', createdAt: new Date().toISOString(),
    };
    db.data.internationalApplications.unshift(application);
    await db.write();
    res.status(201).json({ id: application.id, message: application.isDemo ? 'Your practice interest has been saved locally. This example is not a live adoption listing.' : 'Your international adoption interest has been saved locally for review. This does not confirm an adoption or travel arrangement.' });
  });

  app.post('/api/international/volunteers', async (req, res) => {
    const body = bodyObject(req.body);
    const common = sharedFields(body);
    const volunteer = {
      id: randomUUID(), ...common,
      departureCity: field(body, 'departureCity', { required: true, label: 'departure city in China' }),
      departureAirport: airport(body, 'departureAirport', 'departure airport'),
      departureDate: departureDate(body),
      airline: field(body, 'airline', { label: 'airline' }),
      flightNumber: field(body, 'flightNumber', { max: 30, label: 'flight number' }),
      transitNotes: field(body, 'transitNotes', { max: 1000, label: 'transit notes' }),
      travelStatus: choice(body, 'travelStatus', new Set(['planning', 'booked']), 'travel status'),
      experience: field(body, 'experience', { max: 1000, label: 'volunteer experience' }),
      message: field(body, 'message', { max: 2000, label: 'message' }),
      status: 'new', notes: '', createdAt: new Date().toISOString(),
    };
    db.data.flightVolunteers.unshift(volunteer);
    await db.write();
    res.status(201).json({ id: volunteer.id, message: 'Your flight volunteer registration has been saved locally for review. This does not confirm a match or a pet booking.' });
  });

  app.get('/api/admin/international', admin, (req, res) => res.json({ applications: db.data.internationalApplications, volunteers: db.data.flightVolunteers }));

  app.patch('/api/admin/international/applications/:id', admin, async (req, res) => {
    const application = db.data.internationalApplications.find(item => item.id === req.params.id);
    if (!application) throw failure(404, 'International application not found.');
    const update = adminPatch(req.body, applicationStatuses, ['status', 'notes', 'volunteerId']);
    if (Object.hasOwn(req.body, 'volunteerId')) update.volunteerId = field(req.body, 'volunteerId', { max: 100, label: 'volunteer reference' });
    const next = { ...application, ...update };
    if (next.volunteerId) {
      const volunteer = db.data.flightVolunteers.find(item => item.id === next.volunteerId);
      if (!volunteer) throw failure(400, 'Choose an existing flight volunteer.');
      if (volunteer.destinationCountry !== next.destinationCountry) throw failure(400, 'The volunteer and adopter must have the same destination country.');
      if (['closed', 'completed'].includes(volunteer.status) && (next.volunteerId !== application.volunteerId || next.status === 'matched')) {
        throw failure(400, 'Choose an active volunteer for a new link or match.');
      }
    }
    if (next.status === 'matched' && !next.volunteerId) throw failure(400, 'Assign a flight volunteer before marking this application as matched.');
    Object.assign(application, update, { updatedAt: new Date().toISOString() });
    await db.write();
    res.json({ application });
  });

  app.patch('/api/admin/international/volunteers/:id', admin, async (req, res) => {
    const volunteer = db.data.flightVolunteers.find(item => item.id === req.params.id);
    if (!volunteer) throw failure(404, 'Flight volunteer not found.');
    const update = adminPatch(req.body, volunteerStatuses, ['status', 'notes']);
    Object.assign(volunteer, update, { updatedAt: new Date().toISOString() });
    await db.write();
    res.json({ volunteer });
  });
}
