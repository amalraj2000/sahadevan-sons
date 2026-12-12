import { scriptClient } from "./env.mts";
import { runMigrations } from "../lib/migrations.ts";

const applied = await runMigrations(scriptClient());
console.log(applied.length ? `Applied: ${applied.join(", ")}` : "Database is up to date.");
