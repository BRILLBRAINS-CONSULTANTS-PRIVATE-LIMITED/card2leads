// The phone rules where clients meet them: the download, the CSV, the Google
// Sheet, the phone's address book, WhatsApp, and how a scanned card is saved.
process.env.DATABASE_URL = "";
const test = require("node:test");
const assert = require("node:assert/strict");
const {
  exportRow, exportColumnsFor, exportLayoutFor, googleSheetRow, GOOGLE_SHEET_COLUMNS,
  buildCsv, buildVcf, contactToGooglePerson, expandCardPeople, normalizeExtraction,
  applyDerivedContactFields, contactPhoneBook
} = require("../server.js");

function sheet(contacts) {
  const layout = exportLayoutFor(contacts);
  const header = exportColumnsFor(layout);
  const rows = contacts.map((contact) => exportRow(contact, layout));
  for (const row of rows) assert.equal(row.length, header.length, "every row is as wide as the header");
  return { header, rows, cell: (r, name) => rows[r][header.indexOf(name)] };
}

// Saved before the rules: the extractor put the only number on the card, an
// office landline, in Mobile, and the app made a WhatsApp number of it.
const popley = {
  id: "con_p", name: "Popley", companyName: "Popley", city: "Mumbai", state: "Maharashtra",
  mobileNumber: "+912266916222", whatsappNumber: "912266916222", officeNumber: ""
};

test("an old contact with a landline in Mobile downloads with the landline in Office, no 91, no WhatsApp", () => {
  const { cell, header } = sheet([popley]);
  assert.equal(cell(0, "Mobile Number"), "");
  assert.equal(cell(0, "Mobile Number (International)"), "");
  assert.equal(cell(0, "WhatsApp Number"), "");
  assert.equal(cell(0, "Office Number 1"), "02266916222");
  assert.ok(!header.includes("Office Number"), "the office columns are numbered");
});

test("several numbers of one kind get columns of their own, sized to the download", () => {
  const busy = {
    id: "con_b", name: "Ravi", companyName: "Ravi Gems", city: "Surat", state: "Gujarat",
    mobileNumber: "98241 30007", secondaryMobileNumber: "9426118565", additionalMobileNumbers: "9879012345",
    whatsappNumber: "919824130007", additionalWhatsappNumbers: "919825099999",
    officeNumber: "0261 260 5332/3 / 0261 266 1891", faxNumber: "0261 260 5399"
  };
  const { header, cell } = sheet([busy, popley]);
  for (const column of ["Mobile Number 2", "Mobile Number 3", "WhatsApp Number 2", "Office Number 1", "Office Number 2", "Office Number 3", "Fax Number"]) {
    assert.ok(header.includes(column), `missing ${column}`);
  }
  assert.ok(header.indexOf("Mobile Number 3") < header.indexOf("Country Code"), "further mobiles sit beside the mobile");
  assert.equal(cell(0, "Mobile Number"), "9824130007");
  assert.equal(cell(0, "Mobile Number (International)"), "+919824130007");
  assert.equal(cell(0, "Mobile Number 2"), "9426118565");
  assert.equal(cell(0, "Mobile Number 3"), "9879012345");
  assert.equal(cell(0, "WhatsApp Number"), "919824130007");
  assert.equal(cell(0, "WhatsApp Number 2"), "919825099999");
  // "5332/3" is two lines: the shorthand is written out in full.
  assert.equal(cell(0, "Office Number 1"), "02612605332");
  assert.equal(cell(0, "Office Number 2"), "02612605333");
  assert.equal(cell(0, "Office Number 3"), "02612661891");
  assert.equal(cell(0, "Fax Number"), "02612605399");
  assert.equal(cell(0, "Secondary Mobile Number"), "", "a nameless second number is this person's own");
  // The landline-only contact fills none of them.
  assert.equal(cell(1, "Mobile Number 2"), "");
});

test("a download of ordinary contacts keeps one column of each kind", () => {
  const plain = { id: "con_o", name: "Asha", companyName: "Asha Co", mobileNumber: "9820012345" };
  const { header } = sheet([plain]);
  assert.ok(!header.includes("Mobile Number 2"));
  assert.ok(!header.includes("Office Number 2"));
  assert.ok(!header.includes("Fax Number"));
});

test("CSV phone columns carry no apostrophe; other columns keep the formula guard", () => {
  const contact = { id: "c", name: "=HYPERLINK(1)", companyName: "X", mobileNumber: "+971 555805118", country: "UAE" };
  const { header, rows } = sheet([contact]);
  const csv = buildCsv([header, ...rows]).toString("utf8");
  assert.ok(csv.includes(",+971555805118,"), "the international mobile goes out as it is");
  assert.ok(!csv.includes("'+971"), "no apostrophe in a phone column");
  assert.ok(csv.includes("'=HYPERLINK(1)"), "a formula in a text column is still neutralised");
});

