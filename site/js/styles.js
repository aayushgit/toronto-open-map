/* The three looks. Change colours, fonts and line styles here. */
const HAND = 'Hand,"Patrick Hand SC","Trebuchet MS",sans-serif', INTER = 'Inter,-apple-system,"Segoe UI",sans-serif', NOTO = 'Noto,"Noto Sans","Segoe UI",sans-serif';
export const STYLES = {
  story: {
    id: 'story', name: 'Storybook', F: 1, lift: 0, detail: 1.6,
    title: { font: 'Fond,Fondamento,Georgia,serif', weight: 400, size: 1.18 }, body: HAND, w: [400, 400], scale: 1.12,
    ink: '#22202a', paper: '#f6eeda', soft: '#5b5346', accent: '#a8331c', halo: 'rgba(255,249,228,.95)',
    water: '#7fc9bf', land: '#7f9f52', city: '#dfdcab', park: '#a9c767', lake: '#1d5a63', town: '#f4efcf', townHalo: 'rgba(24,52,44,.75)',
    ward: ['#7d2766', 2.8, 'rgba(255,250,232,.9)', 6], wardName: '#5a1a49', hood: ['#4a3524', 1.5, [5, 3.5]], run: ['#d4281a', 1.4, [6, 4], 'rgba(255,250,232,.7)'],
    fire: '#d4472a', num: '#8e2410', hw: ['#f7b52c', '#22202a', '#22202a'],
    line: { rail: '#4a3a30', hyd: '#c2185b', gas: '#f5a800', gasEdge: '#22202a', edge: '#fff8e6' },
    build: ['#4a86cf', '#f2c14e', '#e07a2c', '#575a6b', '#d2c6a8'], street: '#3d3324', streetHalo: 'rgba(255,250,235,.95)'
  },
  depth: {
    id: 'depth', name: 'Depth', F: 1, lift: .694, detail: 2.2,
    title: { font: INTER, weight: 700, size: 1 }, body: INTER, w: [500, 700], scale: 1,
    ink: '#1c1c1e', paper: '#ffffff', soft: '#5f6368', accent: '#0a62cf', halo: 'rgba(255,255,255,.94)',
    water: '#9fd4f6', land: '#f1f0ec', city: '#f2f0e4', park: 'rgba(152,214,128,.62)', lake: '#2f7fb8', town: '#7d7b76', townHalo: 0,
    ward: ['#5b5f6b', 2.2, 'rgba(255,255,255,.85)', 5], wardName: '#2c3140', hood: ['#8a8f99', 1.1, [4, 3]], run: ['#e0322d', 1.2, [5, 3.5], 'rgba(255,255,255,.75)'],
    fire: '#ff3b30', num: '#b8120b', hw: ['#ffd27a', '#b97a10', '#5a3a00'],
    line: { rail: '#6e6a66', hyd: '#a53fd0', gas: '#0b8f7a', gasEdge: '#ffffff', edge: 'rgba(255,255,255,.9)' },
    build: ['#fbf8f2', '#f7dc9c', '#f2b08c', '#d5deec', '#ece7dd'], street: '#54565c', streetHalo: 'rgba(255,255,255,.95)',
    ramp: [[74, '#e9efdf'], [95, '#f1f0e2'], [115, '#f6f1e3'], [140, '#f5ecd9'], [165, '#f2e2c8'], [190, '#ecd3b2'], [212, '#e3c19c']]
  },
  modern: {
    id: 'modern', name: 'Modern', F: 1, lift: 0, detail: 1.5,
    title: { font: NOTO, weight: 700, size: .96 }, body: NOTO, w: [400, 700], scale: .98,
    ink: '#2b2b2b', paper: '#ffffff', soft: '#5c5c5c', accent: '#1f5fa8', halo: 'rgba(255,255,255,.92)',
    water: '#aad3df', land: '#f2efe9', city: '#f2efe9', park: '#c8facc', lake: '#3b7f97', town: '#777777', townHalo: 0,
    ward: ['#7a3f86', 2, 'rgba(255,255,255,.55)', 4.5], wardName: '#5d2a69', hood: ['#a08ba6', 1, [4, 3]], run: ['#c62828', 1.1, [6, 4], 'rgba(255,255,255,.6)'],
    fire: '#c62828', num: '#a31515', hw: ['#e892a2', '#b8325a', '#3d0b1a'],
    line: { rail: '#707070', hyd: '#6b5bb5', gas: '#00796b', gasEdge: '#ffffff', edge: 'rgba(255,255,255,.8)' },
    build: ['#a9c3e2', '#f2cb63', '#ec7f45', '#6f768c', '#d9d0c9'], street: '#3a3a3a', streetHalo: 'rgba(255,255,255,.95)',
    roads: { hw: ['#e892a2', '#dc6a86'], ma: ['#fcd6a4', '#d09a58'], mi: ['#f7fabf', '#b5b96e'], co: ['#ffffff', '#c4beb6'], lo: ['#ffffff', '#cfc9c0'] }
  }
};
/* Kinds of place in places.json: singular, plural, colour, symbol. busy: drawn as dots from far away. */
export const KIND = {
  sta: { one: 'Subway or LRT station', many: 'Subway and LRT stations', c: '#1b7f4b', g: 'train' },
  hub: { one: 'Rail, ferry or air hub', many: 'Rail, ferry and air hubs', c: '#14506e', g: 'anchor' },
  ttcy: { one: 'TTC yard or garage', many: 'TTC yards and garages', c: '#b3121d', g: 'bus' },
  waste: { one: 'Waste transfer station', many: 'Waste transfer stations', c: '#6b4a1e', g: 'bin' },
  yard: { one: 'City works or parks yard', many: 'City works and parks yards', c: '#8a6d00', g: 'wrench' },
  hosp: { one: 'Hospital', many: 'Hospitals', c: '#0a5bb5', g: 'h' },
  ltc: { one: 'Long-term care home', many: 'Long-term care homes', c: '#7b3fa0', g: 'bed' },
  ret: { one: 'Retirement home', many: 'Retirement homes', c: '#a0609f', g: 'bed' },
  day: { one: 'Child care centre', many: 'Child care centres', c: '#d0590a', g: 'blocks', busy: 1 },
  sch: { one: 'School, college or university', many: 'Schools, colleges and universities', c: '#96650a', g: 'school', busy: 1 },
  ven: { one: 'Major venue or landmark', many: 'Major venues and landmarks', c: '#c2185b', g: 'star' },
  arena: { one: 'Arena or stadium', many: 'Arenas and stadiums', c: '#0b7f93', g: 'bowl' },
  mall: { one: 'Shopping centre', many: 'Shopping centres', c: '#5a4fcf', g: 'bag' },
  cc: { one: 'Community or civic centre', many: 'Community and civic centres', c: '#2e7d32', g: 'people' },
  wor: { one: 'Place of worship', many: 'Places of worship', c: '#6d5b4b', g: 'arch', busy: 1 }
};
/* fire unit codes, as the City writes them on its active incidents page */
export const STATION_TYPES = { P: 'Pumper', R: 'Rescue', A: 'Aerial', T: 'Tower', PL: 'Platform', S: 'Squad', HZ: 'Hazardous materials', HR: 'High rise', LA: 'Air and light', CMD: 'Command vehicle', WT: 'Water tanker', FB: 'Fireboat', DE: 'Decontamination', FP: 'Foam pumper', MP: 'Mini pumper', C: 'Chief' };
/* what each layer is called, and whether it starts on */
export const LAYERS = [
  ['Fire department'], ['fire', 'Fire stations', 1], ['runs', 'Station run areas', 0], ['dc', 'District chiefs', 1], ['fp', 'Fire prevention offices', 0], ['co', 'Division command', 0], ['pe', 'Public education office', 0], ['tr', 'Training sites', 0],
  ['Buildings'], ['bld', 'Homes and high-rises', 1],
  ['City'], ['w', 'Wards and councillors', 1], ['n', 'Neighbourhoods', 0], ['t', 'Subway and LRT', 0],
  ['Critical infrastructure'], ['hwl', 'Highway names', 1], ['rail', 'Rail lines', 1], ['gas', 'Gas and oil pipelines', 1], ['hyd', 'Hydro transmission lines', 1], ['wat', 'Water and wastewater plants', 0], ...['waste', 'yard', 'ttcy', 'sta', 'hub'].map(k => [k, KIND[k].many, 0]),
  ['Police and paramedics'], ['police', 'Police stations', 0], ['ems', 'Paramedic stations', 0],
  ['Health and care'], ...['hosp', 'ltc', 'ret', 'day'].map(k => [k, KIND[k].many, 0]),
  ['Gathering places'], ...['ven', 'arena', 'mall', 'cc', 'wor', 'sch'].map(k => [k, KIND[k].many, 0]), ['lib', 'Libraries', 0]];
