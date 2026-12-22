// PFRL driver register: one entry per driver, keyed by the name stored in the race data.
// 'display' is the name shown on the Stats Centre, in articles and on graphics.
// 'gamertags': in-game names, so results imported from the game or Brad's tools match the right driver.
// Used by the site (js/display-names.js) and by tools/validate.mjs.
const DRIVERS = {
  "_about": "PFRL driver register. The key is the name stored in the Stats Centre (DB.results.driver). 'display' is the name used in articles and graphics. 'aliases' lists every other spelling seen in screenshots, graphics, Discord or articles; tools/validate.mjs rejects any result row whose driver is not a key here, and tools/resolve-name.mjs maps any alias back to its key. Add a driver here once, before their first race is entered.",
  "drivers": {
    "DerQuotenPole": { "gamertags": ["DerQuotenPole96"],
      "display": "DerQuotenPole",
      "nickname": "The Baron",
      "number": 95,
      "aliases": [
        "DerQuoten",
        "DQP"
      ],
      "country": "de"
    },
    "Links": { "gamertags": ["linksworstnightmare"],
      "display": "Links",
      "number": 89,
      "aliases": [],
      "country": "us"
    },
    "AngryGuns": { "gamertags": ["Angry-Guns5991"],
      "display": "AngryGuns",
      "number": 90,
      "aliases": [],
      "country": "gb"
    },
    "Frobby": { "gamertags": ["Frobyy-"],
      "display": "Frobo",
      "number": 34,
      "aliases": ["Frobo"],
      "country": "gb"
    },
    "Imadd": { "gamertags": ["imaddddd-imadea8"],
      "display": "Imadd",
      "number": 50,
      "aliases": [
        "Imad"
      ],
      "country": "ma"
    },
    "Smokin Ash": { "gamertags": ["PFRL-SmokinAsh"],
      "display": "Ash",
      "number": 20,
      "aliases": [
        "Ash",
        "SmokinAsh"
      ],
      "country": "gb"
    },
    "Watson": { "gamertags": ["PFRLWatson"],
      "display": "Watson",
      "number": 29,
      "aliases": [
        "PFRL Watson"
      ],
      "country": "gb"
    },
    "FreshOJ": { "gamertags": ["I_Am_Fresh_OJ"],
      "display": "FreshOJ",
      "number": 66,
      "aliases": [],
      "country": "gb-sct"
    },
    "WildCat": { "gamertags": ["I980sWildcat"],
      "display": "WildCat",
      "number": 25,
      "aliases": [],
      "country": "gb"
    },
    "SamanthaSays": { "gamertags": ["Samantha Says"],
      "display": "SamanthaSays",
      "pronoun": "she",
      "number": 72,
      "aliases": [
        "Samantha"
      ],
      "country": "gb"
    },
    "Schumi": { "gamertags": ["M-Schumacher99"],
      "display": "Schumi",
      "number": 85,
      "aliases": [],
      "country": "gb"
    },
    "Simons": {
      "display": "Simons",
      "number": 93,
      "aliases": [],
      "country": "ma"
    },
    "Lukasz": { "gamertags": ["Lukas9207"],
      "display": "Lukasz",
      "number": 92,
      "aliases": [
        "Lukas9207",
        "Lukas"
      ],
      "country": "pl"
    },
    "Phwew": {
      "display": "Phwew",
      "number": 26,
      "reserveFrom": 12,
      "aliases": [],
      "country": "gb"
    },
    "Insejnikk": {
      "display": "Insejnikk",
      "left": "2026-12",
      "number": null,
      "aliases": [],
      "country": "pl"
    },
    "MagicNinja": { "gamertags": ["Magicninja107"],
      "display": "MagicNinja",
      "number": 52,
      "aliases": [],
      "country": "us"
    },
    "DeanSherman": { "gamertags": ["DeanSherman7"],
      "display": "DeanSherman7",
      "number": 47,
      "aliases": [
        "DeanSherman7",
        "Dean"
      ],
      "country": "gb"
    },
    "Wooley": { "gamertags": ["W0013Y"],
      "display": "WOO13Y",
      "number": 13,
      "aliases": [
        "WOO13Y",
        "Woo13y"
      ],
      "country": "gb"
    },
    "CJ-Drama": {
      "display": "CJ-Drama",
      "left": "2026-12",
      "number": null,
      "aliases": [],
      "country": "gb"
    },
    "Big Wootz": {
      "display": "Big Wootz",
      "number": 46,
      "aliases": [],
      "country": "gb"
    },
    "Thorrie": {
      "display": "Thorrie",
      "number": 67,
      "aliases": [
        "Thorsten",
        "thorrie2000"
      ],
      "country": "nl"
    },
    "NastyHulk": {
      "display": "NastyHulk",
      "number": 69,
      "aliases": [],
      "country": "gb"
    },
    "ksmthh": { "gamertags": ["KSmthh", "SmithKyle97"],
      "display": "ksmthh",
      "number": 9,
      "aliases": [
        "Kyle"
      ],
      "country": "gb"
    },
    "KingExodus": {
      "display": "KingExodus",
      "left": "2026-12",
      "number": null,
      "aliases": []
    },
    "N3XT": {
      "display": "N3XT",
      "left": "2026-12",
      "number": null,
      "aliases": []
    },
    "Percival": {
      "display": "Percival",
      "number": 91,
      "aliases": [],
      "country": "gb"
    },
    "Anxst": {
      "display": "Anxst",
      "number": 86,
      "aliases": [
        "PFRL I Anxst"
      ],
      "country": "gb"
    },
    "GavBoi": {
      "display": "GavBoi",
      "number": null,
      "aliases": [],
      "country": "gb"
    },
    "Jam": {
      "display": "Jam",
      "number": null,
      "aliases": []
    },
    "Jordan": {
      "display": "Jordan",
      "number": null,
      "aliases": []
    },
    "Lewis95": {
      "display": "Lewis95",
      "number": null,
      "aliases": []
    },
    "Lil Majin": {
      "display": "Lil Majin",
      "number": 8,
      "aliases": [],
      "country": "gb"
    },
    "MystiCarl": {
      "display": "MystiCarl",
      "number": 15,
      "aliases": [],
      "country": "gb"
    },
    "Olus The Best": {
      "display": "Olus The Best",
      "number": null,
      "aliases": []
    },
    "Reaper": {
      "display": "Reaper",
      "number": null,
      "aliases": []
    },
    "You Reds": {
      "display": "You Reds",
      "number": null,
      "aliases": []
    },
    "Vexed Sloth": {
      "display": "PFRL-Lobster",
      "number": 21,
      "aliases": ["PFRL-Lobster", "Lobster", "Lag Lobster", "Vexed Sloth"],
      "_note": "Brad. Shown as PFRL-Lobster everywhere (Mark, 21 Dec 2026)",
      "country": "gb"
    },
    "[ERL] Jester": {
      "display": "[ERL] Jester",
      "number": 28,
      "aliases": [],
      "country": "gb"
    },
    "SteveO": {
      "display": "SteveO",
      "number": 54,
      "aliases": [
        "ZeroSix_SteveO"
      ],
      "country": "gb"
    },
    "Krzyskrul": {
      "display": "Krzyskrul",
      "number": 68,
      "aliases": [],
      "country": "pl"
    },
    "Johny": {
      "display": "Johny",
      "number": 70,
      "aliases": [
        "SRRT | Bóg csa"
      ],
      "country": "pl"
    },
    "Dix": {
      "display": "Dix",
      "number": 99,
      "aliases": [],
      "country": "gb"
    }
  },
  "teams": {
    "Mercedes": {
      "display": "Mercedes"
    },
    "Cadillac": {
      "display": "Cadillac"
    },
    "Racing Bulls": {
      "display": "Racing Bulls"
    },
    "Alpine": {
      "display": "Alpine"
    },
    "Red Bull": {
      "display": "Red Bull"
    },
    "Williams": {
      "display": "Williams"
    },
    "Ferrari": {
      "display": "Ferrari"
    },
    "Aston Martin": {
      "display": "Aston Martin"
    },
    "Audi": {
      "display": "Audi"
    },
    "McLaren": {
      "display": "McLaren"
    },
    "Haas": {
      "display": "Haas"
    },
    "Kick Sauber": {
      "display": "Kick Sauber"
    }
  },
  "events": {
    "China": {
      "grandPrix": "Shanghai Grand Prix",
      "circuit": "Shanghai International Circuit",
      "circuitId": "shanghai"
    },
    "Baku": {
      "grandPrix": "Baku Grand Prix",
      "circuit": "Baku City Circuit",
      "circuitId": "baku"
    },
    "Melbourne": {
      "grandPrix": "Melbourne Grand Prix",
      "circuit": "Albert Park",
      "circuitId": "albert-park"
    }
  }
};
