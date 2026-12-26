// Phone rules, checked against what clients actually received: landlines in
// the Mobile and WhatsApp columns, "91" put in front of local landlines,
// shorthand split into fragments, mobiles in the office column.
const test = require("node:test");
const assert = require("node:assert/strict");
const {
  classifyNumber, expandShorthand, splitPhoneText, phoneBookFor, phoneFieldsFromExtraction, resolveCountryIso
} = require("../phone-rules");

const indianPlace = (state, city) => /maharashtra|gujarat|karnataka|tamil nadu/i.test(state) || /mumbai|bangalore|bengaluru|chennai|surat/i.test(city);

test("a mobile is written both ways, a landline never gets a country code", () => {
  const mobile = classifyNumber("+91 98241 30007", "IN");
  assert.equal(mobile.kind, "mobile");
  assert.equal(mobile.national, "9824130007");
  assert.equal(mobile.international, "+919824130007");
  assert.equal(mobile.whatsapp, "919824130007");
  for (const printed of ["9824130007", "09824130007", "919824130007", "98241-30007"]) {
    assert.equal(classifyNumber(printed, "IN").international, "+919824130007", printed);
  }

  // The client's third screenshot: 8-digit Mumbai landlines turned into
  // 9126118565, a valid-looking mobile that belongs to somebody else.
  for (const local of ["26118565", "26491127", "28893624", "22457170", "24707902"]) {
    const entry = classifyNumber(local, "IN");
    assert.equal(entry.kind, "landline", local);
    assert.equal(entry.national, local);
    assert.equal(entry.international, "", `${local} must not be given a country code`);
    assert.equal(entry.whatsapp, "");
  }
  // With its area code it is still a landline, written the Indian way.
  assert.equal(classifyNumber("+91-22-66916222").kind, "landline");
  assert.equal(classifyNumber("+91-22-66916222").national, "02266916222");
  assert.equal(classifyNumber("04442668181", "IN").kind, "landline");
  assert.equal(classifyNumber("04442668181", "IN").whatsapp, "");
});

test("city codes that begin like mobiles are still landlines", () => {
  // Bengaluru's 080 numbers are ten digits starting with 8.
  for (const printed of ["08025537762", "918025594680", "8041653264", "07926561234"]) {
    assert.equal(classifyNumber(printed, "IN").kind, "landline", printed);
  }
  assert.equal(classifyNumber("9422693303", "IN").kind, "mobile");
  assert.equal(classifyNumber("18001234567", "IN").kind, "tollfree");
});

test("foreign numbers keep their own country", () => {
  const uae = classifyNumber("+971 55 580 5118");
  assert.equal(uae.kind, "mobile");
  assert.equal(uae.iso, "AE");
  assert.equal(uae.national, "0555805118");
  assert.equal(uae.international, "+971555805118");
  // A UAE card that prints the mobile without +971: the country comes from
  // the card's address.
  assert.equal(classifyNumber("055 580 5118", "AE").international, "+971555805118");
});

test("printed shorthand is expanded and fragments never become numbers", () => {
  assert.deepEqual(expandShorthand(splitPhoneText("2605 3326/7")), ["2605 3326", "26053327"]);
  assert.deepEqual(
    expandShorthand(splitPhoneText("08025537762 / 63 / 41680772 / 73 / 75 / 77")),
    ["08025537762", "08025537763", "41680772", "41680773", "41680775", "41680777"]
  );
  assert.deepEqual(expandShorthand(splitPhoneText("35")), []);
  assert.deepEqual(expandShorthand(splitPhoneText("022 2611 8565 / Ext 204")), ["022 2611 8565 ext 204"]);
  assert.deepEqual(splitPhoneText("98241 30007 98250 12345"), ["9824130007", "9825012345"]);
});

test("the country comes from the card: country, then state, then city", () => {
  assert.equal(resolveCountryIso({ country: "India" }, indianPlace), "IN");
  assert.equal(resolveCountryIso({ country: "U.A.E." }, indianPlace), "AE");
  assert.equal(resolveCountryIso({ state: "Maharashtra" }, indianPlace), "IN");
  assert.equal(resolveCountryIso({ city: "Dubai" }, indianPlace), "AE");
  assert.equal(resolveCountryIso({ city: "Bengaluru" }, indianPlace), "IN");
  assert.equal(resolveCountryIso({ city: "Antwerp" }, indianPlace), "BE");
  assert.equal(resolveCountryIso({ postalCode: "400054" }, indianPlace), "IN");
  assert.equal(resolveCountryIso({}, indianPlace), "");
});

