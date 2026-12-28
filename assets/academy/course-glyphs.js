// Shapes share a 32-unit die. Separate washes from engraved lines so open
// curves never acquire a straight fill edge across the drawing.
const disc = (x, y, r) => `M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0Z`
const lens = disc(16,16,12)
const hex = 'M14 4q2-1.2 4 0l8 4.6q1 .6 1 2v11q0 1.2-1 1.8L18 28q-2 1.2-4 0l-8-4.6q-1-.6-1-2v-11q0-1.4 1-2Z'
const screen = 'M7 5h18q4 0 4 4v14q0 4-4 4H7q-4 0-4-4V9q0-4 4-4Z'
const axis = 'M5 4v20q0 3 3 3h20'
const spark = (x,y) => `M${x} ${y-3.4}q.5 2.9 3.4 3.4-2.9.5-3.4 3.4-.5-2.9-3.4-3.4 2.9-.5 3.4-3.4Z`
const ink = (wash, line, glint) => ({ wash, line, glint })
const relief = (body, details, glint, wash = body) => ink(wash, body + details, glint)
const dial = (mark, glint = disc(16,7.5,1.25)) => relief(lens, mark, glint, 'M4 16a12 12 0 0 0 24 0q-6 5-12 0T4 16Z')
const plot = (area, curve, x, y) => ink(area, axis + curve, disc(x,y,2.2))
const nodes = (links, ...points) => {
  const bodies = points.map(([x,y,r]) => disc(x,y,r)).join('')
  return relief(bodies, links, disc(points[0][0] - 1,points[0][1] - 1,1.35))
}
const turbine = 'M4 16C8-1 12-1 16 16S24 33 28 16'
const bolt = 'M18 3 5 17q-1 1.5 1 1.5h8L13 28q0 2 2 0l12-14q1-1.5-1-1.5h-8L20 4q.2-2-2-1Z'
const flask = 'M12 4v9L4.5 24Q2 28 8 28h16q6 0 3.5-4L20 13V4'
const book = 'M16 9Q10 5 3 7v18q7-2 13 2 6-4 13-2V7Q22 5 16 9Z'
const paths = {
  // Motion, mechanics and measurement
  atom: ink(disc(16,16,7.7), 'M4 8C9 1 33 19 28 24S0 14 4 8ZM4 24C9 31 33 13 28 8S0 18 4 24Z', disc(16,16,2.7)+disc(24,7.3,2.2)),
  shield: relief('M16 3Q11 6 5 7v7q0 10 11 15 11-5 11-15V7Q21 6 16 3Z','M10.5 15.5l4 4 7-8',disc(10,10,1.35),'M16 3v26Q5 24 5 14V7Z'),
  ruler: relief('M4 19 19 4q1.5-1.5 3 0l6 6q1.5 1.5 0 3L13 28q-1.5 1.5-3 0l-6-6q-1.5-1.5 0-3Z','M9 14l4 4m0-8 2 2m2-6 4 4',disc(11.5,21,1.8)),
  vector: relief('M26 4 13 8q-2 1 0 2l4 2-9 9 3 3 9-9 2 4q1 2 2 0l4-13q.5-2.5-2-2Z',disc(7,25,3.5),disc(7,25,1.4)+'M4 17q2-9 12-13Q9 8 4 17Z'),
  speed: ink('M4 24A13 13 0 0 1 28 14L16 20Z','M5 24a13 13 0 1 1 22 0H5ZM7 16l2 .5M11 10l1 2m6-3-.5 2'+disc(16,19,2.5),'M14 18 25 11 18 21Z'+disc(11,20,1.15)),
  timer: relief(disc(16,18,10.8),'M12 3h8m-4 0v4m8 3 2-2M16 11v7l5 3',disc(16,18,2)+disc(9,16,1.2),'M16 7a11 11 0 0 1 9 17l-9-6Z'),
  line: plot('M8 23 26 6v17Z','M9 22 26 6',19,12.6),
  accel: plot('M6 22Q20 22 26 5v21H6Z','M6 22Q20 22 26 5',23,11.5),
  arrows: relief('M13 5q0-2 2-1l13 10q2 2 0 4L15 28q-2 1-2-1l5-11Z','M5 9l6 7-6 7',disc(5,16,1.6)),
  drop: relief(disc(16,11,7),'M5 5v10M27 7v6M16 18v10m-5-5 5 5 5-5',disc(14,9,1.9)),
  plumb: relief('M10 14h12v7l-6 7-6-7Z','M5 4h22M16 4v10m-6 6h12',disc(16,8,1.8)),
  launch: ink('M3 24Q15-12 29 24Z','M3 24Q15-12 29 24M5 28h22'+disc(22,11,3.5),disc(7,15,1.7)),
  sum: plot('M5 26 23 8v18Z','M6 26 23 8h-7m7 0v7',23,26),
  inertia: relief(disc(19,15,9),'M3 10h4m-5 5h4m-3 5h4M7 27h21',disc(16,12,2.3)),
  force: relief('M18 8h7l4-3v17l-4 3h-7ZM18 8l4-3h7','M25 8v17M3 16h11m-5-5 5 5-5 5M4 28h24',disc(21.5,12,1.35)+'M4 14h6v4H4Z'),
  action: ink(disc(16,16,8),'M16 4v24M3 16h26M9 10l-6 6 6 6m14 0 6-6-6-6',disc(16,16,3)),
  weight: relief('M10 11h12q2 0 3 3l3 11q.5 2-2 2H6q-2.5 0-2-2l3-11q1-3 3-3Z',disc(16,7,4)+'M16 16v6',disc(10,16,1.4)),
  friction: relief('M5 8h13v12H5Z','M3 24h26M7 24l-2 4m9-4-2 4m9-4-2 4m9-4-2 4M18 14h11l-4-4m4 4-4 4',disc(9,12,1.6)),
  lift: relief('M4 20Q6 10 29 16L8 23q-6 2-4-3Z','M16 13V3l-4 4m4-4 4 4M13 27h14',disc(9,18,1.4)),
  incline: relief('M3 27 28 11v16ZM5 14l9-6 5 7-9 6Z','M20 26q0-3-2-5',disc(11,13,1.5)),
  lever: relief('M10 27l6-10 6 10Z'+disc(8,11,4),'M3 21 29 12',disc(7,10,1.4)),
  balance: ink('M3 20q5 9 10 0ZM19 20q5 9 10 0Z','M16 5v23m-6 0h12M4 8h24M8 8 3 20q5 9 10 0ZM24 8l-5 12q5 9 10 0Z',disc(16,7,2.7)),
  bolt: relief(bolt,'M6 5l2 2m18 16 2 2',disc(23,5,1.6)),
  gear: relief(disc(16,16,9)+disc(16,16,3.5),'M16 3v4m0 18v4M3 16h4m18 0h4M7 7l3 3m12 12 3 3M7 25l3-3M22 10l3-3',disc(12,11,1.3)),
  potential: relief('M4 26v-5h8v-7h8V7h8v19Z',disc(8,9,4.5),disc(7,8,1.5)),
  exchange: ink(disc(16,16,7),'M4 15A12 12 0 0 1 25 8l2 3h-7m7 0V4M28 17A12 12 0 0 1 7 24l-2-3h7m-7 0v7',disc(16,16,2.4)),
  ratio: nodes('M6 26 26 6',[9,9,4.7],[23,23,4.7]),
  kick: relief(disc(10,16,7),'M17 16h12l-5-5m5 5-5 5M6 26h10',disc(8,14,2)),
  cradle: nodes('M3 5h26M7 5v13M15 5v13M20 5l5 10',[7,22,4],[15,22,4],[26,18,3.5]),
  hit: nodes('M13 4l3 4 3-4m-6 24 3-4 3 4',[9,16,6],[23,16,6]),
  orbit: relief(lens,'M16 16l6-6'+disc(24,8,4),disc(16,16,2.7),disc(24,8,4)+disc(16,16,6)),
  radial: dial('M4 16h12l-5-5m5 5-5 5m17-5h-5',disc(4,16,2.5)),
  spring: relief('M10 23h12v6H10Z','M7 3h18M16 3v4C-9 11 41 11 16 15S22 19 16 23',disc(16,7,2)),
  water: ink('M5 14q6-4 11 0t11 0v12H5Z','M5 5v19q0 3 3 3h16q3 0 3-3V5M5 14q6-4 11 0t11 0M5 9h5m-5 10h4',disc(20,20,2)+disc(15,17,1)),
  // Oscillation and circuits
  pendulum: ink('M13 5 5 22Q16 30 24 22Z'+disc(23,22,5),'M5 5h22M13 5l8 13M4 20q4 7 11 7'+disc(23,22,5),disc(13,5,2.7)+disc(21.5,20.5,1.5)),
  wave: ink(turbine+'L28 22C24 32 20 32 16 22S8 6 4 22Z',turbine+'M4 23q5-16 10-3',disc(10,4,2.4)+disc(26,8,1.45)),
  phase: relief(disc(12,16,9),'M12 16l6-7h10v14h-7',disc(12,16,2.6)),
  damping: ink('M3 16q3-23 6 0t6 0q3-13 6 0t6 0Z','M3 16q3-23 6 0t6 0q3-13 6 0t6 0',disc(18,9.5,2)),
  ripple: relief('M3 19a13 7 0 1 0 26 0 13 7 0 1 0-26 0Z','M10 19q6 5 12 0M16 4q-7 9 0 10 7-1 0-10Z',disc(16,18,1.5)),
  transverse: ink('M3 10Q9-2 16 10T29 10V22H3Z','M3 10Q9-2 16 10T29 10M4 20v6m5-6v6m7-6v6m7-6v6m5-6v6',disc(10,4,2)),
  audio: ink('M3 12 16 3 29 12v8L16 29 3 20Z','M4 13v6m6-11v16m6-20v24m6-19v14m6-10v6',disc(16,10,2.4)),
  antenna: relief(disc(16,14,4),'M16 18v10M9 8q-6 6 0 12M23 8q6 6 0 12M6 4q-10 10 0 20M26 4q10 10 0 20',disc(16,14,1.4)),
  interfere: nodes('',[11,16,9],[21,16,9]),
  standing: relief('M3 16q6-18 13 0t13 0q-6-18-13 0T3 16Z','',disc(16,16,2.6)),
  tone: nodes('M11 22V8l17-4v14M11 13l17-4',[7,22,4],[24,18,4]),
  sound: relief('M4 12h5l7-7v22l-7-7H4Z','M21 12q4 4 0 8m4-12q8 8 0 16',disc(8,16,1.5)),
  ion: relief(disc(9,16,6.5)+disc(23,16,6.5),'M6 16h6m-3-3v6m11-3h6',spark(16,6)),
  field: relief(disc(16,16,6),'M16 3v3m0 20v3M3 16h3m20 0h3M7 7l2 2m14 14 2 2M7 25l2-2M23 9l2-2',disc(14,14,1.6)),
  parallel: ink('M5 4h5v24H5ZM22 4h5v24h-5Z','M5 4v24M27 4v24M10 11h12l-3-3m3 3-3 3M10 21h12l-3-3m3 3-3 3',disc(5,16,2.4)),
  volt: dial('M10 11l6 12 6-12'),
  plates: relief('M10 6h4v20h-4ZM18 6h4v20h-4Z','M3 16h7m12 0h7',disc(4,16,2)),
  amp: dial('M10 23l6-12 6 12m-9-4h6'),
  ohm: dial('M8 22h5c-8-13 14-13 6 0h5'),
  cell: relief('M6 8h16q3 0 3 3v10q0 3-3 3H6q-3 0-3-3V11q0-3 3-3Z','M25 13h4v6h-4M7 16h6m-3-3v6m7-3h4',disc(20,5,1.45)),
  bulb: relief('M11 22c0-4-5-5-5-10a10 9 0 0 1 20 0c0 5-5 6-5 10Z','M12 26h8m-6 3h4M12 13l4 4 4-4m-4 4v5',disc(11,9,1.8)),
  meter: relief('M10 3h12q3 0 3 3v20q0 3-3 3H10q-3 0-3-3V6q0-3 3-3Z','M11 8h10v6H11Z'+disc(16,21,3),disc(21,25,1.2)),
  // Thermodynamics and electromagnetism
  cube: relief(hex,'M6 9l10 6 10-6m-10 6v13',disc(11,9,1.5),'M5 9l11 6v14L5 23Z'),
  flame: relief('M14 3c8 4 13 11 12 17a10 10 0 0 1-20-1q0-5 4-10l2 6q5-4 2-12Z','M16 17q-8 10 0 12 8-2 0-12Z',disc(20,13,1.55)),
  heat: relief('M10 17V7a4 4 0 0 1 8 0v10a6 6 0 1 1-8 0Z','M14 12v10m8-15h5m-5 6h3',disc(14,22,2.6)),
  beaker: ink('M9 18q3-2 7 0t7 0l5 8q0 2-4 2H8q-5 0-4-3Z',flask+'M10 4h12M9 18q3-2 7 0t7 0M16 9h4',disc(13,22,1.9)+disc(18,24,1.2)+disc(7,10,1.5)),
  melt: relief('M5 5h14v14H5ZM24 14q-9 14 0 14t0-14Z','M4 25h10M9 13V9h4',disc(23,24,1.4)),
  steam: relief('M4 20h24q-1 8-12 8T4 20Z','M9 16C14 12 4 10 9 5m7 11c5-4-5-8 0-13m7 13c5-4-5-6 0-11',disc(11,23,1.4)),
  gas: nodes('M14 6h3m6 10-3 5M6 16l2 4',[8,9,4.6],[24,10,4],[15,24,5]),
  piston: ink('M6 13h20v14H6Z','M6 5v22h20V5M6 13h20M16 13V4m-4 0h8',disc(12,18,1.8)+disc(21,22,1.5)),
  rising: plot('M5 26 25 6v20Z','M10 21 25 6h-7m7 0v7',10,21),
  constant: plot('M5 6h12v21H5Z','M17 27V6l-4 4m4-4 4 4',17,19),
  sigma: ink(hex,'M23 11V7H9l9 9-9 9h14v-4',disc(22,16,1.6)),
  curve: plot('M9 5q0 16 18 16H9Z','M9 5q0 16 18 16',13,16.5),
  magnet: relief('M4 6h7v11a5 5 0 0 0 10 0V6h7v11a12 12 0 0 1-24 0Z','M4 12h7m10 0h7',spark(16,8)+disc(8,20,1.5),'M4 12h7v5a5 5 0 0 0 10 0v-5h7v5a12 12 0 0 1-24 0Z'),
  coil: ink('M4 12h24v8H4Z','M3 16h26M12 6c-10 0-10 20 0 20M19 5c-10 0-10 22 0 22M26 6c-10 0-10 20 0 20',disc(28,16,2.2)),
  ac: dial('M8 16q4-13 8 0t8 0'),
  compass: relief(lens,'M23 9l-4 10-10 4 4-10Z',disc(16,16,1.7)+disc(16,7,1.25),'M23 9l-4 10-10 4 4-10Z'),
  split: nodes('M14 16h5l5-6m-5 6 5 6',[8,16,6],[26,7,3],[26,25,3]),
  radiation: relief('M11 16H3q0-8 7-11l4 7ZM21 16h8q0-8-7-11l-4 7ZM13 20l-4 7q7 4 14 0l-4-7Z','',disc(16,16,2.2)),
  factory: relief('M4 27V11l8 5v-5l8 5 1-12h5l2 23Z','M9 22h1m5 0h1m5 0h1',disc(16,6,1.8)),
  // Logic, geometry and statistics
  logic: relief('M10 6h7a10 10 0 0 1 0 20h-7Z','M3 11h7M3 21h7m17-5h3M15 16l2 2 4-5',disc(4,11,2)+disc(4,21,2)),
  greater: dial('M12 10l10 6-10 6'),
  less: dial('M21 10l-10 5 10 4m-10 4h10'),
  angle: ink('M4 25 16 11q7 6 7 14Z','M28 25H4L22 4M16 25q0-5-4-9',disc(22,4,2.5)),
  triangle: relief('M4 26 20 4l8 22Z','M20 4v22m-5 0v-5h5',disc(20,5,2.35)+disc(5,26,2),'M4 26 20 4v22Z'),
  scale: ink('M4 6h12v7H4ZM4 19h23v7H4Z','M4 22h24l-4-4m4 4-4 4M4 10h13l-4-4m4 4-4 4',disc(4,10,2.2)+disc(4,22,2.2)),
  plane: ink('M11 21 25 7v14Z','M4 21h24M11 4v24m0-7L25 7h-7m7 0v7',disc(11,21,2.7)),
  dot: relief('M6 18h8v8H6Z','M6 5v21h21'+disc(21,11,5),disc(20,10,1.5)),
  approx: ink(lens,'M6 12q5-5 10 0t10 0M6 20q5-5 10 0t10 0',disc(11,9.5,2)),
  bars: relief('M4 27V14h5v13ZM14 27V5h5v22ZM24 27V9h5v18Z','',disc(6.5,9,1.6)),
  spread: relief('M3 25C11 25 10 6 16 6s5 19 13 19Z','M16 13v12',disc(16,6,2.5)),
  function: ink(disc(15,16,12),'M5 26c10 5 4-26 15-21M6 13h12m0 4 8 8m-8 0 8-8',disc(20,5,1.8)),
  parabola: ink('M5 6Q16 46 27 6Z','M3 15h26M5 6Q16 46 27 6M16 4v6',disc(16,26,2.7)+disc(8,15,1.7)+disc(24,15,1.7)),
  signs: ink(disc(9,9,6)+disc(23,23,6),'M5 9h8M9 5v8M19 23h8M6 26 26 6',disc(16,16,2.1)),
  root: ink(hex,'M3 17h5l4 9 5-20h12M20 16l7 7m-7 0 7-7',disc(8,17,2)),
  cross: ink('M16 16 28 9q5 9-4 18Z','M4 23 28 9M8 4l16 24M23 12q3 4 0 8',disc(16,16,2.7)),
  conic: relief('M16 4 4 24q12 8 24 0Z','M10 14q6 5 12 0M4 24q12-7 24 0',disc(16,4,2.1)),
  tally: ink(screen,'M8 10v12m5-12v12m6-12v12m5-12v12M6 20l20-8',disc(16,16,1.8)),
  shuffle: ink(disc(16,16,7),'M3 8h4c8 0 9 16 17 16h4l-4-4m4 4-4 4M3 24h4q3 0 5-4m8-9q2-3 5-3h3l-4-4m4 4-4 4',disc(4,8,2)+disc(4,24,2)),
  die: relief('M10 4h12q6 0 6 6v12q0 6-6 6H10q-6 0-6-6V10q0-6 6-6Z','',disc(10,10,2.2)+disc(16,16,2.2)+disc(22,22,2.2)),
  // Computing and animation
  code: ink('M3 16 10 8l3 3-5 5 4 5-3 3ZM29 16 22 8l-3 3 5 5-4 5 3 3Z','M10 9l-7 7 7 7m12-14 7 7-7 7M19 4l-6 24',disc(19,4,2)+disc(13,28,2)),
  assign: ink(screen,'M8 11l6 6m-6 0 6-6m4 1h6m-6 5h6M8 22h10',disc(23,22,1.4)),
  io: ink('M5 6h18v7H5ZM9 19h18v7H9Z','M4 10h24l-5-5m5 5-5 5m5 7H4l5 5m-5-5 5-5',disc(4,10,2.1)+disc(28,22,2.1)),
  fork: nodes('M16 22v-3Q16 13 6 11M16 19Q16 13 26 11',[16,25,4],[6,7,3.5],[26,7,3.5]),
  loop: ink('M4 16A12 12 0 0 1 16 4v5a7 7 0 0 0-7 7ZM28 16a12 12 0 0 1-12 12v-5a7 7 0 0 0 7-7Z','M4 17Q4 6 15 6h7l-3-3m3 3-3 4M28 15q0 11-11 11h-7l3 3m-3-3 3-4','M13 11q0-1 1 0l7 5-7 5q-1 1-1 0Z'),
  list: ink(screen,'M13 10h11M13 16h11M13 22h8',disc(8,10,1.6)+disc(8,16,1.6)+disc(8,22,1.6)),
  edit: relief('M4 28l2-8L21 5q2-2 4 0l2 2q2 2 0 4L12 26Z','M18 8l6 6M6 20l6 6M17 28h11',disc(8,23,1.6)),
  quote: relief('M4 9h9v8l-6 7H4l4-8H4ZM19 9h9v8l-6 7h-3l4-8h-4Z','',disc(8,12,1.4)+disc(23,12,1.4)),
  string: ink(screen,'M6 22l6-13 6 13m-10-5h8m3-6h7m-3.5 0v11m-3 0h6',disc(12,9,1.8)),
  args: ink(disc(16,16,7),'M9 5q-11 11 0 22M23 5q11 11 0 22M17 16l3-1-2 5',disc(12,16,2)),
  warning: relief('M14 6q2-4 4 0l11 18q1 3-3 3H6q-4 0-3-3Z','M16 12v6',disc(16,22,1.8)),
  bug: relief('M8 12h16v8a8 8 0 0 1-16 0Z','M12 12V8a4 4 0 0 1 8 0v4M8 18H3m21 0h5M8 12 4 8m20 4 4-4M8 23l-4 4m20-4 4 4m-12-9v9',disc(12,16,1.35)),
  terminal: relief(screen,'M3 12h26M9 16l4 3.5L9 23m9 0h5',disc(8,8.5,1.5)+disc(13,8.5,1.15),'M3 12V9q0-4 4-4h18q4 0 4 4v3Z'),
  hash: ink('M12 10h11l-3 12H9Z','M13 4 8 28M24 4l-5 24M5 11h23M4 21h23',disc(16,16,1.65)),
  lens: relief(disc(13,13,9),'M20 20l8 8m-19-15q0-4 4-4',disc(25,25,2.5)),
  sort: ink('M4 6h16v4H4ZM4 14h12v4H4ZM4 22h8v4H4Z','M4 8h16M4 16h12M4 24h8m12-12v15l-5-5m5 5 5-5',disc(24,7,1.7)),
  stack: relief('M3 10 16 4l13 6-13 6Z','M3 16l13 6 13-6M3 22l13 6 13-6',disc(16,10,1.9)),
  queue: nodes('M3 7h26M3 25h26',[7,16,3.6],[16,16,3.6],[25,16,3.6]),
  link: ink(disc(10,22,6)+disc(22,10,6),'M12 20l8-8m-7-1 5-5a6 6 0 0 1 8 8l-5 5m-2 2-5 5a6 6 0 0 1-8-8l5-5',disc(16,16,2.25)),
  back: relief('M13 5 3 15l10 10v-6q11 0 15 8 0-16-15-16Z','',disc(10,15,1.6)),
  matrix: relief('M5 5h9v9H5Zm13 0h9v9h-9ZM5 18h9v9H5Zm13 0h9v9h-9Z','',disc(9.5,9.5,2)+disc(22.5,22.5,2)),
  tree: nodes('M16 11v4M6 21v-2q0-4 4-4h12q4 0 4 4v2M16 15v7',[16,7,4.5],[6,25,3.5],[16,25,3.5],[26,25,3.5]),
  graph: nodes('M10 8l11-1m-14 5-1 9m4 3 12 1m3-14 1 10M9 22 22 10',[7,8,4],[25,7,3.8],[6,25,3.4],[26,25,4]),
  block: relief('M4 8h8a4 4 0 0 1 8 0h8v16h-8a4 4 0 0 0-8 0H4Z','M9 14h8',disc(22,14,1.8)),
  talk: relief('M7 5h18q4 0 4 4v10q0 4-4 4H14l-7 5v-5q-4 0-4-4V9q0-4 4-4Z','M9 11h14M9 17h8',disc(22,17,1.5)),
  shirt: relief('M11 4q5 9 10 0l8 5-4 7-3-2v14H10V14l-3 2-4-7Z','M10 24h12',spark(16,15)),
  pointer: relief('M4 4l8 23 3-9 8 10 5-5-10-8 9-3Z','',disc(11,11,1.7)),
  game: relief('M9 8h14q5 0 6 14 0 7-8-1H11q-8 8-8 1Q4 8 9 8Z','M8 15h6m-3-3v6',disc(20,16,1.65)+disc(24,13,1.65)),
  keyboard: relief(screen,'M8 11h1m4 0h1m4 0h1m4 0h1M8 16h1m4 0h1m4 0h1m4 0h1M11 22h10',disc(7,22,1.25)+disc(25,22,1.25),'M3 19h26v4q0 4-4 4H7q-4 0-4-4Z'),
  up: relief('M6 15 16 5l10 10h-6v6h-8v-6Z','M4 27h24',disc(16,13,1.7)),
  down: relief('M6 17 16 27l10-10h-6v-6h-8v6Z','M4 5h24',disc(16,19,1.7)),
  accent: ink(screen,'M8 24l8-12 8 12M11 20h10M12 8l4-4 4 4',disc(16,12,1.65)),
  crown: relief('M4 10Q12 20 16 5q4 15 12 5l-3 13H7Z','M8 27h16',disc(4,9,2.15)+disc(28,9,2.15)+disc(16,4,2.3)+spark(16,17)),
  // Chemistry, review and awards
  shells: relief(lens,disc(16,16,6),disc(16,16,2.5)+disc(23,6,2.4)+disc(11,20,2.2),disc(16,16,6)),
  octet: relief(disc(16,16,6),'',[[4,13],[4,19],[13,4],[19,4],[28,13],[28,19],[13,28],[19,28]].map(([x,y])=>disc(x,y,1.7)).join('')),
  periodic: relief('M3 6h7v8h12V6h7v20H3Z','M3 14h26M10 14v12m6-12v12m6-12v12',disc(6.5,10,1.6)),
  bond: nodes('M9 13l5 7m9-7-5 7',[7,9,4.5],[25,9,4.5],[16,23,5]),
  tubes: ink('M6 14h7v9a3.5 3.5 0 0 1-7 0ZM19 19h7v5a3.5 3.5 0 0 1-7 0Z','M4 5h11M6 5v18a3.5 3.5 0 0 0 7 0V5m4 0h11m-9 0v19a3.5 3.5 0 0 0 7 0V5M6 14h7m6 5h7',disc(9.5,19,1.5)+disc(22.5,13,1.5)),
  triple: nodes('M11 12h10m-10 4h10m-10 4h10',[7,16,5],[25,16,5]),
  leaf: relief('M7 24Q1 5 28 4 27 31 7 24Z','M4 28l16-16m-6 6h6',disc(11,13,1.6)),
  filter: relief('M3 5h26L19 18v7l-6 3V18Z','M8 11h16',disc(16,15,1.45)),
  chain: nodes('M6 18l5-6m4 0 4 6m3 0 5-6',[5,21,3],[13,9,3.5],[21,21,3.5],[27,9,2.8]),
  arene: relief(hex,disc(16,16,6.5),disc(16,3.7,2.55)+disc(27,22,2.25),hex+disc(16,16,6.5)),
  sugar: relief('M7 11h14l5 9-10 7-9-7Z','M7 11 4 5m17 6 5-6m0 15h4M7 20l-4 4',disc(16,16,2)),
  starch: ink('M4 6h6l12 20h6L16 6Z','M3 6h6l12 20h4l4-20M3 26h6L21 6h4',disc(15,16,2.5)),
  helix: ink('M8 4C8 16 24 16 24 28H8C8 16 24 16 24 4Z','M8 4C8 16 24 16 24 28M24 4C24 16 8 16 8 28M9 6h14M12 11h8m-8 10h8M9 26h14',disc(16,16,2.25)),
  metal: relief('M3 23l7-14h14l5 14Z','M10 9l3 14m10-14-4 14',spark(18,6)),
  electrode: ink('M4 16h24v11H4Z','M4 12v15h24V12M10 21V6h12v15M4 16h24',disc(16,6,2.4)+disc(16,21,1.6)),
  ester: nodes('M3 23l9-6 6 4m6 0 5-4M10 17v-6m4 6v-6',[12,7,4],[21,23,4]),
  bubbles: nodes('',[10,20,7],[21,9,5],[25,23,3]),
  review: relief(book,'M16 9v18M7 13l5 1m-5 4 5 1M20 16l2 2 4-5',disc(16,5,1.6),'M16 9Q10 5 3 7v18q7-2 13 2Z'),
  award: relief(disc(16,12,9),'M10 19 7 29l9-4 9 4-3-10M12 12l3 3 5-6',disc(16,19,1.25)),
  flag: relief('M7 6q5-4 10 0t11 0v13q-6 4-11 0t-10 0Z','M7 6v22m-4 0h9M17 6v13',disc(12,10,1.8)),
  test: relief('M11 6H8q-3 0-3 3v17q0 3 3 3h16q3 0 3-3V9q0-3-3-3h-3M11 4h10v5H11Z','M11 18l4 4 7-8',disc(16,6.5,1.3)),
  target: ink(disc(15,17,12)+disc(15,17,7),disc(15,17,12)+disc(15,17,7)+'M15 17 25 7','M21 11V7l6-5v5h4l-6 5Z'+disc(15,17,2.6))
}

