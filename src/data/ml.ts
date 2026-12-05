// Malayalam pages (Phase 4, task 4.5) — built ONLY when the `malayalam` switch is ON (src/data/flags.ts; test build:
// TEST_SWITCHES=malayalam → dist-switches/). EVERY Malayalam string here is copied word for word from demo v16
// (design-source/demo-v16/index.html, the `<span class="m">` next to its English `<span class="e">`) by
// a script — nothing is machine-translated, nothing is written by us. `en` is the demo's English line: it is shown
// NOWHERE on a /ml/ page (never Malayalam and English in one visible state); it is here so a reviewer and the tests can
// see that the English sentence is already on the English site (no new claim) and which line the Malayalam belongs to.
// Left out of /ml/ pages (so they never show English or an invented number): prices, the patient count, doctor names,
// GLP-1, the chat examples, the FAQ, clinic cards (the demo's clinic data has no full Malayalam), and the legal pages
// (the demo has no Malayalam for them). A native reader must read every page before go-live: nativeReaderSignedOff.
export interface MlText { en: string; ml: string }
export interface MlItem { h?: MlText; p?: MlText }
export interface MlSection { id: string; h2?: MlText; lead?: MlText; items?: MlItem[]; fine?: MlText }
export interface MlPage {
  /** /ml/<slug>.html ("index" = /ml/index.html) */
  slug: string;
  /** the English page this one pairs with */
  enPath: string;
  h1: MlText;
  lead?: MlText;
  trust?: MlText[];
  sections: MlSection[];
  /** a native Malayalam reader read this page and signed it off (Jithin names the reader) */
  nativeReaderSignedOff: boolean;
}

