// Integration tests: run with a loaded retail_inventory_db and a valid .env  ->  npm test
const test = require("node:test");
const assert = require("node:assert");
require("dotenv").config();
const app = require("../app");
const db = require("../config/db");

let server, base;
test.before(async () => {
  await new Promise((r) => { server = app.listen(0, r); });
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(async () => { server.close(); await db.end(); });

const get = async (p) => { const r = await fetch(base + p); return { status: r.status, body: await r.json() }; };
const post = async (p, b) => { const r = await fetch(base + p, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) }); return { status: r.status, body: await r.json() }; };

test("list endpoints return arrays", async () => {
  for (const p of ["/api/products", "/api/inventory", "/api/sales", "/api/suppliers", "/api/stores", "/api/category", "/api/reorder-recommendations"]) {
    const r = await get(p); assert.strictEqual(r.status, 200, p); assert.ok(Array.isArray(r.body), p);
  }
});
test("reorder recommendations carry a valid status and non-negative quantity", async () => {
  const { body } = await get("/api/reorder-recommendations");
  assert.ok(body.length > 0);
  for (const x of body) {
    assert.ok(["REORDER NOW", "PLAN REORDER", "HEALTHY"].includes(x.recommendation_status));
    assert.ok(x.suggested_order_quantity >= 0);
  }
});
test("inventory status values are valid", async () => {
  const { body } = await get("/api/inventory");
  for (const x of body) assert.ok(["OUT OF STOCK", "LOW STOCK", "NORMAL", "OVERSTOCK"].includes(x.stock_status));
});
test("sale validation rejects bad input", async () => {
  assert.strictEqual((await post("/api/sales", { product_id: 1 })).status, 400);
  assert.strictEqual((await post("/api/sales", { product_id: 1, store_id: 1, quantity: -1, unit_price: 10 })).status, 400);
  assert.strictEqual((await post("/api/sales", { product_id: 1, store_id: 1, quantity: 1, unit_price: 10, discount: -1 })).status, 400);
});
test("sale above stock is rejected and stock is unchanged", async () => {
  const [[before]] = await db.query("SELECT current_stock FROM inventory WHERE product_id=1 AND store_id=1");
  const r = await post("/api/sales", { product_id: 1, store_id: 1, quantity: 999999, unit_price: 10 });
  assert.strictEqual(r.status, 400);
  const [[after]] = await db.query("SELECT current_stock FROM inventory WHERE product_id=1 AND store_id=1");
  assert.strictEqual(after.current_stock, before.current_stock);
});
test("unknown route returns 404 JSON", async () => {
  assert.strictEqual((await get("/api/does-not-exist")).status, 404);
});
