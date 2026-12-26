"use strict";

// How the numbers on a business card are read, sorted and written out.
//
// A card can print any mix of mobiles, landlines, WhatsApp numbers, toll-free
// and fax numbers, for one person or several, often in shorthand
// ("2605 3326/7" is two lines). What kind of number each one is gets decided
// from its digits first and only then from the label printed beside it, so a
// landline is never filed as a mobile because it happened to be the only
// number on the card, and a mobile is never left in the office column.
//
// Rules this module keeps, all of which came from clients' spreadsheets:
//   - a country code is only ever added to a number that is a real mobile or a
//     landline with its area code; "91" in front of an 8-digit local landline
//     makes a 10-digit number starting with 9 that looks exactly like a
//     stranger's mobile;
//   - landlines and toll-free numbers go to the office list, never to the
//     mobile or WhatsApp columns;
//   - shorthand is expanded ("08025537762 / 63" is 08025537762 and
//     08025537763), and a fragment that cannot be expanded is dropped rather
//     than shown as a number;
//   - mobiles are written twice: the way Indians write them (9824130007) and
//     in international form (+919824130007), for any country.
//
// Nothing here changes a saved record. Exports and the contact view work
// through phoneBookFor(), so contacts saved before these rules read correctly
// too.

const { parsePhoneNumberFromString, getCountries, getCountryCallingCode } = require("libphonenumber-js/max");

const COUNTRIES = new Set(getCountries());

const regionNames = (() => {
  try { return new Intl.DisplayNames(["en"], { type: "region" }); } catch { return null; }
})();

function countryName(iso) {
  if (!iso) return "";
  try { return (regionNames && regionNames.of(iso)) || ""; } catch { return ""; }
}

function callingCode(iso) {
  try { return iso && COUNTRIES.has(iso) ? `+${getCountryCallingCode(iso)}` : ""; } catch { return ""; }
}

const tidy = (value) => String(value || "").toLowerCase().normalize("NFKD").replace(/[^a-z]/g, "");

// Every country's English name, plus the short forms cards and people use.
const COUNTRY_BY_NAME = (() => {
  const map = new Map();
  for (const iso of COUNTRIES) {
    const name = countryName(iso);
    if (name) map.set(tidy(name), iso);
  }
  const aliases = {
    IN: ["india", "bharat", "hindustan", "republicofindia"],
    AE: ["uae", "unitedarabemirates", "emirates", "dubaiuae"],
    US: ["usa", "us", "unitedstates", "unitedstatesofamerica", "america"],
    GB: ["uk", "unitedkingdom", "england", "britain", "greatbritain", "scotland", "wales"],
    SA: ["ksa", "saudi", "saudiarabia", "kingdomofsaudiarabia"],
    HK: ["hongkong", "hongkongsar"],
    KR: ["korea", "southkorea"],
    NL: ["holland", "netherlands"],
    CN: ["china", "prc"],
    RU: ["russia"],
    TR: ["turkey", "turkiye"],
    CZ: ["czechia", "czechrepublic"],
    MM: ["myanmar", "burma"],
    LK: ["srilanka", "ceylon"]
  };
  for (const [iso, names] of Object.entries(aliases)) for (const name of names) map.set(name, iso);
  return map;
})();