export const BUILDINGS = ['House or low-rise home', 'Mid-rise, 12 to 23 m', 'Residential high-rise', 'Other high-rise', 'Shop, school or other'];
export const HIGHWAYS = [['401', 3, [[-79.527, 43.7135], [-79.35, 43.768], [-79.23, 43.784], [-79.44, 43.7245]]], ['400', 1, [[-79.522, 43.745], [-79.526, 43.755]]], ['404', 1, [[-79.333, 43.79], [-79.334, 43.78]]], ['427', 2, [[-79.558, 43.66], [-79.558, 43.645], [-79.608, 43.735], [-79.603, 43.725]]], ['409', 1, [[-79.585, 43.713], [-79.573, 43.712]]], ['Allen Rd', 1, [[-79.449, 43.735], [-79.447, 43.722], [-79.445, 43.715]]], ['Don Valley Pkwy', 1, [[-79.331, 43.747], [-79.333, 43.738], [-79.331, 43.755], [-79.357, 43.672], [-79.345, 43.695]]], ['Gardiner Expy', 2, [[-79.5, 43.6215], [-79.52, 43.6185], [-79.4, 43.6375], [-79.43, 43.634]]]];
export const PLACES = [['Mississauga', 1900, 4250, -1.45], ['Vaughan', 4300, 2010, 0], ['Markham', 7300, 2010, 0], ['Pickering', 9760, 3080, 1.05], ['Lake Ontario', 7500, 6330, -.16]];
export const font = (m, px, bold) => `${m.w[bold ? 1 : 0]} ${px * m.scale}px ${m.body}`;
export const titleFont = (m, px) => `${m.title.weight} ${px * m.title.size}px ${m.title.font}`;
