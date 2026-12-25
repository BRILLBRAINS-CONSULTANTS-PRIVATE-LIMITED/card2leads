// Uploading contacts from Excel or CSV: new rows are added, saved ones are
// updated, and nothing is written until it is applied.
process.env.DATABASE_URL = "";
const test = require("node:test");
const assert = require("node:assert/strict");

const user = { id: "usr_imp", organisationId: "org_imp", name: "Importer" };

function freshDb() {
  return {
    organisations: [{ id: "org_imp", name: "Imp" }],
    users: [user],
    collections: [{ id: "col_imp", organisationId: "org_imp", name: "IIJS 2026", exhibitionName: "IIJS 2026", status: "active", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }],
    contacts: [{
      id: "con_saved", organisationId: "org_imp", name: "Person Saved", companyName: "Saved Co",
      mobileNumber: "+919987011223", normalizedMobileNumber: "+919987011223", city: "Surat", deletedAt: null, createdAt: "2026-11-01T00:00:00.000Z"
    }],
    cards: [], auditLogs: []
  };
}

test("a customer's own CSV: new people are added, a saved number is updated, bad rows are reported", () => {
  const { planBulkContactUpdate, applyBulkContactUpdate, applyBulkContactImport } = require("../server.js");
  const db = freshDb();
  const csv = [
    "Contact Name,Company,Phone,Email ID,City",
    "Person One,Firm One,98250 11111,one@example.test,Mumbai",
    "Person Saved,Saved Co,9987011223,,Ahmedabad", // saved: city changes
    "\"Two, Person\",\"Firm Two & Co\",+91 90000 22222,,Rajkot",
    "Person One Again,Firm One,9825011111,,Mumbai", // same new number twice
    "No Number,Some Firm,,,Pune", // mobile is required
    "No Company,,9000033333,,Pune", // company is required
    ""
  ].join("\r\n");
  const plan = planBulkContactUpdate(db, user, Buffer.from(csv, "utf8"), {});
  assert.equal(plan.additions.length, 2);
  assert.deepEqual(plan.additions.map((a) => a.name), ["Person One", "Two, Person"]);
  assert.equal(plan.updates.length, 1);
  assert.equal(plan.updates[0].changes.city, "Ahmedabad");
  assert.equal(plan.problems.length, 1, "the repeated number is reported");
  assert.equal(plan.notFound.length, 2, "rows missing a mandatory field are reported");
  assert.match(plan.notFound[0].reason, /Mobile Number/);
  assert.match(plan.notFound[1].reason, /Company Name/);
  assert.equal(db.contacts.length, 1, "planning writes nothing");

  applyBulkContactUpdate(db, user, plan);
  const added = applyBulkContactImport(db, user, plan, "col_imp");
  assert.equal(added, 2);
  assert.equal(db.contacts.length, 3);
  const one = db.contacts.find((c) => c.name === "Person One");
  assert.equal(one.companyName, "Firm One");
  assert.equal(one.emailAddress, "one@example.test");
  assert.equal(one.source, "Imported from Excel");
  assert.match(one.tags, /Excel Import/);
  assert.equal(one.collectionId, "col_imp");
  assert.ok(one.normalizedMobileNumber.endsWith("9825011111"));
  assert.equal(db.contacts.find((c) => c.id === "con_saved").city, "Ahmedabad");
});

test("the template has every download column, and a filled-in row keeps them", () => {
  const { planBulkContactUpdate, applyBulkContactImport, buildBulkUpdateWorkbook, IMPORT_TEMPLATE_COLUMNS, EXPORT_COLUMNS_FOR_TEST } = require("../server.js");
  for (const column of EXPORT_COLUMNS_FOR_TEST) assert.ok(IMPORT_TEMPLATE_COLUMNS.includes(column), `the template is missing "${column}"`);
  // Room for the further numbers a card can carry, as the download has them.
  for (const column of ["Mobile Number 2", "WhatsApp Number 2", "Office Number 2", "Fax Number"]) assert.ok(IMPORT_TEMPLATE_COLUMNS.includes(column), `the template is missing "${column}"`);
  const values = {
    "Name": "Person Three", "Company Name": "Firm Three", "Mobile Number": "9811122233", "Customer Rating": "4",
    "Business Type": "Retailer; Wholesaler", "Interest": "Gold chains", "Budget": "2 lakh", "Follow-up Date": "15/01/2027",
    "Special Requirement": "Hallmarked", "Remarks": "Met at stall 4", "Assigned To": "asha", "Event Name": "IIJS 2026",
    "Mobile Number 2": "9811122244", "Office Number 1": "022 2605 3326", "Office Number 2": "022 2605 3327", "Fax Number": "022 2605 3399"
  };
  const filled = [IMPORT_TEMPLATE_COLUMNS, IMPORT_TEMPLATE_COLUMNS.map((column) => values[column] || "")];
  const db = freshDb();
  db.organisations[0].teamMembers = [{ id: "tm_1", name: "Asha" }];
  const plan = planBulkContactUpdate(db, user, buildBulkUpdateWorkbook(filled, {}, 1000), {});
  assert.equal(plan.additions.length, 1);
  const fields = plan.additions[0].fields;
  assert.equal(fields.customerRating, "4");
  assert.deepEqual(fields.businessType, ["Retailer", "Wholesaler"]);
  assert.equal(fields.followUpDate, "2027-01-15");
  applyBulkContactImport(db, user, plan, "col_imp");
  const saved = db.contacts.find((c) => c.name === "Person Three");
  assert.equal(saved.interest, "Gold chains");
  assert.equal(saved.budget, "2 lakh");
  assert.equal(saved.specialRequirement, "Hallmarked");
  assert.equal(saved.notes, "Met at stall 4");
  assert.equal(saved.followUpDate, "2027-01-15");
  assert.equal(saved.assignedToId, "tm_1");
  assert.equal(saved.assignedToName, "Asha");
  // Each office column is read into the one office field, and the further
  // mobile and fax are kept.
  assert.equal(saved.officeNumber, "02226053326 / 02226053327");
  assert.equal(saved.additionalMobileNumbers, "9811122244");
  assert.equal(saved.faxNumber, "022 2605 3399");
});

test("an old .xls file gets a clear message", () => {
  const { planBulkContactUpdate } = require("../server.js");
  const xls = Buffer.from([0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1]);
  assert.throws(() => planBulkContactUpdate(freshDb(), user, xls, {}), /\.xlsx/);
});