// ---- Contacts saved before these rules, as clients exported them ----

test("Popley: a card with only an office landline has no mobile and no WhatsApp", () => {
  // Saved the old way: the landline was moved into Mobile and WhatsApp was
  // derived from it.
  const book = phoneBookFor({ mobileNumber: "+91-22-66916222", whatsappNumber: "912266916222", city: "Mumbai" }, { countryIso: "IN" });
  assert.deepEqual(book.mobiles, []);
  assert.deepEqual(book.whatsapp, []);
  assert.deepEqual(book.office.map((o) => o.number), ["02266916222"]);
});

test("Dalichand: every landline goes to the office columns, none gets 91", () => {
  const book = phoneBookFor({
    mobileNumber: "26661891",
    secondaryMobileNumber: "66976491",
    officeNumber: "2605 3326/7",
    whatsappNumber: "9126661891",
    city: "Mumbai"
  }, { countryIso: "IN" });
  assert.deepEqual(book.mobiles, []);
  assert.deepEqual(book.whatsapp, [], "9126661891 was made from the landline 26661891");
  assert.deepEqual(book.office.map((o) => o.number), ["26053326", "26053327", "26661891", "66976491"]);
});

// As the app actually saved it (screenshot, 2026-12-26): "Tel.: 2605 3326/7"
// split into Mobile 26053326 and an Office field starting with the bare "7",
// and a WhatsApp number made by putting 91 in front of the landline.
test("Dalichand as saved before the rules: the stray 7 is read against the landline in Mobile", () => {
  const book = phoneBookFor({
    mobileNumber: "26053326",
    whatsappNumber: "9126053326",
    officeNumber: "7 / 26461891 / 66976491",
    city: "Mumbai", state: "Maharashtra"
  }, { countryIso: "IN" });
  assert.deepEqual(book.mobiles, []);
  assert.deepEqual(book.whatsapp, [], "9126053326 is 91 + the landline");
  assert.deepEqual(book.office.map((o) => o.number), ["26053326", "26053327", "26461891", "66976491"]);
});

test("a mobile in the office column moves to the mobiles; the landline stays", () => {
  const book = phoneBookFor({ mobileNumber: "9824130007", officeNumber: "0261 2345678 / 98250 12345" }, { countryIso: "IN" });
  assert.deepEqual(book.mobiles.map((m) => m.national), ["9824130007", "9825012345"]);
  assert.deepEqual(book.office.map((o) => o.number), ["02612345678"]);
  assert.deepEqual(book.whatsapp.map((w) => w.number), ["919824130007"]);
});

test("the screenshot rows: landline lists and fragments in the Mobile column", () => {
  const bangalore = phoneBookFor({ mobileNumber: "08025537762 / 63 / 41680772 / 73 / 75 / 77" }, { countryIso: "IN" });
  assert.deepEqual(bangalore.mobiles, []);
  assert.equal(bangalore.office.length, 6);
  const fragment = phoneBookFor({ mobileNumber: "35" }, { countryIso: "IN" });
  assert.deepEqual(fragment.mobiles, []);
  assert.deepEqual(fragment.office, []);
  const prefixed = phoneBookFor({ mobileNumber: "918025594680 / 25594681 / 918025594679" }, { countryIso: "IN" });
  assert.deepEqual(prefixed.mobiles, []);
  assert.deepEqual(prefixed.office.map((o) => o.number), ["08025594680", "25594681", "08025594679"]);
});

test("a WhatsApp number someone typed in is kept when it is a mobile", () => {
  const book = phoneBookFor({ mobileNumber: "9824130007", whatsappNumber: "919825012345" }, { countryIso: "IN" });
  assert.deepEqual(book.whatsapp.map((w) => w.number), ["919825012345"]);
  const many = phoneBookFor({ mobileNumber: "9824130007", whatsappNumber: "919824130007", additionalWhatsappNumbers: "9825012345 / 9426012345" }, { countryIso: "IN" });
  assert.deepEqual(many.whatsapp.map((w) => w.number), ["919824130007", "919825012345", "919426012345"]);
});

// ---- New scans ----

