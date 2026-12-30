import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const migrationUrl = new URL("../supabase/migrations/202612300001_initial_schema.sql", import.meta.url);

test("all cloud business tables have row-level security enabled", async () => {
  const sql = await readFile(migrationUrl, "utf8");
  const tables = ["workspaces","workspace_members","business_profiles","catalogue_items","customers","quotes","quote_items","payments","expenses","audit_events"];
  for (const table of tables) {
    assert.match(sql, new RegExp("create table public\\." + table + "\\b", "i"));
    assert.match(sql, new RegExp("alter table public\\." + table + " enable row level security", "i"));
  }
});

test("quote and customer relations include workspace identity", async () => {
  const sql = await readFile(migrationUrl, "utf8");
  assert.match(sql, /foreign key\(quote_id,workspace_id\) references public\.quotes\(id,workspace_id\)/i);
  assert.match(sql, /foreign key\(customer_id,workspace_id\) references public\.customers\(id,workspace_id\)/i);
});

test("browser files do not contain privileged backend credentials", async () => {
  for (const path of ["../app.html","../src/main.js","../src/core/storage.js"]) {
    const source = await readFile(new URL(path, import.meta.url), "utf8");
    assert.doesNotMatch(source, /service_role|SUPABASE_SERVICE_ROLE_KEY|postgres(?:ql)?:\/\//i);
  }
});
