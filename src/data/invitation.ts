// All invitation content lives here. Edit this file to change any text on the page.
// Times are IST (+05:30). The ISO strings drive the countdown and calendar files.

export const invitation = {
  invocation: 'శ్రీ లక్ష్మీ నరసింహ ప్రసన్న',
  familyTitle: 'మురుగుల వారి',
  title: 'వివాహ ఆహ్వానము',
  benediction: ['శ్రీరస్తు', 'శుభమస్తు', 'అవిఘ్నమస్తు'],

  groom: {
    prefix: 'చి.',
    name: 'సుధీంద్ర శర్మ',
    short: 'సుధీంద్ర',
    latin: 'Sudheendra',
    relation: 'వరుడు',
    parentsLines: ['మురుగుల కాశీరాజు', 'ల.సౌ. సంధ్యారాణి గార్ల జ్యేష్ఠ కుమారుడు'],
  },
  bride: {
    prefix: 'చి.ల.సౌ.',
    name: 'విధాత్రి',
    short: 'విధాత్రి',
    latin: 'Vidhatri',
    relation: 'వధువు',
    parentsLines: ['దండాపంతుల శ్రీ సప్తగిరి శర్మ', 'ల.సౌ. రాధిక గార్ల జ్యేష్ఠ కుమార్తె'],
  },

  blessingShloka: {
    heading: 'శుభాశీస్సుల శ్లోకం',
    lines: [
      'చిరంజీవీ సుధీంద్రః, విధాత్రీ చ సుఖసౌభాగ్యసంపన్నౌ భవేతాం శరదాం శతమ్।',
      'అన్యోన్యప్రేమసంయుక్తౌ సుఖినౌ దాంపత్యమాప్నుతామ్॥',
    ],
  },
  patrikaShlokas: {
    heading: 'పత్రికలోని శ్లోకాలు',
    verses: [
      'శ్రీ పరమేశ్వర కృపయా సుధీంద్ర-విధాత్ర్యోః శుభవివాహః సర్వే దేవతాః శుభాశీషః దధాతు॥',
      'ఆదిత్యాది గ్రహాః సర్వే స్వనక్షత్ర స్వరాశయః కుర్వంతు మంగళం తాభ్యాం యయోరుద్వాహ పత్రికా॥',
    ],
  },

  muhurtham: {
    heading: 'వివాహ ముహూర్తం',
    // Formal sentence exactly as written in the patrika.
    text:
      'స్వస్తిశ్రీ చాంద్రమాన వ్యవహారిక పరాభవ నామ సంవత్సర మార్గశిర బహుళ అష్టమి, బుధవారం రాత్రి తెల్లవారితే గురువారము, సరియగు తేదీ 31-12-2026, హస్తా నక్షత్రయుక్త వృశ్చిక లగ్న పుష్కరాంశ సుముహూర్తమున ఉదయం 3:56 గంటలకు.',
    // Summary grid derived from the sentence above.
    panchangam: [
      ['సంవత్సరం', 'పరాభవ'],
      ['మాసం', 'మార్గశిర'],
      ['తిథి', 'బహుళ అష్టమి'],
      ['నక్షత్రం', 'హస్తా'],
      ['లగ్నం', 'వృశ్చిక · పుష్కరాంశ'],
      ['సమయం', 'ఉదయం 3:56'],
    ] as [string, string][],
    elderBlessing:
      'మా అన్నగారైన బ్రహ్మశ్రీ మురుగుల చంద్రకుమార్, ల.సౌ. నీరజ గార్ల ఆశీస్సులతో.',
    startISO: '2026-12-31T03:56:00+05:30',
    weekday: 'గురువారం',
    date: '31-12-2026',
    time: 'ఉదయం 3:56 గంటలకు',
    nightNote: 'బుధవారం రాత్రి తెల్లవారితే గురువారం',
  },

  invitationText: {
    heading: 'వివాహ ఆహ్వానం',
    body:
      'ఇచ్చి వివాహము చేయుటకు దైవజ్ఞులైన బ్రాహ్మణోత్తములచే నిర్ణయింపబడిన ఈ సుముహూర్తమునకు సకుటుంబముగా విచ్చేసి, నూతన వధూవరులను ఆశీర్వదించి, సదర్పిత చందన తాంబూలాదులను స్వీకరించి, మమ్ము ఆనందింపజేయ ప్రార్థన.',
    closing: 'మంగళం మహత్॥',
  },

  venue: {
    heading: 'కార్యస్థలం',
    name: 'కీర్తి గార్డెన్స్ ఫంక్షన్ ప్యాలెస్',
    lines: ['శ్రీ భద్రకాళి ఆలయం దగ్గర,', 'వరంగల్.'],
    // Used for Google Maps search/directions. Replace with "lat,lng" once the exact pin is known.
    mapsQuery: 'Keerthi Gardens Function Palace, near Bhadrakali Temple, Warangal, Telangana',
  },

  inviters: {
    heading: 'ఆహ్వానించువారు',
    names: 'శ్రీమతి సంధ్యారాణి & శ్రీ మురుగుల కాశీరాజు',
    place: 'బాన్సువాడ.',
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
  icon: 'flame' | 'feast';
  calendarTitle: string;
};

export const events: WeddingEvent[] = [
  {
    id: 'muhurtham',
    ribbon: 'శుభ ముహూర్తం',
    label: 'వివాహం',
    title: 'వివాహ ముహూర్తం',
    weekday: 'గురువారం',
    date: '31-12-2026',
    time: 'ఉదయం 3:56 గంటలకు',
    note: 'బుధవారం రాత్రి తెల్లవారితే గురువారం',
    place: 'కీర్తి గార్డెన్స్ ఫంక్షన్ ప్యాలెస్, శ్రీ భద్రకాళి ఆలయం దగ్గర, వరంగల్',
    mapsQuery: invitation.venue.mapsQuery,
    startISO: '2026-12-31T03:56:00+05:30',
    endISO: '2026-12-31T05:56:00+05:30',
    icon: 'flame',
    calendarTitle: 'సుధీంద్ర – విధాత్రి వివాహ ముహూర్తం',
  },
  {
    id: 'vindu',
    label: 'విందు',
    title: 'విందు',
    weekday: 'శనివారం',
    date: '02-01-2027',
    time: 'సాయంత్రం 7:00 గంటలకు',
    place: 'సరస్వతి ఫంక్షన్ హాల్, బాన్సువాడ',
    mapsQuery: 'Saraswathi Function Hall, Banswada, Telangana',
    startISO: '2027-01-02T19:00:00+05:30',
    endISO: '2027-01-02T22:00:00+05:30',
    icon: 'feast',
    calendarTitle: 'సుధీంద్ర – విధాత్రి వివాహ విందు',
  },
];

// ---- helpers (build-time only) ----
const utc = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

export function googleCalendarUrl(ev: WeddingEvent) {
  const p = new URLSearchParams({
    action: 'TEMPLATE',
    text: ev.calendarTitle,
    dates: `${utc(ev.startISO)}/${utc(ev.endISO)}`,
    details: `${ev.title} — ${ev.weekday}, ${ev.date}, ${ev.time}${ev.note ? ` (${ev.note})` : ''}`,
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
    'PRODID:-//Murugula Vivaham//Invitation//TE',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${ev.id}-sudheendra-vidhatri@murugula-vivaham`,
    `DTSTAMP:${utc('2026-11-27T00:00:00+05:30')}`,
    `DTSTART:${utc(ev.startISO)}`,
    `DTEND:${utc(ev.endISO)}`,
    `SUMMARY:${esc(ev.calendarTitle)}`,
    `DESCRIPTION:${esc(`${ev.title} — ${ev.weekday}, ${ev.date}, ${ev.time}${ev.note ? ` (${ev.note})` : ''}`)}`,
    `LOCATION:${esc(ev.place)}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${esc(ev.calendarTitle)}`,
    'TRIGGER:-P1D',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}
