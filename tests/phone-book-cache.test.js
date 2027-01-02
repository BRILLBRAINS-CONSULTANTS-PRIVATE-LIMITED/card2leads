// A contact's phone book is remembered between lists, and worked out again
// the moment any field it depends on changes.
process.env.DATABASE_URL = "";
const test = require("node:test");
const assert = require("node:assert/strict");
const { contactPhoneBook } = require("../server.js");

test("the same contact unchanged gives the remembered book", () => {
  const contact = { id: "con_pb1", mobileNumber: "9820012345", city: "Mumbai" };
  const first = contactPhoneBook(contact);
  assert.equal(contactPhoneBook({ ...contact }), first);
  assert.equal(first.mobiles[0].national.replace(/\D/g, "").slice(-10), "9820012345");
});

test("changing a number, the office line or the country gives a new book", () => {
  const contact = { id: "con_pb2", mobileNumber: "9820012345", city: "Mumbai" };
  const before = contactPhoneBook(contact);
  const newMobile = contactPhoneBook({ ...contact, mobileNumber: "9876500000" });
  assert.notEqual(newMobile, before);
  assert.equal(newMobile.mobiles[0].national.replace(/\D/g, "").slice(-10), "9876500000");
  const withOffice = contactPhoneBook({ ...contact, mobileNumber: "9876500000", officeNumber: "022 2363 1000" });
  assert.equal(withOffice.office.length, 1);
  const abroad = contactPhoneBook({ ...contact, mobileNumber: "9876500000", officeNumber: "022 2363 1000", country: "United Arab Emirates", city: "Dubai" });
  assert.notEqual(abroad, withOffice);
});

test("contacts without an id are worked out every time", () => {
  const book = contactPhoneBook({ mobileNumber: "9820012345" });
  assert.ok(book.mobiles.length >= 1);
});
