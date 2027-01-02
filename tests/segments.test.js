// Saved segments: a named set of the Contacts filters, applied again on demand.
process.env.DATABASE_URL = "";
const test = require("node:test");
const assert = require("node:assert/strict");

const { exportSelection, sanitizeSegmentFilters, segmentExportParams } = require("../server.js");

const user = { id: "usr_seg", organisationId: "org_seg", name: "Segmenter" };
const recent = new Date().toISOString();

function freshDb(segments = []) {
  const contact = (id, extra) => ({ id, organisationId: "org_seg", name: id, companyName: `${id} Co`, mobileNumber: "+919800000000", deletedAt: null, createdAt: recent, ...extra });
  return {
    organisations: [{ id: "org_seg", name: "Seg", segments }, { id: "org_other", name: "Other", segments: [] }],
    users: [user],
    collections: [{ id: "col_seg", organisationId: "org_seg", name: "Show", status: "active", createdAt: recent, updatedAt: recent }],
    contacts: [
      contact("a_five_mumbai", { grade: "A", customerRating: "5", city: "Mumbai" }),
      contact("a_three_surat", { grade: "A", customerRating: "3", city: "Surat" }),
      contact("b_five_mumbai", { grade: "B", customerRating: "5", city: "Mumbai" }),
      contact("a_deleted", { grade: "A", customerRating: "5", deletedAt: recent }),
      { id: "other_ws", organisationId: "org_other", name: "Other", grade: "A", customerRating: "5", deletedAt: null, createdAt: recent }
    ],
    cards: [], auditLogs: []
  };
}

const ids = (selection) => selection.contacts.map((c) => c.id).sort();

test("only known filter keys with a value are kept", () => {
  assert.deepEqual(
    sanitizeSegmentFilters({ grade: " A ", rating: "5", city: "", organisationId: "org_other", dateAdded: "yesterday", messaged: "maybe", search: "steel" }),
    { grade: "A", rating: "5", search: "steel" }
  );
  assert.deepEqual(sanitizeSegmentFilters(null), {});
});

test("a segment download returns whoever matches its filters now, named after the segment", () => {
  const db = freshDb([{ id: "seg_a5", name: "A grade 5 star", filters: { grade: "A", rating: "5" } }]);
  const selection = exportSelection(db, user, new URL("http://x/api/export.xlsx?segmentId=seg_a5&collectionId=col_seg"));
  assert.deepEqual(ids(selection), ["a_five_mumbai"], "deleted contacts and other workspaces are never included");
  assert.match(selection.baseName, /^A_grade_5_star_contacts_\d{4}-\d{2}-\d{2}$/);

  // Graded A later: in the next download without touching the segment.
  db.contacts.find((c) => c.id === "b_five_mumbai").grade = "A";
  assert.deepEqual(ids(exportSelection(db, user, new URL("http://x/api/export.xlsx?segmentId=seg_a5"))), ["a_five_mumbai", "b_five_mumbai"]);
});

test("a segment's own filters win over anything else on the link", () => {
  const db = freshDb([{ id: "seg_a", name: "A grade", filters: { grade: "A" } }]);
  const selection = exportSelection(db, user, new URL("http://x/api/export.xlsx?segmentId=seg_a&grade=B&city=Mumbai&ids=b_five_mumbai"));
  assert.deepEqual(ids(selection), ["a_five_mumbai", "a_three_surat"]);
});

test("another workspace's segment id is not found, and the download falls back to its own params", () => {
  const db = freshDb();
  db.organisations[1].segments = [{ id: "seg_theirs", name: "Theirs", filters: { grade: "A" } }];
  const selection = exportSelection(db, user, new URL("http://x/api/export.xlsx?segmentId=seg_theirs&all=true&grade=B"));
  assert.equal(selection.segment, null);
  assert.deepEqual(ids(selection), ["b_five_mumbai"]);
});

test("segment filters map onto the download params both apps already send", () => {
  const params = segmentExportParams({ assignee: "tm_1", search: "steel", dateAdded: "7d", grade: "A", city: "Mumbai,Surat" }, { addedSince: "2027-01-01T00:00:00.000Z" });
  assert.equal(params.get("all"), "true");
  assert.equal(params.get("assigneeId"), "tm_1");
  assert.equal(params.get("q"), "steel");
  assert.equal(params.get("addedSince"), "2027-01-01T00:00:00.000Z");
  assert.equal(params.get("addedWithinDays"), "7");
  assert.equal(params.get("grade"), "A");
  assert.equal(params.get("city"), "Mumbai,Surat");
});