// Keys correspond to IDs 1…n, never to a node's visible position.
const courses = {
  hoc_vatly10_online: `atom shield ruler vector speed timer line accel arrows drop plumb launch
    sum inertia force action weight friction lift incline lever balance bolt gear potential
    exchange ratio kick cradle hit orbit radial spring water review test target award flag crown compass`,
  hoc_vatly11_online: `pendulum wave phase spring potential damping exchange ripple transverse audio
    antenna interfere standing tone sound ion field parallel bolt volt plates amp ohm cell bulb meter
    review test target award flag`,
  hoc_vatly12_online: `cube flame heat beaker melt steam bulb gas piston rising constant sigma speed
    curve meter magnet coil ac antenna compass atom split radiation factory shield review test target award`,
  hoc_toan10_online: `logic interfere greater less angle triangle vector sum scale plane dot approx bars
    spread function parabola signs root line cross orbit conic tally shuffle sigma die ratio`,
  hoc_gophim: 'keyboard up down hash accent string terminal quote code timer speed arrows bolt flame crown',
  hoc_python: 'terminal assign io fork loop exchange list edit quote string function args target warning bug code review',
  hoc_python_dsa: `curve io hash sigma action lens target sort stack queue link triangle loop back
    crown line matrix tree graph vector`,
  hoc_scratch: 'block talk tone plane shirt pointer loop fork tally game',
  chem10: 'atom gas phase shells periodic rising wave octet ion interfere bond signs exchange balance flame heat timer tubes',
  chem11: 'exchange balance ion tubes triple gas leaf beaker audio filter cube chain arene shuffle bubbles ester',
  chem12: 'ester beaker bubbles sugar link starch helix chain volt cell electrode metal water cube'
}

