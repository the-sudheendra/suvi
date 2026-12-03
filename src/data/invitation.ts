// All invitation content lives here. Edit this file to change any text on the page.
// Section headers are Telugu; section content is English.
// Times are IST (+05:30). The ISO strings drive the countdown and calendar files.

export const invitation = {
  // hero (Telugu)
  invocation: 'శ్రీ లక్ష్మీ నరసింహ ప్రసన్న',
  title: 'వివాహ ఆహ్వానము',
  benediction: ['శ్రీరస్తు', 'శుభమస్తు', 'అవిఘ్నమస్తు'],

  groom: {
    short: 'సుధీంద్ర',
    latin: 'Sudheendra',
    role: 'The Groom',
    prefix: 'Chi.',
    name: 'Sudheendra Sharma',
    parents: ['Sri Murugula Kashi Raju', 'Smt. Sandhya Rani'],
    relation: 'Eldest son of',
  },
  bride: {
    short: 'విధాత్రి',
    latin: 'Vidhathri',
    role: 'The Bride',
    prefix: 'Chi. La. Sow.',
    name: 'Vidhathri Sharma',
    parents: ['Sri Dandapanthula Sapthagiri Sharma', 'Smt. Radhika'],
    relation: 'Eldest daughter of',
  },

  muhurtham: {
    startISO: '2026-12-31T03:56:00+05:30',
    weekday: 'Thursday',
    date: '31 December 2026',
    dateShort: '31-12-2026',
    time: '3:56 AM',
    // the muhurtham falls in the early hours, so guests arrive the night before
    nightNote: 'Early hours of Thursday',
  },

  // the main invitation card (all English)
  invitationText: {
    blessedBy: 'With the divine blessings of',
    deity: 'Sri Lakshmi Narasimha Swamy',
    heading: 'Wedding Invitation',
    // both families invite, equally, so either side can share the same invitation
    request: 'Both our families warmly invite you and your family to celebrate the wedding of',
    groomRelation: 'eldest son of',
    brideRelation: 'eldest daughter of',
    muhurthamLabel: 'Muhurtham',
    // blessing sloka (Telugu script), shown as two lines in a framed panel
    slokaTitle: 'ఆశీర్వచనము',
    // English gist under the sloka, for guests who don't read Telugu (set to '' to hide)
    slokaMeaning:
      'May Sudheendra and Vidhathri, blessed with happiness and good fortune, live a hundred years — united in love for each other, may they enjoy a happy married life.',
    body: [
      'చిరంజీవీ సుధీంద్రః విధాత్రీ చ సుఖసౌభాగ్యసంపన్నౌ భవేతాం శరదాం శతమ్।',
      'అన్యోన్యప్రేమసంయుక్తౌ సుఖీ దాంపత్యమాప్నుతామ్॥',
    ],
    signoff: 'With love & warm regards',
    families: ['Murugula', 'Dandapanthula'],
  },

  venue: {
    heading: 'కళ్యాణ వేదిక',
    name: 'Keerthi Gardens Function Palace',
    address: 'Near Sri Bhadrakali Temple, Warangal',
    // Used for Google Maps search/directions. Replace with "lat,lng" once the exact pin is known.
    mapsQuery: 'Keerthi Gardens Function Palace, near Bhadrakali Temple, Warangal, Telangana',
  },

  closingWord: 'శుభమస్తు',
};

export type WeddingEvent = {
  id: string;
  ribbon?: string;
  label: string;
  title: string;
  weekday: string;
  date: string;
  time: string;
  note?: string;
  place: string;
  mapsQuery: string;
  startISO: string;
  endISO: string;
  icon: 'yagna' | 'reception';
  calendarTitle: string;
};

export const events: WeddingEvent[] = [
  {
    id: 'muhurtham',
    label: 'Wedding',
    title: 'Muhurtham',
    weekday: 'Thursday',
    date: '31 December 2026',
    time: '3:56 AM',
    note: 'Early hours of Thursday',
    place: 'Keerthi Gardens Function Palace, Near Sri Bhadrakali Temple, Warangal',
    mapsQuery: invitation.venue.mapsQuery,
    startISO: '2026-12-31T03:56:00+05:30',
    endISO: '2026-12-31T05:56:00+05:30',
    icon: 'yagna',
    calendarTitle: 'Sudheendra & Vidhathri — Wedding Muhurtham',
  },
  {
    id: 'vindu',
    label: 'Celebration',
    title: 'Reception',
    weekday: 'Saturday',
    date: '2 January 2027',
    time: '7:00 PM',
    place: 'Saraswathi Function Hall, Banswada',
    mapsQuery: 'Saraswathi Function Hall, Banswada, Telangana',
    startISO: '2027-01-02T19:00:00+05:30',
    endISO: '2027-01-02T22:00:00+05:30',
    icon: 'reception',
    calendarTitle: 'Sudheendra & Vidhathri — Wedding Reception',
  },
];

// ---- helpers (build-time only) ----
const utc = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const describe = (ev: WeddingEvent) => `${ev.title} — ${ev.weekday}, ${ev.date}, ${ev.time}${ev.note ? ` (${ev.note})` : ''}`;

export function googleCalendarUrl(ev: WeddingEvent) {
  const p = new URLSearchParams({
    action: 'TEMPLATE',
    text: ev.calendarTitle,
    dates: `${utc(ev.startISO)}/${utc(ev.endISO)}`,
    details: describe(ev),
    location: ev.place,
    ctz: 'Asia/Kolkata',
  });
  return `https://calendar.google.com/calendar/render?${p}`;
}

export function directionsUrl(query: string) {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(query)}`;
}

export function mapEmbedUrl(query: string) {
  return `https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed`;
}

const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');

export function icsFor(ev: WeddingEvent) {
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Sudheendra Vidhathri//Invitation//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${ev.id}-sudheendra-vidhatri@wedding-invitation`,
    `DTSTAMP:${utc('2026-11-27T00:00:00+05:30')}`,
    `DTSTART:${utc(ev.startISO)}`,
    `DTEND:${utc(ev.endISO)}`,
    `SUMMARY:${esc(ev.calendarTitle)}`,
    `DESCRIPTION:${esc(describe(ev))}`,
    `LOCATION:${esc(ev.place)}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${esc(ev.calendarTitle)}`,
    'TRIGGER:-P1D',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ]
    .map(fold)
    .join('\r\n') + '\r\n';
}

// RFC 5545 §3.1: fold lines longer than 75 octets, never splitting a UTF-8 character
function fold(line: string) {
  const enc = new TextEncoder();
  const parts: string[] = [];
  let cur = '';
  let bytes = 0;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    const limit = parts.length ? 74 : 75; // continuation lines start with a space
    if (bytes + n > limit) {
      parts.push(cur);
      cur = '';
      bytes = 0;
    }
    cur += ch;
    bytes += n;
  }
  parts.push(cur);
  return parts.join('\r\n ');
}
