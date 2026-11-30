import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { pageSlots, paginate, rangeLabel } from "./paginationModel";

const rows = (count: number) => Array.from({ length: count }, (_, index) => index + 1);

describe("paginate", () => {
  it("returns the first page and says which rows it shows", () => {
    assert.deepEqual(paginate(rows(13), 1, 12), {
      items: rows(12),
      page: 1,
      pageCount: 2,
      from: 1,
      to: 12,
      total: 13,
    });
  });

  it("returns what is left on the last page", () => {
    const last = paginate(rows(13), 2, 12);
    assert.deepEqual(last.items, [13]);
    assert.equal(last.from, 13);
    assert.equal(last.to, 13);
  });

  it("does not add an empty page when the rows divide exactly", () => {
    assert.equal(paginate(rows(24), 1, 12).pageCount, 2);
  });

  it("shows the last page when the list shrinks under the current one", () => {
    const shrunk = paginate(rows(13), 5, 12);
    assert.equal(shrunk.page, 2);
    assert.deepEqual(shrunk.items, [13]);
  });

  it("treats a page below one, or not a number, as the first", () => {
    assert.equal(paginate(rows(13), 0, 12).page, 1);
    assert.equal(paginate(rows(13), Number.NaN, 12).page, 1);
  });

  it("describes an empty list as one empty page", () => {
    assert.deepEqual(paginate([], 1, 12), { items: [], page: 1, pageCount: 1, from: 0, to: 0, total: 0 });
  });

  it("does not change the list it is given", () => {
    const input = rows(13);
    paginate(input, 2, 12);
    assert.deepEqual(input, rows(13));
  });
});

describe("rangeLabel", () => {
  it("gives the first and last row shown", () => assert.equal(rangeLabel({ from: 1, to: 12 }), "1–12"));
  it("gives one number when the page holds one row", () => assert.equal(rangeLabel({ from: 13, to: 13 }), "13"));
});

describe("pageSlots", () => {
  it("lists every page when there are seven or fewer", () => {
    assert.deepEqual(pageSlots(1, 1), [1]);
    assert.deepEqual(pageSlots(4, 7), [1, 2, 3, 4, 5, 6, 7]);
  });

  it("keeps the start together near the first page", () => {
    assert.deepEqual(pageSlots(1, 20), [1, 2, 3, 4, 5, "gap-end", 20]);
    assert.deepEqual(pageSlots(4, 20), [1, 2, 3, 4, 5, "gap-end", 20]);
  });

  it("surrounds a middle page with its neighbours", () => {
    assert.deepEqual(pageSlots(5, 20), [1, "gap-start", 4, 5, 6, "gap-end", 20]);
  });

  it("keeps the end together near the last page", () => {
    assert.deepEqual(pageSlots(17, 20), [1, "gap-start", 16, 17, 18, 19, 20]);
    assert.deepEqual(pageSlots(20, 20), [1, "gap-start", 16, 17, 18, 19, 20]);
  });

  it("always offers seven slots for a long list, so buttons do not shift", () => {
    for (let page = 1; page <= 30; page += 1) assert.equal(pageSlots(page, 30).length, 7);
  });
});