// Places outside India that turn up on cards without the country printed. The
// Indian ones come from the caller, which already knows every Indian state and
// most cities.
const PLACE_COUNTRY = (() => {
  const places = {
    AE: ["dubai", "abudhabi", "sharjah", "ajman", "rasalkhaimah", "fujairah", "alain", "deira", "jebelali", "ummalquwain"],
    SA: ["riyadh", "jeddah", "dammam", "mecca", "makkah", "medina", "khobar", "alkhobar"],
    QA: ["doha"], OM: ["muscat", "salalah"], KW: ["kuwaitcity", "kuwait"], BH: ["manama"],
    SG: ["singapore"], HK: ["kowloon", "hongkong", "tsimshatsui"], TH: ["bangkok", "chanthaburi"],
    MY: ["kualalumpur", "penang", "johorbahru"], LK: ["colombo", "kandy"], NP: ["kathmandu", "lalitpur", "pokhara"],
    BD: ["dhaka", "chittagong"], PK: ["karachi", "lahore", "islamabad"],
    GB: ["london", "birmingham", "manchester", "leicester", "hattongarden"],
    US: ["newyork", "newyorkcity", "manhattan", "losangeles", "chicago", "sanfrancisco", "houston", "newjersey", "miami", "dallas"],
    CA: ["toronto", "vancouver", "montreal"], AU: ["sydney", "melbourne", "perth", "brisbane"],
    BE: ["antwerp", "antwerpen", "brussels"], CH: ["geneva", "zurich", "basel"], IL: ["ramatgan", "telaviv"],
    IT: ["milan", "milano", "vicenza", "arezzo", "valenza", "rome", "roma"], FR: ["paris"],
    DE: ["frankfurt", "pforzheim", "munich", "berlin", "idaroberstein"], TR: ["istanbul"],
    ZA: ["johannesburg", "capetown"], CN: ["shenzhen", "guangzhou", "shanghai", "beijing", "panyu"],
    JP: ["tokyo", "osaka"], KE: ["nairobi"], TZ: ["daressalaam"], RU: ["moscow"]
  };
  const map = new Map();
  for (const [iso, names] of Object.entries(places)) for (const name of names) map.set(name, iso);
  return map;
})();

// The contact's country, from the most direct evidence first: the country
// printed on the card, then its state, then its city, then an Indian PIN code.
// `indianPlace(state, city)` is the caller's own check for an Indian state or
// city. Returns an ISO code, or "" when nothing on the card says.
function resolveCountryIso(contact = {}, indianPlace = () => false) {
  const country = String(contact.country || "").trim();
  if (country) {
    if (/^[A-Za-z]{2}$/.test(country) && COUNTRIES.has(country.toUpperCase())) return country.toUpperCase();
    const byName = COUNTRY_BY_NAME.get(tidy(country)) || PLACE_COUNTRY.get(tidy(country));
    if (byName) return byName;
  }
  const state = String(contact.state || "").trim();
  if (state) {
    if (indianPlace(state, "")) return "IN";
    const byState = PLACE_COUNTRY.get(tidy(state)) || COUNTRY_BY_NAME.get(tidy(state));
    if (byState) return byState;
  }
  const city = String(contact.city || "").trim();
  if (city) {
    if (indianPlace("", city)) return "IN";
    const byCity = PLACE_COUNTRY.get(tidy(city));
    if (byCity) return byCity;
  }
  if (/^[1-9]\d{2}\s?\d{3}$/.test(String(contact.postalCode || "").trim())) return "IN";
  return "";
}

// Numbers printed together: "98241 30007 / 98250 12345", "22221928, 22273184",
// one per line, or joined with "or" / "&".
function splitPhoneText(value) {
  if (Array.isArray(value)) return value.flatMap(splitPhoneText);
  return String(value || "")
    .split(/\s*(?:\/|\||;|,|\\|\r?\n|\bor\b|&|\band\b)\s*/i)
    .map((part) => part.trim())
    .filter(Boolean)
    .flatMap(splitRunTogether);
}

// Two mobiles printed side by side with only spaces between them read as one
// 20-digit number; split them back apart.
function splitRunTogether(piece) {
  if (/^\s*\+/.test(piece)) return [piece];
  const digits = piece.replace(/\D/g, "");
  const pair = /^(0?[6-9]\d{9})(0?[6-9]\d{9})$/.exec(digits);
  return digits.length >= 20 && pair ? [pair[1], pair[2]] : [piece];
}

const EXTENSION_RE = /\s*\b(?:ext|extn|extension|x)\b\.?\s*[:\-]?\s*(\d{1,6})\s*$/i;

