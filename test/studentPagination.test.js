const { test } = require("node:test");
const assert = require("node:assert/strict");
const Student = require("../models/Student");
const { getAllStudents } = require("../controllers/studentController");

function mockStudents(t, count) {
  const records = Array.from({ length: count }, (_, i) => ({ name: `Student ${i + 1}` }));
  const calls = {};
  t.mock.method(Student, "countDocuments", async filter => {
    calls.countFilter = filter;
    return records.length;
  });
  t.mock.method(Student, "find", filter => {
    calls.findFilter = filter;
    let offset = 0;
    let size = records.length;
    return {
      select() { return this; },
      sort(value) { calls.sort = value; return this; },
      skip(value) { calls.skip = value; offset = value; return this; },
      limit(value) { calls.limit = value; size = value; return this; },
      then(resolve) { return Promise.resolve(records.slice(offset, offset + size)).then(resolve); },
    };
  });
  return calls;
}

async function request(query) {
  const res = {
    code: 200,
    status(code) { this.code = code; return this; },
    json(body) { this.body = body; return this; },
  };
  await getAllStudents({ query }, res, error => { throw error; });
  return res;
}

test("defaults to all records and keeps filters and sorting", async t => {
  const calls = mockStudents(t, 125);
  const res = await request({ search: "Ada", year: "2", sort: "-year" });
  assert.equal(res.body.data.length, 125);
  assert.equal(calls.skip, undefined);
  assert.equal(calls.limit, undefined);
  assert.deepEqual(calls.sort, { year: -1 });
  assert.equal(calls.findFilter.year, 2);
  assert.ok(calls.findFilter.$or);
  assert.deepEqual(calls.findFilter, calls.countFilter);
  assert.equal(res.body.pagination.totalPages, 1);
});

test("accepts limits above fifty", async t => {
  const calls = mockStudents(t, 125);
  const res = await request({ page: "2", limit: "60" });
  assert.equal(calls.skip, 60);
  assert.equal(calls.limit, 60);
  assert.equal(res.body.data.length, 60);
  assert.equal(res.body.pagination.totalPages, 3);
});

test("all returns every match without skip or limit", async t => {
  const calls = mockStudents(t, 125);
  const res = await request({ all: "true", page: "4", limit: "2" });
  assert.equal(calls.skip, undefined);
  assert.equal(calls.limit, undefined);
  assert.equal(res.body.data.length, 125);
  assert.deepEqual(res.body.pagination, {
    currentPage: 1, totalPages: 1, totalRecords: 125, limit: 125,
    hasNextPage: false, hasPreviousPage: false,
  });
});

test("empty all results and invalid limits", async t => {
  mockStudents(t, 0);
  const empty = await request({ all: "true" });
  assert.equal(empty.body.pagination.totalPages, 0);
  assert.equal(empty.body.pagination.limit, 0);
  for (const limit of ["0", "-1", "1.5", "abc"]) {
    assert.equal((await request({ limit })).code, 400);
  }
});
