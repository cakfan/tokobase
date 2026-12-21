import { Database } from "bun:sqlite";
import { drizzle } from "drizzle-orm/bun-sqlite";
import * as schema from "../../../packages/db/src/schema";

const db = drizzle(new Database(":memory:"), { schema });
const q = db.select().from(schema.orders);
console.log("select", ["toSQL", "getSQL", "getQuery"].map((m) => `${m}=${typeof (q as any)[m]}`).join(" "));
const u = db.update(schema.orders).set({ status: "paid" });
console.log("update", ["toSQL", "getSQL", "getQuery"].map((m) => `${m}=${typeof (u as any)[m]}`).join(" "));
const result = db.run(u.getSQL());
console.log("run", result);