// Printed shorthand for consecutive lines: "2605 3326/7", "08025537762 / 63 /
// 41680772 / 73 / 75 / 77". A short piece replaces the last digits of the full
// number before it. An extension ("Ext 204") is kept with its number. A short
// piece with nothing before it to complete is dropped: it is not a number.
function expandShorthand(pieces) {
  const out = [];
  let base = "";
  let basePlus = false;
  for (const piece of pieces) {
    const text = String(piece || "").trim();
    if (!text) continue;
    const ext = /^\s*(?:ext|extn|extension|x)\b\.?\s*[:\-]?\s*(\d{1,6})\s*$/i.exec(text);
    if (ext) {
      if (out.length && !EXTENSION_RE.test(out[out.length - 1])) out[out.length - 1] += ` ext ${ext[1]}`;
      continue;
    }
    const digits = text.replace(EXTENSION_RE, "").replace(/\D/g, "");
    if (!digits) continue;
    if (digits.length < 5) {
      if (base && digits.length < base.length) out.push(`${basePlus ? "+" : ""}${base.slice(0, base.length - digits.length)}${digits}`);
      continue;
    }
    out.push(text);
    base = digits.replace(/^00/, "");
    basePlus = /^\s*\+/.test(text) || /^00/.test(digits);
  }
  return out;
}

// What one number is. `kind` is:
//   mobile    - a mobile number;
//   either    - the numbering plan cannot tell (the US, Canada...), so where it
//               was printed decides;
//   landline  - a fixed line, with or without its area code;
//   tollfree  - 1800 / 1860 and the like;
//   unknown   - not a valid number anywhere (a misread digit, a cut-off card).
// `national` is the number as written inside its own country (9824130007,
// 02226118565, 0555805118); `international` is E.164 (+919824130007), blank
// when it cannot be formed honestly, as for a local landline without its area
// code. `whatsapp` is the international digits, set only for a mobile.
function classifyNumber(raw, defaultIso = "") {
  let text = String(raw || "").trim();
  if (!text) return null;
  let extension = "";
  const ext = EXTENSION_RE.exec(text);
  if (ext && text.slice(0, ext.index).replace(/\D/g, "").length >= 6) {
    extension = ext[1];
    text = text.slice(0, ext.index);
  }
  const digits = text.replace(/\D/g, "");
  if (!digits) return null;

  const make = (kind, { iso = "", national = digits, international = "" } = {}) => ({
    raw: String(raw).trim(),
    digits,
    kind,
    iso,
    dialCode: callingCode(iso),
    national,
    international,
    extension,
    whatsapp: (kind === "mobile" || kind === "either") && international ? international.replace(/\D/g, "") : ""
  });
  const fromParsed = (parsed) => {
    const type = parsed.getType();
    const kind = type === "MOBILE" ? "mobile"
      : (type === "FIXED_LINE_OR_MOBILE" || type === "PERSONAL_NUMBER") ? "either"
      : type === "TOLL_FREE" ? "tollfree"
      : "landline";
    const iso = parsed.country || "";
    let national = parsed.formatNational().replace(/\D/g, "");
    if (iso === "IN") national = kind === "mobile" ? parsed.nationalNumber : `0${parsed.nationalNumber}`;
    if (kind === "tollfree") national = parsed.nationalNumber;
    return make(kind, { iso, national, international: parsed.number });
  };

  const explicit = /^\s*\+/.test(text) || /^00[1-9]/.test(digits);
  if (explicit) {
    const e164 = `+${digits.replace(/^00/, "")}`;
    const parsed = parsePhoneNumberFromString(e164);
    if (parsed && parsed.isValid()) return fromParsed(parsed);
    return make("unknown", { iso: (parsed && parsed.country) || "", national: digits.replace(/^00/, ""), international: e164.length >= 9 ? e164 : "" });
  }

  const iso = COUNTRIES.has(defaultIso) ? defaultIso : "";
  if (!iso || iso === "IN") {
    const indian = classifyIndian(digits, make, fromParsed);
    if (indian) return indian;
  }
  if (iso && iso !== "IN") {
    const parsed = parsePhoneNumberFromString(digits, iso);
    if (parsed && parsed.isValid()) return fromParsed(parsed);
  }
  // Printed with its country code but no plus: "971555805118". Only trusted
  // when long enough that it cannot be a local number.
  if (digits.length >= 11) {
    const parsed = parsePhoneNumberFromString(`+${digits}`);
    if (parsed && parsed.isValid() && (!iso || parsed.country === iso || iso === "IN")) return fromParsed(parsed);
  }
  return make("unknown", { iso: "" });
}

