// PFRL race calendar: one race per line. start is UTC (UK winter time = UTC).
const upcomingRaces = [
  {"season":12,"round":8,"event":"Barcelona","track":"Spain · Barcelona","start":"2026-11-17T20:15:00Z","format":"50% race"},
  {"season":12,"round":11,"event":"China","track":"China · Shanghai","start":"2026-12-08T20:15:00Z","format":"50% race"},
  {"season":12,"round":12,"event":"Baku","track":"Azerbaijan · Baku","start":"2026-12-15T20:15:00Z","format":"50% race · 26 laps"},
  // Season 13, from the team draw on 20 Dec 2026 (Col, saved 20:19)
  {"season":13,"round":1,"event":"Jeddah","track":"Saudi Arabia \u00b7 Jeddah","start":"2027-01-05T20:15:00Z","format":"50% race"},
  {"season":13,"round":2,"event":"Baku","track":"Azerbaijan \u00b7 Baku","start":"2027-01-12T20:15:00Z","format":"50% race"},
  {"season":13,"round":3,"event":"Japan","track":"Japan \u00b7 Suzuka","start":"2027-01-19T20:15:00Z","format":"50% race"},
  {"season":13,"round":4,"event":"Miami","track":"USA \u00b7 Miami","start":"2027-01-26T20:15:00Z","format":"50% race"},
  {"season":13,"round":5,"event":"Mexico","track":"Mexico \u00b7 Mexico City","start":"2027-02-02T20:15:00Z","format":"50% race"},
  {"season":13,"round":6,"event":"Silverstone","track":"Great Britain \u00b7 Silverstone","start":"2027-02-09T20:15:00Z","format":"50% race"},
  {"season":13,"round":7,"event":"China","track":"China \u00b7 Shanghai","start":"2027-02-16T20:15:00Z","format":"50% race"},
  {"season":13,"round":8,"event":"Madring","track":"Spain \u00b7 Madrid","start":"2027-02-23T20:15:00Z","format":"50% race"},
  {"season":13,"round":9,"event":"Melbourne","track":"Australia \u00b7 Melbourne","start":"2027-03-02T20:15:00Z","format":"50% race"},
  {"season":13,"round":10,"event":"Monza","track":"Italy \u00b7 Monza","start":"2027-03-09T20:15:00Z","format":"50% race"},
  {"season":13,"round":11,"event":"Austria","track":"Austria \u00b7 Red Bull Ring","start":"2027-03-16T20:15:00Z","format":"50% race"},
  {"season":13,"round":12,"event":"Barcelona","track":"Spain \u00b7 Barcelona","start":"2027-03-23T20:15:00Z","format":"50% race"}
];
// Pre-season races (Mark, 20 Dec 2026): drawn after the team draw, no championship points. Rounds 91 and 92 are the practice rounds in Race results
const preSeasonRaces = [
  {"season":13,"round":91,"event":"Canada","track":"Canada · Montreal","start":"2026-12-22T20:15:00Z","format":"No championship points"},
  {"season":13,"round":92,"event":"Hungary","track":"Hungary · Hungaroring","start":"2026-12-29T20:15:00Z","format":"No championship points"}
];