const data = {
  "pages": [
    {
      "slug": "index",
      "enPath": "/",
      "h1": {
        "en": "Diabetes, BP and weight, cared for together.",
        "ml": "പ്രമേഹം, BP, ഭാരം — എല്ലാം ഒരുമിച്ച് പരിചരിക്കാം."
      },
      "trust": [
        {
          "en": "Doctor-led",
          "ml": "ഡോക്ടർ നയിക്കുന്നത്"
        },
        {
          "en": "Evidence-based modern medicine",
          "ml": "തെളിവ് അടിസ്ഥാനമാക്കിയ ആധുനിക വൈദ്യം"
        }
      ],
      "sections": [
        {
          "id": "clinics",
          "h2": {
            "en": "Find your nearest clinic",
            "ml": "അടുത്തുള്ള ക്ലിനിക്ക് കണ്ടെത്തൂ"
          },
          "lead": {
            "en": "A SugarCARE clinic is close to home. Call, WhatsApp or get directions — our team books the visit for you.",
            "ml": "SugarCARE ക്ലിനിക്ക് നിങ്ങളുടെ അടുത്തുണ്ട്. വിളിക്കാം, WhatsApp ചെയ്യാം, വഴി നോക്കാം — ഞങ്ങളുടെ ടീം ബുക്ക് ചെയ്യും."
          }
        },
        {
          "id": "treat",
          "h2": {
            "en": "Diabetes is rarely just about sugar.",
            "ml": "പ്രമേഹം ഷുഗർ മാത്രമല്ല."
          },
          "lead": {
            "en": "High sugar, BP, cholesterol and extra weight feed each other and, over time, strain the heart and kidneys. Doctors call this cardio-kidney-metabolic (CKM) health. So one team checks and treats them together — and catches problems early, when they are easiest to manage.",
            "ml": "ഉയർന്ന ഷുഗർ, BP, കൊളസ്ട്രോൾ, അമിതഭാരം — ഇവ പരസ്പരം കൂട്ടുകയും കാലക്രമേണ ഹൃദയത്തെയും കിഡ്നിയെയും ബാധിക്കുകയും ചെയ്യും. ഡോക്ടർമാർ ഇതിനെ കാർഡിയോ-കിഡ്നി-മെറ്റബോളിക് (CKM) ആരോഗ്യം എന്ന് വിളിക്കുന്നു. അതുകൊണ്ട് ഒരു ടീം ഇവയെല്ലാം ഒരുമിച്ച് പരിശോധിച്ച് ചികിത്സിക്കുന്നു — പ്രശ്നങ്ങൾ നേരത്തെ, നിയന്ത്രിക്കാൻ എളുപ്പമുള്ളപ്പോൾ തന്നെ കണ്ടെത്തുന്നു."
          },
          "items": [
            {
              "h": {
                "en": "Diabetes and prediabetes",
                "ml": "പ്രമേഹവും പ്രീ-ഡയബറ്റിസും"
              },
              "p": {
                "en": "From early warning signs to long-standing diabetes.",
                "ml": "ആദ്യ സൂചനകൾ മുതൽ വർഷങ്ങളായുള്ള പ്രമേഹം വരെ."
              }
            },
            {
              "h": {
                "en": "High BP",
                "ml": "ഉയർന്ന BP"
              },
              "p": {
                "en": "Checked at every visit and treated with your sugar plan.",
                "ml": "എല്ലാ സന്ദർശനത്തിലും പരിശോധന, ഷുഗർ പ്ലാനിനൊപ്പം ചികിത്സ."
              }
            },
            {
              "h": {
                "en": "Cholesterol",
                "ml": "കൊളസ്ട്രോൾ"
              },
              "p": {
                "en": "Lipid tests and treatment to protect your heart.",
                "ml": "ഹൃദയം സംരക്ഷിക്കാൻ ലിപിഡ് ടെസ്റ്റും ചികിത്സയും."
              }
            },
            {
              "h": {
                "en": "Weight",
                "ml": "ഭാരം"
              },
              "p": {
                "en": "Doctor-led weight care, not a diet chart.",
                "ml": "ഡയറ്റ് ചാർട്ട് അല്ല, ഡോക്ടർ നയിക്കുന്ന ഭാര പരിചരണം."
              }
            },
            {
              "h": {
                "en": "Fatty liver",
                "ml": "ഫാറ്റി ലിവർ"
              },
              "p": {
                "en": "Often found with diabetes and extra weight; watched with simple tests.",
                "ml": "പ്രമേഹത്തോടും അമിതഭാരത്തോടും ഒപ്പം കാണാറുണ്ട്; ലളിതമായ ടെസ്റ്റുകളിലൂടെ ശ്രദ്ധിക്കുന്നു."
              }
            },
            {
              "h": {
                "en": "Kidney health",
                "ml": "കിഡ്നി ആരോഗ്യം"
              },
              "p": {
                "en": "Urine and blood tests that catch kidney changes early.",
                "ml": "കിഡ്നിയിലെ മാറ്റങ്ങൾ നേരത്തെ കണ്ടെത്താൻ മൂത്ര, രക്ത ടെസ്റ്റുകൾ."
              }
            },
            {
              "h": {
                "en": "Thyroid",
                "ml": "തൈറോയ്ഡ്"
              },
              "p": {
                "en": "Tested and treated alongside your other conditions.",
                "ml": "മറ്റ് അസുഖങ്ങൾക്കൊപ്പം പരിശോധനയും ചികിത്സയും."
              }
            },
            {
              "h": {
                "en": "PCOS",
                "ml": "PCOS"
              },
              "p": {
                "en": "Hormone, sugar and weight care for women with PCOS.",
                "ml": "PCOS ഉള്ള സ്ത്രീകൾക്ക് ഹോർമോൺ, ഷുഗർ, ഭാര പരിചരണം."
              }
            }
          ],
          "fine": {
            "en": "If you need a specialist, your doctor refers you and keeps your plan in one place.",
            "ml": "സ്പെഷ്യലിസ്റ്റിനെ കാണേണ്ടി വന്നാൽ ഡോക്ടർ റഫർ ചെയ്യും; നിങ്ങളുടെ പ്ലാൻ ഒരിടത്ത് തന്നെ."
          }
        },
        {
          "id": "check",
          "h2": {
            "en": "Test first. Know where you stand.",
            "ml": "ആദ്യം ടെസ്റ്റ്. നിങ്ങളുടെ അവസ്ഥ അറിയൂ."
          },
          "lead": {
            "en": "One check shows how your sugar, heart, liver, kidneys, nerves and leg blood flow are doing — explained by a doctor. Then you decide what is next.",
            "ml": "നിങ്ങളുടെ ഷുഗർ, ഹൃദയം, ലിവർ, കിഡ്നി, ഞരമ്പുകൾ, കാലിലെ രക്തയോട്ടം — ഇവ എങ്ങനെയെന്ന് ഒരൊറ്റ പരിശോധനയിൽ അറിയാം; ഡോക്ടർ വിശദീകരിക്കും. പിന്നെ എന്ത് ചെയ്യണമെന്ന് നിങ്ങൾ തീരുമാനിക്കൂ."
          }
        },
        {
          "id": "care",
          "h2": {
            "en": "Not one visit. Care that continues.",
            "ml": "ഒരു സന്ദർശനം മാത്രമല്ല. തുടരുന്ന പരിചരണം."
          },
          "lead": {
            "en": "In many towns, care is one visit and a prescription. With SugarCARE, the same team stays with you between visits too.",
            "ml": "പല സ്ഥലങ്ങളിലും പരിചരണം ഒരു സന്ദർശനവും ഒരു കുറിപ്പടിയും മാത്രം. SugarCARE-ൽ സന്ദർശനങ്ങൾക്കിടയിലും ഒരേ ടീം നിങ്ങളോടൊപ്പം."
          },
          "items": [
            {
              "h": {
                "en": "First visit",
                "ml": "ആദ്യ സന്ദർശനം"
              },
              "p": {
                "en": "A full check by your doctor, tests to find out what is going on, and a plan made for you.",
                "ml": "ഡോക്ടറുടെ പൂർണ്ണ പരിശോധന, പ്രശ്നം കണ്ടെത്താൻ ടെസ്റ്റുകൾ, നിങ്ങൾക്കായി ഒരു പ്ലാൻ."
              }
            },
            {
              "h": {
                "en": "Your plan starts",
                "ml": "പ്ലാൻ തുടങ്ങുന്നു"
              },
              "p": {
                "en": "Your dietitian builds a food plan around Kerala meals. Your coordinator checks in on WhatsApp.",
                "ml": "കേരള ഭക്ഷണത്തെ ചുറ്റിപ്പറ്റി ഡയറ്റീഷ്യൻ ഭക്ഷണ പ്ലാൻ തയ്യാറാക്കും. കോർഡിനേറ്റർ WhatsApp-ൽ വിവരം തിരക്കും."
              }
            },
            {
              "h": {
                "en": "Between visits",
                "ml": "സന്ദർശനങ്ങൾക്കിടയിൽ"
              },
              "p": {
                "en": "Readings and meal photos on WhatsApp, follow-up visits, and medicines delivered before they run out.",
                "ml": "റീഡിംഗുകളും ഭക്ഷണ ഫോട്ടോകളും WhatsApp-ൽ, ഫോളോ-അപ്പ് സന്ദർശനങ്ങൾ, മരുന്ന് തീരുന്നതിന് മുമ്പ് വീട്ടിലെത്തിക്കൽ."
              }
            },
            {
              "h": {
                "en": "Every 3 months",
                "ml": "ഓരോ 3 മാസവും"
              },
              "p": {
                "en": "Repeat tests and complication checks. Your doctor adjusts the plan.",
                "ml": "വീണ്ടും ടെസ്റ്റുകളും സങ്കീർണ്ണതാ പരിശോധനകളും. ഡോക്ടർ പ്ലാൻ ക്രമീകരിക്കും."
              }
            }
          ]
        },
        {
          "id": "tests",
          "h2": {
            "en": "Tests, treatment and medicines — all in one place.",
            "ml": "ടെസ്റ്റ്, ചികിത്സ, മരുന്ന് — എല്ലാം ഒരിടത്ത്."
          },
          "lead": {
            "en": "No running between a lab, a pharmacy and different clinics. We find out what is going on, treat it, and watch for complications early.",
            "ml": "ലാബ്, ഫാർമസി, പല ക്ലിനിക്കുകൾ — ഇവയ്ക്കിടയിൽ ഓടേണ്ടതില്ല. പ്രശ്നം കണ്ടെത്തി, ചികിത്സിച്ച്, സങ്കീർണ്ണതകൾ നേരത്തെ ശ്രദ്ധിക്കുന്നു."
          },
          "items": [
            {
              "h": {
                "en": "Tests to find out",
                "ml": "കണ്ടെത്താനുള്ള ടെസ്റ്റുകൾ"
              },
              "p": {
                "en": "HbA1c, sugar, cholesterol, thyroid, kidney and liver tests — so we know exactly what we are treating.",
                "ml": "HbA1c, ഷുഗർ, കൊളസ്ട്രോൾ, തൈറോയ്ഡ്, കിഡ്നി, ലിവർ ടെസ്റ്റുകൾ — എന്താണ് ചികിത്സിക്കുന്നത് എന്ന് കൃത്യമായി അറിയാൻ."
              }
            },
            {
              "h": {
                "en": "Complications checked early",
                "ml": "സങ്കീർണ്ണതകൾ നേരത്തെ"
              },
              "p": {
                "en": "Regular checks of kidneys, feet, nerves, eyes and heart, and problems treated in your plan.",
                "ml": "കിഡ്നി, കാൽ, ഞരമ്പുകൾ, കണ്ണ്, ഹൃദയം — പതിവ് പരിശോധന; പ്രശ്നങ്ങൾ പ്ലാനിൽ തന്നെ ചികിത്സിക്കും."
              }
            },
            {
              "h": {
                "en": "Samples picked up from home",
                "ml": "സാമ്പിൾ വീട്ടിൽ നിന്ന്"
              },
              "p": {
                "en": "Our team collects your blood sample at home. Results come to you on WhatsApp.",
                "ml": "ഞങ്ങളുടെ ടീം വീട്ടിൽ വന്ന് രക്ത സാമ്പിൾ എടുക്കും. റിസൾട്ട് WhatsApp-ൽ ലഭിക്കും."
              }
            },
            {
              "h": {
                "en": "Medicines delivered home",
                "ml": "മരുന്ന് വീട്ടിലെത്തും"
              },
              "p": {
                "en": "Your prescribed medicines from our licensed pharmacy, delivered before they run out.",
                "ml": "ഞങ്ങളുടെ ലൈസൻസുള്ള ഫാർമസിയിൽ നിന്ന് കുറിപ്പടി മരുന്നുകൾ, തീരുന്നതിന് മുമ്പ് വീട്ടിലെത്തും."
              }
            }
          ]
        },
        {
          "id": "plans",
          "h2": {
            "en": "Simple monthly programmes",
            "ml": "ലളിതമായ മാസ പ്രോഗ്രാമുകൾ"
          },
          "lead": {
            "en": "No contract. Cancel any month. Pay at the clinic.",
            "ml": "കരാർ ഇല്ല. ഏത് മാസവും നിർത്താം. ക്ലിനിക്കിൽ പണമടയ്ക്കാം."
          }
        }
      ]
    },
    {
      "slug": "metabolic-check",
      "enPath": "/metabolic-check.html",
      "h1": {
        "en": "Metabolic Health Check",
        "ml": "മെറ്റബോളിക് ഹെൽത്ത് ചെക്ക്"
      },
      "sections": [
        {
          "id": "how",
          "h2": {
            "en": "How it works",
            "ml": "എങ്ങനെ"
          },
          "items": [
            {
              "h": {
                "en": "Book on WhatsApp",
                "ml": "WhatsApp-ൽ ബുക്ക് ചെയ്യൂ"
              },
              "p": {
                "en": "Tap the button. Our team confirms a day and time with you.",
                "ml": "ബട്ടൺ തൊടൂ. ഞങ്ങളുടെ ടീം ദിവസവും സമയവും ഉറപ്പിക്കും."
              }
            },
            {
              "h": {
                "en": "Give your samples",
                "ml": "സാമ്പിൾ നൽകൂ"
              },
              "p": {
                "en": "Blood and urine, at home or at the clinic. Come fasting for 8–10 hours — water is fine.",
                "ml": "രക്തവും മൂത്രവും, വീട്ടിലോ ക്ലിനിക്കിലോ. 8–10 മണിക്കൂർ ഭക്ഷണം കഴിക്കാതെ — വെള്ളം കുടിക്കാം."
              }
            },
            {
              "h": {
                "en": "Clinic visit",
                "ml": "ക്ലിനിക്ക് സന്ദർശനം"
              },
              "p": {
                "en": "ABI and nerve checks, then your doctor goes through every result with you.",
                "ml": "ABI, ഞരമ്പ് പരിശോധനകൾ; പിന്നെ ഡോക്ടർ ഓരോ ഫലവും നിങ്ങളോടൊപ്പം പരിശോധിക്കും."
              }
            },
            {
              "h": {
                "en": "You decide",
                "ml": "നിങ്ങൾ തീരുമാനിക്കൂ"
              },
              "p": {
                "en": "Get a clear picture and a suggested next step. There is no obligation to join a programme.",
                "ml": "വ്യക്തമായ ചിത്രവും അടുത്ത ഘട്ടത്തിനുള്ള നിർദ്ദേശവും. പ്രോഗ്രാമിൽ ചേരണമെന്ന് നിർബന്ധമില്ല."
              }
            }
          ]
        }
      ]
    },
    {
      "slug": "our-story",
      "enPath": "/our-story.html",
      "h1": {
        "en": "Good diabetes care shouldn't depend on which town you live in.",
        "ml": "നല്ല പ്രമേഹ പരിചരണം നിങ്ങൾ താമസിക്കുന്ന സ്ഥലത്തെ ആശ്രയിക്കരുത്."
      },
      "lead": {
        "en": "Kerala's diabetes rate is about twice India's average. In tier-2 and tier-3 towns, care is usually a single visit, then silence until something goes wrong. SugarCARE was built to stay with people — in their own town, with a doctor, a coordinator and a plan.",
        "ml": "കേരളത്തിലെ പ്രമേഹ നിരക്ക് ഇന്ത്യൻ ശരാശരിയുടെ ഏകദേശം ഇരട്ടി. ചെറിയ പട്ടണങ്ങളിൽ ഒരു സന്ദർശനം, പിന്നെ എന്തെങ്കിലും പ്രശ്നം വരുന്നതുവരെ നിശ്ശബ്ദത. ആളുകളോടൊപ്പം നിൽക്കാനാണ് SugarCARE — അവരുടെ നാട്ടിൽ, ഡോക്ടറും കോർഡിനേറ്ററും പ്ലാനുമായി."
      },
      "sections": [
        {
          "id": "how",
          "items": [
            {
              "p": {
                "en": "Our clinics run inside trusted local hospitals, so we reach new towns without new buildings.",
                "ml": "വിശ്വസ്ത ആശുപത്രികൾക്കുള്ളിൽ ഞങ്ങളുടെ ക്ലിനിക്കുകൾ — പുതിയ കെട്ടിടങ്ങളില്ലാതെ പുതിയ പട്ടണങ്ങളിലേക്ക്."
              }
            },
            {
              "h": {
                "en": "Care between visits",
                "ml": "സന്ദർശനങ്ങൾക്കിടയിലെ പരിചരണം"
              },
              "p": {
                "en": "A coordinator on WhatsApp keeps every patient on track week to week.",
                "ml": "WhatsApp-ലെ കോർഡിനേറ്റർ ഓരോ ആഴ്ചയും ഓരോ രോഗിയെയും ട്രാക്കിൽ നിർത്തുന്നു."
              }
            },
            {
              "p": {
                "en": "Our own care platform: records, prescriptions, labs, reminders and the WhatsApp care desk in one place.",
                "ml": "ഞങ്ങളുടെ സ്വന്തം കെയർ പ്ലാറ്റ്‌ഫോം: റെക്കോർഡുകൾ, കുറിപ്പടികൾ, ലാബ്, ഓർമ്മപ്പെടുത്തലുകൾ, WhatsApp കെയർ ഡെസ്ക്."
              }
            }
          ]
        },
        {
          "id": "backers",
          "h2": {
            "en": "Backed by",
            "ml": "ഞങ്ങളുടെ പിന്തുണക്കാർ"
          },
          "lead": {
            "en": "People and partners who believe small-town Kerala deserves better diabetes care.",
            "ml": "ചെറിയ പട്ടണങ്ങളിലും മികച്ച പ്രമേഹ പരിചരണം വേണമെന്ന് വിശ്വസിക്കുന്നവർ."
          }
        }
      ]
    }
  ],
  "chrome": {
    "nav": {
      "What we treat": {
        "en": "What we treat",
        "ml": "ചികിത്സകൾ"
      },
      "Weight care": {
        "en": "Weight care",
        "ml": "ഭാര പരിചരണം"
      },
      "Programmes": {
        "en": "Programmes",
        "ml": "പ്രോഗ്രാമുകൾ"
      },
      "Clinics": {
        "en": "Clinics",
        "ml": "ക്ലിനിക്കുകൾ"
      },
      "Book a visit": {
        "en": "Book a visit",
        "ml": "ബുക്ക് ചെയ്യൂ"
      },
      "Call": {
        "en": "Call",
        "ml": "വിളിക്കൂ"
      }
    },
    "foot": {
      "Doctor-led diabetes and metabolic care in your own town.": {
        "en": "Doctor-led diabetes and metabolic care in your own town.",
        "ml": "നിങ്ങളുടെ നാട്ടിൽ ഡോക്ടർ നയിക്കുന്ന പ്രമേഹ-മെറ്റബോളിക് പരിചരണം."
      },
      "Care": {
        "en": "Care",
        "ml": "പരിചരണം"
      },
      "Our doctors": {
        "en": "Our doctors",
        "ml": "ഡോക്ടർമാർ"
      },
      "Our dietitians": {
        "en": "Our dietitians",
        "ml": "ഞങ്ങളുടെ ഡയറ്റീഷ്യൻമാർ"
      },
      "Pricing": {
        "en": "Pricing",
        "ml": "നിരക്കുകൾ"
      },
      "Company": {
        "en": "Company",
        "ml": "കമ്പനി"
      },
      "About us": {
        "en": "About us",
        "ml": "ഞങ്ങളെക്കുറിച്ച്"
      },
      "Our story": {
        "en": "Our story",
        "ml": "ഞങ്ങളുടെ കഥ"
      },
      "Contact us": {
        "en": "Contact us",
        "ml": "ബന്ധപ്പെടുക"
      },
      "Grievance officer": {
        "en": "Grievance officer",
        "ml": "പരാതി ഓഫീസർ"
      },
      "Metabolic Health Check": {
        "en": "Metabolic Health Check",
        "ml": "മെറ്റബോളിക് ഹെൽത്ത് ചെക്ക്"
      },
      "What we treat": {
        "en": "What we treat",
        "ml": "ചികിത്സകൾ"
      },
      "Weight care": {
        "en": "Weight care",
        "ml": "ഭാര പരിചരണം"
      },
      "Programmes": {
        "en": "Programmes",
        "ml": "പ്രോഗ്രാമുകൾ"
      },
      "Clinics": {
        "en": "Clinics",
        "ml": "ക്ലിനിക്കുകൾ"
      },
      "In the news": {
        "en": "In the news",
        "ml": "വാർത്തകളിൽ"
      }
    },
    "wa": {
      "en": "Chat on WhatsApp",
      "ml": "WhatsApp-ൽ ചാറ്റ് ചെയ്യൂ"
    }
  }
} as const;

export const mlPages: MlPage[] = (data.pages as unknown as Omit<MlPage, 'nativeReaderSignedOff'>[]).map((p) => ({ ...p, nativeReaderSignedOff: false }));
export const mlChrome = data.chrome as unknown as {
  nav: Record<'What we treat' | 'Weight care' | 'Programmes' | 'Clinics' | 'Book a visit' | 'Call', MlText>;
  foot: Record<string, MlText>;
  wa: MlText;
};
export const mlPage = (slug: string): MlPage => {
  const p = mlPages.find((x) => x.slug === slug);
  if (!p) throw new Error(`Malayalam page "${slug}" is missing from src/data/ml.ts`);
  return p;
};
/** where a /ml/ page is built: the home is /ml.html (this site's pages are name.html), the others /ml/<slug>.html */
export const mlAddress = (slug: string) => (slug === 'index' ? '/ml.html' : `/ml/${slug}.html`);

/** the Malayalam address of an English page, if the demo gave us enough Malayalam to build one */
export const mlPathFor = (enPath: string): string | null => {
  const p = mlPages.find((x) => x.enPath === enPath);
  return p ? mlAddress(p.slug) : null;
};
