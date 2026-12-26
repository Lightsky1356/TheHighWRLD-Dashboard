import assert from "node:assert/strict";
import { onRequestGet } from "../functions/api/search.js";

const calls = [];
const db = {
  prepare(query) {
    const call = { query, params: [] };
    calls.push(call);
    return {
      bind(...params) {
        call.params = params;
        return this;
      },
      async all() {
        return {
          results: query.includes("FROM search_logs")
            ? [{ query: "Purple Moncler", searches: 8 }]
            : [],
        };
      },
    };
  },
};

const response = await onRequestGet({
  request: new Request("https://example.test/api/search?trending=1"),
  env: { wanted_vault: db },
});
assert.equal(response.status, 200);

const payload = await response.json();
assert.deepEqual(payload.searches, [{ query: "Purple Moncler", searches: 8 }]);

const query = calls.find((call) => call.query.includes("FROM search_logs"));
assert.ok(query, "trending endpoint queries the shared search log");
assert.match(query.query, /GROUP BY LOWER\(TRIM\(q\)\)/);
assert.match(query.query, /HAVING COUNT\(\*\) >= \?/);
assert.equal(query.params[1], 80);
assert.equal(query.params[2], 3);
assert.equal(query.params[3], 5);
assert.ok(Date.parse(query.params[0]) > Date.now() - 8 * 86400000);

console.log("PASS  trending searches are aggregated from recent shared queries");