function syllabus(world, grade) {
  const { tsPage } = document.documentElement.dataset
  if (world !== 'chem') return courses[tsPage]
  return courses['chem' + (grade || location.href.match(/grade=(1[012])/)?.[1] || 12)]
}

function examPath(meta, id) {
  const match = String(meta.title || '').match(/(?:minh họa|MH)\s*(\d+)/i)
  const number = [match?.[1], meta.number, id].map(String).find(n => /^\d+$/.test(n)) || ''
  const seal = disc(25,24,4.5)
  const badge = ink('M5 10h21v15q0 3-3 3H8q-3 0-3-3Z'+seal,
    'M19 28H8q-3 0-3-3V6q0-3 3-3h12l6 6v8M20 3v6h6M9 8h6'+seal,
    spark(25,24))
  badge.caption = `<text x="14.5" y="20.5" text-anchor="middle" font-family="system-ui,sans-serif" font-size="${Math.min(12, 25 / Math.max(1, number.length))}" font-weight="800" style="font-variant-numeric:tabular-nums">${number}</text>`
  return badge
}

function svg({ wash, line, glint, caption = '' }) {
  return `<svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true" fill="currentColor">
    <g class="cg-back" opacity=".22" fill-rule="evenodd"><path d="${wash}"/></g>
    <g class="cg-front" stroke="currentColor" stroke-width="2.15" stroke-linecap="round" stroke-linejoin="round">
      <path fill="none" d="${line}"/>
      <g class="cg-accent" stroke="none"><path d="${glint}"/>${caption}</g>
    </g>
  </svg>`
}

export function courseGlyphs(data, world) {
  const keys = syllabus(world, data.grade)?.split(/\s+/) || []
  const glyphs = new Map()
  for (const chapter of data.CHAPTERS) {
    for (const id of chapter.lesson_ids || []) {
      const meta = data.LESSON_META[id] || {}
      const path = paths[keys[id - 1]] || examPath(meta, id)
      glyphs.set(id, svg(path))
    }
  }
  return glyphs
}

export function getChapterEmblem(ch, chIdx, world) {
  const key = syllabus(world)?.split(/\s+/)[ch.lesson_ids?.[0] - 1]
  return svg(paths[key] || [paths.award, paths.test, paths.flag][chIdx % 3])
}
