// PFRL driver register: one entry per driver, keyed by the name stored in the race data.
// 'display' is the name shown on the Stats Centre, in articles and on graphics.
// Used by the site (js/display-names.js) and by tools/validate.mjs.
const DRIVERS = {
  "_about": "PFRL driver register. The key is the name stored in the Stats Centre (DB.results.driver). 'display' is the name used in articles and graphics. 'aliases' lists every other spelling seen in screenshots, graphics, Discord or articles; tools/validate.mjs rejects any result row whose driver is not a key here, and tools/resolve-name.mjs maps any alias back to its key. Add a driver here once, before their first race is entered.",
  "drivers": {
    "DerQuotenPole": {
      "display": "DerQuotenPole",
      "nickname": "The Baron",
      "number": 95,
      "aliases": [
        "DerQuoten",
        "DQP"
      ]
    },
    "Links": {
      "display": "Links",
      "number": 89,
      "aliases": []
    },
    "AngryGuns": {
      "display": "AngryGuns",
      "number": 90,
      "aliases": []
    },
    "Frobby": {
      "display": "Frobby",
      "number": 34,
      "aliases": []
    },
    "Imadd": {
      "display": "Imadd",
      "number": 50,
      "aliases": [
        "Imad"
      ]
    },
    "Smokin Ash": {
      "display": "Ash",
      "number": 20,
      "aliases": [
        "Ash",
        "SmokinAsh"
      ]
    },
    "Watson": {
      "display": "Watson",
      "number": 29,
      "aliases": [
        "PFRL Watson"
      ]
    },
    "FreshOJ": {
      "display": "FreshOJ",
      "number": 66,
      "aliases": []
    },
    "WildCat": {
      "display": "WildCat",
      "number": 25,
      "aliases": []
    },
    "SamanthaSays": {
      "display": "SamanthaSays",
      "number": 72,
      "aliases": [
        "Samantha"
      ]
    },
    "Schumi": {
      "display": "Schumi",
      "number": 85,
      "aliases": []
    },
    "Simons": {
      "display": "Simons",
      "number": null,
      "aliases": []
    },
    "Lukasz": {
      "display": "Lukasz",
      "number": null,
      "aliases": [
        "Lukas9207",
        "Lukas"
      ]
    },
    "Phwew": {
      "display": "Phwew",
      "number": 26,
      "aliases": []
    },
    "Insejnikk": {
      "display": "Insejnikk",
      "number": null,
      "aliases": []
    },
    "MagicNinja": {
      "display": "MagicNinja",
      "number": 52,
      "aliases": []
    },
    "DeanSherman": {
      "display": "DeanSherman7",
      "number": 47,
      "aliases": [
        "DeanSherman7",
        "Dean"
      ]
    },
    "Wooley": {
      "display": "WOO13Y",
      "number": 19,
      "aliases": [
        "WOO13Y",
        "Woo13y"
      ]
    },
    "CJ-Drama": {
      "display": "CJ-Drama",
      "number": null,
      "aliases": []
    },
    "Big Wootz": {
      "display": "Big Wootz",
      "number": null,
      "aliases": []
    },
    "Thorrie": {
      "display": "Thorrie",
      "number": 67,
      "aliases": [
        "Thorsten",
        "thorrie2000"
      ]
    },
    "NastyHulk": {
      "display": "NastyHulk",
      "number": null,
      "aliases": []
    },
    "ksmthh": {
      "display": "ksmthh",
      "number": 9,
      "aliases": [
        "Kyle"
      ]
    },
    "KingExodus": {
      "display": "KingExodus",
      "number": null,
      "aliases": []
    },
    "N3XT": {
      "display": "N3XT",
      "number": null,
      "aliases": []
    },
    "Jacksii": {
      "display": "Jacksii",
      "number": null,
      "aliases": []
    },
    "Percival": {
      "display": "Percival",
      "number": null,
      "aliases": []
    },
    "Anxst": {
      "display": "Anxst",
      "number": null,
      "aliases": []
    },
    "GavBoi": {
      "display": "GavBoi",
      "number": null,
      "aliases": []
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
      "number": null,
      "aliases": []
    },
    "MystiCarl": {
      "display": "MystiCarl",
      "number": null,
      "aliases": []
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