// Indian numbering, which is where nearly every card comes from. Mobile or
// landline is decided by the numbering plan's own ranges, because some city
// codes begin like mobiles do: Bengaluru's 080 2559 4680 is ten digits
// starting with 8, and only the allocated ranges tell it from a mobile. Two
// cases are handled here because they caused the trouble: a local landline
// printed without its area code stays as printed and never gets a country
// code, and a toll-free number stays domestic.
function classifyIndian(digits, make, fromParsed) {
  if (/^0?(1800|1860)\d{6,7}$/.test(digits)) return make("tollfree", { iso: "IN", national: digits.replace(/^0(?=18)/, "") });
  let ten = "";
  if (/^91\d{10}$/.test(digits)) ten = digits.slice(2);
  else if (/^0\d{10}$/.test(digits)) ten = digits.slice(1);
  else if (/^\d{10}$/.test(digits)) ten = digits;
  if (ten) {
    const parsed = parsePhoneNumberFromString(ten, "IN");
    if (parsed && parsed.isValid()) return fromParsed(parsed);
    // Ten digits the plan does not recognise. One starting 1-5 is still an
    // area code and a number (a smaller exchange); one starting 6-9 is a
    // mobile with a misread digit, which nobody should be sent to.
    if (/^[1-5]/.test(ten)) return make("landline", { iso: "IN", national: `0${ten}`, international: `+91${ten}` });
    return null;
  }
  if (/^\d{6,8}$/.test(digits)) return make("landline", { iso: "", national: digits });
  return null;
}

// The last ten digits identify a number however it was written.
const numberKey = (entry) => String((entry && (entry.international || entry.digits)) || "").replace(/\D/g, "").slice(-10);

// A WhatsApp number saved before these rules was copied from the mobile
// field and given a country code, even when that field held a landline:
// "22457170" became "9122457170". Those are recognised by ending in a
// landline's own digits and are ignored.
function derivedFromLandline(whatsappDigits, landlines) {
  return landlines.some((entry) => {
    const own = String(entry.digits || "").replace(/^0+/, "");
    return own.length >= 6 && whatsappDigits.endsWith(own) && whatsappDigits.length - own.length <= 3;
  });
}

function labelFor(entry, printed) {
  const key = numberKey(entry);
  const match = (printed || []).find((item) => {
    const pieces = expandShorthand(splitPhoneText(item.number));
    return pieces.some((piece) => numberKey({ digits: piece.replace(/\D/g, "") }) === key);
  });
  return match ? [match.label, match.icon && match.icon !== "none" ? `${match.icon} icon` : ""].filter(Boolean).join(", ") : "";
}

function mobileView(entry, printed) {
  return {
    national: entry.national,
    international: entry.international,
    kind: entry.kind,
    country: entry.iso,
    countryName: countryName(entry.iso),
    dialCode: entry.dialCode,
    whatsapp: entry.whatsapp,
    label: labelFor(entry, printed)
  };
}

// An office number as Indians write it: no country code on an Indian number.
// A foreign one keeps its code, because without it nobody here can dial it.
function officeText(entry) {
  const domestic = entry.iso === "IN" && entry.kind === "either" ? `0${entry.national}` : entry.national;
  const base = entry.iso && entry.iso !== "IN" && entry.international ? entry.international : domestic;
  return entry.extension ? `${base} ext ${entry.extension}` : base;
}