test("a new scan with only landlines saves no mobile and asks about the back side", () => {
  const { fields, warnings } = phoneFieldsFromExtraction({
    name: "Rajiv Laxman Popley",
    printedPhones: [{ number: "+91-22-66916222", label: "", icon: "telephone", person: "" }]
  }, { countryIso: "IN" });
  assert.equal(fields.mobileNumber, "");
  assert.equal(fields.whatsappNumber, "");
  assert.equal(fields.officeNumber, "02266916222");
  assert.match(warnings.join(" "), /back of the card/);
});

test("the model's guess is checked against the digits and the printed label", () => {
  const { fields, warnings } = phoneFieldsFromExtraction({
    name: "Asha Rao",
    // The model put a landline in mobileNumber and a mobile in officeNumber.
    mobileNumber: "2605 3326/7",
    officeNumber: "98250 12345",
    printedPhones: [
      { number: "2605 3326/7", label: "M", icon: "", person: "Asha Rao" },
      { number: "98250 12345", label: "Off", icon: "", person: "" },
      { number: "97250 11111", label: "", icon: "whatsapp", person: "Asha Rao" },
      { number: "022 2611 9999", label: "Fax", icon: "", person: "" }
    ]
  }, { countryIso: "IN" });
  assert.equal(fields.mobileNumber, "9825012345");
  assert.equal(fields.officeNumber, "26053326 / 26053327");
  assert.equal(fields.whatsappNumber, "919725011111");
  assert.equal(fields.faxNumber, "02226119999");
  assert.match(warnings.join(" "), /marked as a mobile on the card but is a landline/);
});

test("several mobiles and WhatsApp numbers for one person get their own fields", () => {
  const { fields } = phoneFieldsFromExtraction({
    name: "Kuldeep",
    printedPhones: [
      { number: "98241 30007 / 98250 12345 / 94260 12345", label: "M", person: "Kuldeep" },
      { number: "97250 11111", label: "WhatsApp", person: "Kuldeep" },
      { number: "97250 22222", label: "", icon: "whatsapp", person: "Kuldeep" }
    ]
  }, { countryIso: "IN" });
  assert.equal(fields.mobileNumber, "9824130007");
  assert.equal(fields.secondaryMobileNumber, "9825012345");
  assert.equal(fields.additionalMobileNumbers, "9426012345");
  assert.equal(fields.whatsappNumber, "919725011111");
  assert.equal(fields.additionalWhatsappNumbers, "919725022222");
});

test("several people on one card each keep their own mobile", () => {
  const { fields } = phoneFieldsFromExtraction({
    name: "Purav Shah",
    secondaryName: "Ketan Shah",
    tertiaryName: "Mehul Shah",
    additionalPeople: [{ name: "Nisha Shah", designation: "Director" }],
    printedPhones: [
      { number: "98200 11111", label: "M", person: "Purav Shah" },
      { number: "98200 22222", label: "M", person: "Ketan Shah" },
      { number: "98200 33333", label: "M", person: "Mehul Shah" },
      { number: "98200 44444", label: "M", person: "Nisha Shah" },
      { number: "98200 55555", label: "M", person: "Purav Shah" },
      { number: "2605 3326/7", label: "Tel", person: "" }
    ]
  }, { countryIso: "IN" });
  assert.equal(fields.mobileNumber, "9820011111");
  assert.equal(fields.secondaryMobileNumber, "9820022222");
  assert.equal(fields.tertiaryMobileNumber, "9820033333");
  assert.equal(fields.additionalMobileNumbers, "9820055555", "Purav's second mobile is his, not Ketan's");
  assert.deepEqual(fields.additionalPeople, [{ name: "Nisha Shah", nameNative: "", designation: "Director", emailAddress: "", mobileNumber: "9820044444" }]);
  assert.equal(fields.officeNumber, "26053326 / 26053327");
});

test("a WhatsApp-only number is the main mobile when no other mobile is printed", () => {
  const { fields } = phoneFieldsFromExtraction({
    name: "Asha",
    printedPhones: [{ number: "97250 11111", label: "", icon: "whatsapp", person: "" }, { number: "26053326", label: "Tel" }]
  }, { countryIso: "IN" });
  assert.equal(fields.mobileNumber, "9725011111");
  assert.equal(fields.whatsappNumber, "919725011111");
  assert.equal(fields.officeNumber, "26053326");
});
