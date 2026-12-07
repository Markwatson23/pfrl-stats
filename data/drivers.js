// PFRL driver register: one entry per driver, keyed by the name stored in the race data.
// 'display' is the name shown on the Stats Centre, in articles and on graphics.
// Used by the site (js/display-names.js) and by tools/validate.mjs.
const DRIVERS = {
  "_about": "PFRL driver register. The key is the name stored in the Stats Centre (DB.results.driver). 'display' is the name used in articles and graphics. 'aliases' lists every other spelling seen in screenshots, graphics, Discord or articles; tools/validate.mjs rejects any result row whose driver is not a key here, and tools/resolve-name.mjs maps any alias back to its key. Add a driver here once, before their first race is entered.",
  "drivers": {
    "DerQuotenPole": {
      "id": "derquotenpole",
      "display": "DerQuotenPole",
      "nickname": "The Baron",
      "number": 95,
      "aliases": [
        "DerQuoten",
        "DQP"
      ]
    },
    "Links": {
      "id": "links",
      "display": "Links",
      "number": 89,
      "aliases": []
    },
    "AngryGuns": {
      "id": "angryguns",
      "display": "AngryGuns",
      "number": 90,
      "aliases": []
    },
    "Frobby": {
      "id": "frobby",
      "display": "Frobby",
      "number": 34,
      "aliases": []
    },
    "Imadd": {
      "id": "imadd",
      "display": "Imadd",
      "number": 50,
      "aliases": [
        "Imad"
      ]
    },
    "Smokin Ash": {
      "id": "ash",
      "display": "Ash",
      "number": 20,
      "aliases": [
        "Ash",
        "SmokinAsh"
      ]
    },
    "Watson": {
      "id": "watson",
      "display": "Watson",
      "number": 29,
      "aliases": [
        "PFRL Watson"
      ]
    },
    "FreshOJ": {
      "id": "freshoj",
      "display": "FreshOJ",
      "number": 66,
      "aliases": []
    },
    "WildCat": {
      "id": "wildcat",
      "display": "WildCat",
      "number": 25,
      "aliases": []
    },
    "SamanthaSays": {
      "id": "samanthasays",
      "display": "SamanthaSays",
      "number": 72,
      "aliases": [
        "Samantha"
      ]
    },
    "Schumi": {
      "id": "schumi",
      "display": "Schumi",
      "number": 85,
      "aliases": []
    },
    "Simons": {
      "id": "simons",
      "display": "Simons",
      "number": null,
      "aliases": []
    },
    "Lukasz": {
      "id": "lukasz",
      "display": "Lukasz",
      "number": null,
      "aliases": [
        "Lukas9207",
        "Lukas"
      ]
    },
    "Phwew": {
      "id": "phwew",
      "display": "Phwew",
      "number": 26,
      "aliases": []
    },
    "Insejnikk": {
      "id": "insejnikk",
      "display": "Insejnikk",
      "number": null,
      "aliases": []
    },
    "MagicNinja": {
      "id": "magicninja",
      "display": "MagicNinja",
      "number": 52,
      "aliases": []
    },
    "DeanSherman": {
      "id": "deansherman7",
      "display": "DeanSherman7",
      "number": 47,
      "aliases": [
        "DeanSherman7",
        "Dean"
      ]
    },
    "Wooley": {
      "id": "woo13y",
      "display": "WOO13Y",
      "number": 19,
      "aliases": [
        "WOO13Y",
        "Woo13y"
      ]
    },
    "CJ-Drama": {
      "id": "cj-drama",
      "display": "CJ-Drama",
      "number": null,
      "aliases": []
    },
    "Big Wootz": {
      "id": "big-wootz",
      "display": "Big Wootz",
      "number": null,
      "aliases": []
    },
    "Thorrie": {
      "id": "thorrie",
      "display": "Thorrie",
      "number": 67,
      "aliases": [
        "Thorsten",
        "thorrie2000"
      ]
    },
    "NastyHulk": {
      "id": "nastyhulk",
      "display": "NastyHulk",
      "number": null,
      "aliases": []
    },
    "ksmthh": {
      "id": "ksmthh",
      "display": "ksmthh",
      "number": 9,
      "aliases": [
        "Kyle"
      ]
    },
    "KingExodus": {
      "id": "kingexodus",
      "display": "KingExodus",
      "number": null,
      "aliases": []
    },
    "N3XT": {
      "id": "n3xt",
      "display": "N3XT",
      "number": null,
      "aliases": []
    },
    "Jacksii": {
      "id": "jacksii",
      "display": "Jacksii",
      "number": null,
      "aliases": []
    },
    "Percival": {
      "id": "percival",
      "display": "Percival",
      "number": null,
      "aliases": []
    },
    "Anxst": {
      "id": "anxst",
      "display": "Anxst",
      "number": null,
      "aliases": []
    },
    "GavBoi": {
      "id": "gavboi",
      "display": "GavBoi",
      "number": null,
      "aliases": []
    },
    "Jam": {
      "id": "jam",
      "display": "Jam",
      "number": null,
      "aliases": []
    },
    "Jordan": {
      "id": "jordan",
      "display": "Jordan",
      "number": null,
      "aliases": []
    },
    "Lewis95": {
      "id": "lewis95",
      "display": "Lewis95",
      "number": null,
      "aliases": []
    },
    "Lil Majin": {
      "id": "lil-majin",
      "display": "Lil Majin",
      "number": null,
      "aliases": []
    },
    "MystiCarl": {
      "id": "mysticarl",
      "display": "MystiCarl",
      "number": null,
      "aliases": []
    },
    "Olus The Best": {
      "id": "olus-the-best",
      "display": "Olus The Best",
      "number": null,
      "aliases": []
    },
    "Reaper": {
      "id": "reaper",
      "display": "Reaper",
      "number": null,
      "aliases": []
    },
    "You Reds": {
      "id": "you-reds",
      "display": "You Reds",
      "number": null,
      "aliases": []
    }
  },
  "teams": {
    "Mercedes": {
      "id": "mercedes",
      "display": "Mercedes"
    },
    "Cadillac": {
      "id": "cadillac",
      "display": "Cadillac"
    },
    "Racing Bulls": {
      "id": "racing-bulls",
      "display": "Racing Bulls"
    },
    "Alpine": {
      "id": "alpine",
      "display": "Alpine"
    },
    "Red Bull": {
      "id": "red-bull",
      "display": "Red Bull"
    },
    "Williams": {
      "id": "williams",
      "display": "Williams"
    },
    "Ferrari": {
      "id": "ferrari",
      "display": "Ferrari"
    },
    "Aston Martin": {
      "id": "aston-martin",
      "display": "Aston Martin"
    },
    "Audi": {
      "id": "audi",
      "display": "Audi"
    },
    "McLaren": {
      "id": "mclaren",
      "display": "McLaren"
    },
    "Haas": {
      "id": "haas",
      "display": "Haas"
    },
    "Kick Sauber": {
      "id": "kick-sauber",
      "display": "Kick Sauber"
    }
  },
  "events": {
    "China": {
      "grandPrix": "China Grand Prix",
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