// Every number on one contact, sorted. Reads only fields that exist on every
// contact, old or new, so a contact saved before these rules comes out right.
function phoneBookFor(contact = {}, { countryIso = "" } = {}) {
  const printed = Array.isArray(contact.printedPhones) ? contact.printedPhones : [];
  const seen = new Set();
  const mobiles = [];
  const office = [];
  const fax = [];
  const dropped = [];
  const take = (list, entry) => {
    const key = numberKey(entry);
    if (!key || seen.has(key)) return;
    seen.add(key);
    list.push(entry);
  };

  // Landlines found among the mobiles go after the printed office numbers, so
  // Office Number 1 is the one the card itself gave as the office line.
  const demoted = [];
  let lastDemotedPiece = "";
  const mobileText = [contact.mobileNumber, contact.secondaryName ? "" : contact.secondaryMobileNumber, contact.additionalMobileNumbers];
  for (const piece of expandShorthand(splitPhoneText(mobileText))) {
    const entry = classifyNumber(piece, countryIso);
    if (!entry) { if (/\d/.test(piece)) dropped.push(piece); continue; }
    if (entry.kind === "landline" || entry.kind === "tollfree") { take(demoted, entry); lastDemotedPiece = piece; }
    else if (entry.kind === "unknown" && entry.digits.length < 7) {
      if (entry.digits.length >= 5) { take(demoted, entry); lastDemotedPiece = piece; } else dropped.push(piece);
    } else take(mobiles, entry);
  }
  // Cards saved before these rules: "Tel.: 2605 3326/7" was split with
  // 26053326 in Mobile and the "7" left at the start of Office. That "7" is the
  // ending of the landline in Mobile, so it is read against it (26053327) and
  // that pair leads the office numbers, as it did on the card.
  const officePieces = splitPhoneText(contact.officeNumber);
  const continuesMobile = Boolean(lastDemotedPiece && officePieces.length && officePieces[0].replace(/\D/g, "").length < 5 && !EXTENSION_RE.test(officePieces[0]));
  if (continuesMobile) office.push(...demoted);
  for (const piece of expandShorthand(continuesMobile ? [lastDemotedPiece, ...officePieces] : officePieces)) {
    const entry = classifyNumber(piece, countryIso);
    if (!entry) { if (/\d/.test(piece)) dropped.push(piece); continue; }
    if (entry.kind === "mobile") take(mobiles, entry); else take(office, entry);
  }
  if (!continuesMobile) office.push(...demoted);
  for (const piece of expandShorthand(splitPhoneText(contact.faxNumber))) {
    const entry = classifyNumber(piece, countryIso);
    if (entry) take(fax, entry);
  }

  // WhatsApp: the numbers the card marks as WhatsApp, else the main mobile.
  // Only ever a mobile, and never one manufactured from a landline.
  const nonMobiles = [...office, ...fax];
  const whatsapp = [];
  const seenWhatsapp = new Set();
  const addWhatsapp = (entry) => {
    if (!entry || !entry.whatsapp || seenWhatsapp.has(entry.whatsapp)) return;
    if (derivedFromLandline(entry.whatsapp, nonMobiles)) return;
    seenWhatsapp.add(entry.whatsapp);
    whatsapp.push(entry);
  };
  for (const piece of splitPhoneText([contact.whatsappNumber, contact.additionalWhatsappNumbers])) {
    const digits = piece.replace(/\D/g, "");
    if (!digits) continue;
    // Saved WhatsApp numbers are international digits without the plus; one
    // typed or read off a card may be written either way.
    const asSaved = !/^\s*\+/.test(piece) && digits.length > 10 && !/^0/.test(digits) ? classifyNumber(`+${digits}`, countryIso) : null;
    const entry = asSaved && asSaved.whatsapp ? asSaved : classifyNumber(piece, countryIso);
    if (entry && derivedFromLandline(digits, nonMobiles)) continue;
    addWhatsapp(entry);
  }
  if (!whatsapp.length && mobiles[0]) addWhatsapp(mobiles[0]);

  const main = mobiles[0] || null;
  const iso = (main && main.iso) || countryIso || "";
  return {
    country: iso,
    countryName: countryName(iso),
    dialCode: callingCode(iso),
    mobiles: mobiles.map((entry) => mobileView(entry, printed)),
    whatsapp: whatsapp.map((entry) => ({ number: entry.whatsapp, national: entry.national, international: entry.international, label: labelFor(entry, printed) })),
    office: office.map((entry) => ({ number: officeText(entry), kind: entry.kind, label: labelFor(entry, printed) })),
    fax: fax.map((entry) => officeText(entry)),
    dropped
  };
}

// ---- Reading the numbers off a new scan ----