test("the Google Sheet has a fixed layout and keeps phone numbers as text", () => {
  const row = googleSheetRow({ ...popley, officeNumber: "022 2605 3326" });
  assert.equal(row.length, GOOGLE_SHEET_COLUMNS.length);
  const at = (name) => row[GOOGLE_SHEET_COLUMNS.indexOf(name)];
  assert.equal(at("Office Number 1"), "'02226053326", "the leading 0 survives Sheets");
  assert.equal(at("Mobile Number"), "");
  const many = googleSheetRow({ id: "m", name: "M", officeNumber: "022 1111 1111 / 022 2222 2222 / 022 3333 3333 / 022 4444 4444" });
  assert.equal(many[GOOGLE_SHEET_COLUMNS.indexOf("Office Number 3")], "'02233333333 / 02244444444", "past the last column, numbers are joined, not lost");
});

test("the phone's address book files a landline as work, and Google Contacts likewise", () => {
  const vcf = buildVcf([popley]).toString("utf8");
  assert.match(vcf, /TEL;TYPE=WORK:02266916222/);
  assert.doesNotMatch(vcf, /TYPE=CELL/);
  const person = contactToGooglePerson(popley);
  assert.deepEqual(person.phoneNumbers, [{ value: "02266916222", type: "work" }]);
});

test("WhatsApp and the saved fields never treat a landline as a mobile", () => {
  const contact = applyDerivedContactFields({ ...popley, whatsappNumber: "" });
  assert.equal(contact.whatsappNumber, "");
  assert.equal(contact.phoneCountryCode, "");
  const mobile = applyDerivedContactFields({ name: "A", mobileNumber: "98241 30007", city: "Surat" });
  assert.equal(mobile.whatsappNumber, "919824130007");
  assert.equal(mobile.phoneCountryCode, "+91");
  assert.equal(mobile.phoneCountry, "India");
});

test("a card with only an office number is not given a fake mobile, and asks about the back", () => {
  const extraction = normalizeExtraction({
    name: "Popley", companyName: "Popley", city: "Mumbai", state: "Maharashtra",
    mobileNumber: "", officeNumber: "+91-22-66916222",
    phones: [{ number: "+91-22-66916222", label: "Tel", icon: "telephone", person: "" }],
    fieldConfidence: { name: 90 }, warnings: []
  }, {});
  assert.equal(extraction.mobileNumber, "");
  assert.equal(extraction.whatsappNumber, "");
  assert.equal(extraction.officeNumber, "02266916222");
  assert.ok(extraction.warnings.some((w) => /back of the card/i.test(w)), extraction.warnings.join(" | "));
  assert.equal(extraction.printedPhones[0].label, "Tel");
});

test("one person with three mobiles is one contact; another named person is their own", () => {
  const people = expandCardPeople({
    name: "Ravi", mobileNumber: "9824130007 / 9426118565 / 9879012345", companyName: "Ravi Gems",
    whatsappNumber: "919824130007", officeNumber: "0261 2605 3326",
    additionalPeople: [{ name: "Meena", mobileNumber: "9825011111", designation: "Partner" }]
  });
  assert.equal(people.length, 2);
  const [ravi, meena] = people;
  assert.equal(ravi.name, "Ravi");
  assert.equal(ravi.mobileNumber, "9824130007");
  assert.equal(ravi.secondaryMobileNumber, "9426118565");
  assert.equal(ravi.additionalMobileNumbers, "9879012345");
  assert.deepEqual(ravi.additionalPeople, []);
  assert.equal(meena.name, "Meena");
  assert.equal(meena.mobileNumber, "9825011111");
  assert.equal(meena.designation, "Partner");
  assert.equal(meena.whatsappNumber, "", "Ravi's WhatsApp is not Meena's");
  assert.equal(meena.officeNumber, "0261 2605 3326", "the office line is the business's, shared");
  assert.ok(!people.some((p) => /no\.\d/.test(p.name)), "no more 'no.1' / 'no.2' contacts");
});

test("the contact view gets the sorted numbers with their printed labels", () => {
  const book = contactPhoneBook({
    name: "A", city: "Surat", mobileNumber: "9824130007", officeNumber: "0261 2605 3326",
    printedPhones: [{ number: "98241 30007", label: "M", icon: "mobile" }, { number: "0261 2605 3326", label: "Off", icon: "telephone" }]
  });
  assert.equal(book.mobiles[0].label, "M, mobile icon");
  assert.equal(book.office[0].label, "Off, telephone icon");
});