const LABEL = {
  fax: /\bfax\b|^\s*f\s*[:.]?\s*$|\bfacsimile\b/i,
  whatsapp: /whats\s*app|\bwa\b|\bw\.?a\.?\b/i,
  mobile: /\b(m|mob|mobile|cell|cellular|c|hp|handphone|gsm|cel)\b/i,
  office: /\b(o|off|office|tel|telephone|t|landline|res|r|residence|showroom|factory|works|shop|board|direct|d|fixed|work|w|store|godown|branch|head\s*office|ho)\b/i
};

const sameName = (a, b) => {
  const x = tidy(a);
  const y = tidy(b);
  return Boolean(x && y && (x === y || x.includes(y) || y.includes(x)));
};

// Turns what the model read off a card into the saved fields. `extraction`
// carries the usual flat fields plus `printedPhones` (every number exactly as
// printed, with the label or icon beside it and whose it is) and
// `additionalPeople` for a fourth person onwards. Every number found anywhere
// is placed by the rules above; the label only decides what the digits cannot
// (fax, WhatsApp, and US-style numbers that could be either).
function phoneFieldsFromExtraction(extraction = {}, { countryIso = "" } = {}) {
  const extraPeople = Array.isArray(extraction.additionalPeople) ? extraction.additionalPeople : [];
  const people = [
    { name: extraction.name, mobiles: [] },
    { name: extraction.secondaryName, mobiles: [] },
    { name: extraction.tertiaryName, mobiles: [] },
    ...extraPeople.map((person) => ({ ...person, mobiles: [] }))
  ];
  const ownerOf = (personName) => {
    if (!String(personName || "").trim()) return 0;
    const index = people.findIndex((person) => sameName(person.name, personName));
    return index >= 0 ? index : 0;
  };

  // Every number, with whose it is and what is printed beside it. The model's
  // full list comes first; the flat fields fill in anything it left out.
  const entries = [];
  const printed = Array.isArray(extraction.printedPhones) ? extraction.printedPhones : [];
  for (const item of printed) entries.push({ text: item.number, label: item.label, icon: item.icon, owner: ownerOf(item.person), from: "printed" });
  const fieldEntry = (text, owner, from, icon = "") => ({ text, label: "", icon, owner, from });
  entries.push(fieldEntry(extraction.mobileNumber, 0, "mobile"));
  entries.push(fieldEntry(extraction.secondaryMobileNumber, extraction.secondaryName ? 1 : 0, "mobile"));
  entries.push(fieldEntry(extraction.tertiaryMobileNumber, extraction.tertiaryName ? 2 : 0, "mobile"));
  entries.push(fieldEntry(extraction.additionalMobileNumbers, 0, "mobile"));
  extraPeople.forEach((person, index) => entries.push(fieldEntry(person.mobileNumber || person.mobileNumbers, 3 + index, "mobile")));
  entries.push(fieldEntry(extraction.officeNumber, 0, "office"));
  entries.push(fieldEntry(extraction.whatsappNumber, 0, "whatsapp", "whatsapp"));
  entries.push(fieldEntry(extraction.additionalWhatsappNumbers, 0, "whatsapp", "whatsapp"));
  entries.push(fieldEntry(extraction.faxNumber, 0, "fax", "fax"));

  const seen = new Map();
  const office = [];
  const fax = [];
  const whatsapp = [];
  const warnings = [];
  const place = (list, entry, key) => { seen.set(key, list); list.push(entry); };

  for (const item of entries) {
    const label = `${item.label || ""} ${item.icon || ""}`.trim();
    const isFax = item.from === "fax" || LABEL.fax.test(label);
    const isWhatsapp = item.from === "whatsapp" || LABEL.whatsapp.test(label);
    const saysOffice = item.from === "office" || (!LABEL.mobile.test(label) && LABEL.office.test(label)) || /telephone|landline/i.test(item.icon || "");
    const markedMobile = LABEL.mobile.test(item.label || "") || /mobile/i.test(item.icon || "");
    const saysMobile = item.from === "mobile" || markedMobile;
    // Printed with only a WhatsApp label or icon: a WhatsApp number, and the
    // person's mobile only if they print no other (handled after the loop).
    const whatsappOnly = item.from === "whatsapp" || (item.from === "printed" && isWhatsapp && !markedMobile);
    for (const piece of expandShorthand(splitPhoneText(item.text))) {
      const entry = classifyNumber(piece, countryIso);
      if (!entry) continue;
      const key = numberKey(entry);
      if (!key) continue;
      if (isWhatsapp && entry.whatsapp && !whatsapp.some((w) => w.whatsapp === entry.whatsapp)) whatsapp.push(entry);
      if (whatsappOnly && entry.whatsapp) continue;
      if (seen.get(key)) continue;
      if (isFax) { place(fax, entry, key); continue; }
      const asMobile = entry.kind === "mobile"
        || (entry.kind === "either" && !saysOffice)
        || (entry.kind === "unknown" && saysMobile && !saysOffice && entry.digits.length >= 7);
      if (asMobile) {
        place(people[item.owner].mobiles, entry, key);
        continue;
      }
      if (entry.kind === "unknown" && entry.digits.length < 5) continue;
      if ((entry.kind === "landline" || entry.kind === "tollfree") && saysMobile && item.from === "printed") {
        warnings.push(`${piece} is marked as a mobile on the card but is a landline number, so it was saved as an office number. Please check it.`);
      }
      place(office, entry, key);
    }
  }
  // A number that is only marked WhatsApp and was filed nowhere else is the
  // person's mobile when they have none.
  for (const entry of whatsapp) {
    if (seen.has(numberKey(entry))) continue;
    if (!people[0].mobiles.length) place(people[0].mobiles, entry, numberKey(entry));
  }

  const stored = (entry) => (entry.iso && entry.iso !== "IN" && entry.international) ? entry.international : entry.national;
  const join = (list) => list.map(stored).filter(Boolean).join(" / ");
  const [primary, second, third, ...rest] = people;
  const fields = {
    mobileNumber: primary.mobiles[0] ? stored(primary.mobiles[0]) : "",
    secondaryMobileNumber: extraction.secondaryName ? join(second.mobiles) : (primary.mobiles[1] ? stored(primary.mobiles[1]) : ""),
    additionalMobileNumbers: join(primary.mobiles.slice(extraction.secondaryName ? 1 : 2)),
    tertiaryMobileNumber: join(third.mobiles),
    additionalPeople: rest
      .map((person) => ({
        name: String(person.name || "").trim(),
        nameNative: String(person.nameNative || "").trim(),
        designation: String(person.designation || "").trim(),
        emailAddress: String(person.emailAddress || "").trim(),
        mobileNumber: join(person.mobiles)
      }))
      .filter((person) => person.name),
    officeNumber: office.map(officeText).join(" / "),
    whatsappNumber: whatsapp[0] ? whatsapp[0].whatsapp : "",
    additionalWhatsappNumbers: whatsapp.slice(1).map((entry) => entry.whatsapp).join(" / "),
    faxNumber: fax.map(officeText).join(" / ")
  };
  if (!fields.mobileNumber) {
    warnings.push(entries.some((item) => String(item.text || "").trim())
      ? "No mobile number was found on this card - only office or other numbers. Was the back of the card scanned too? Add the back side, or enter the mobile number before saving."
      : "No phone number was found on this card. Was the back of the card scanned too? Add the back side, or enter the mobile number before saving.");
  }
  return { fields, warnings };
}

// What the model listed, kept tidy: the number as printed, the label or icon
// beside it, whose it is, and whether it was handwritten.
function sanitizePrintedPhones(list) {
  if (!Array.isArray(list)) return [];
  return list
    .map((item) => (item && typeof item === "object" ? item : { number: item }))
    .map((item) => ({
      number: String(item.number || "").trim().slice(0, 80),
      label: String(item.label || "").trim().slice(0, 40),
      icon: String(item.icon || "").trim().toLowerCase().slice(0, 20),
      person: String(item.person || "").trim().slice(0, 80),
      handwritten: item.handwritten === true || item.handwritten === "true"
    }))
    .filter((item) => /\d/.test(item.number))
    .slice(0, 20);
}

module.exports = {
  resolveCountryIso,
  splitPhoneText,
  expandShorthand,
  classifyNumber,
  phoneBookFor,
  phoneFieldsFromExtraction,
  sanitizePrintedPhones,
  countryName,
  callingCode
};
