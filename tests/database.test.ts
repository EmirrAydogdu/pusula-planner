import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
let db: PGlite;
const alice = "00000000-0000-4000-8000-000000000001",
  bob = "00000000-0000-4000-8000-000000000002";
async function asUser(id: string) {
  await db.exec("reset role; set role authenticated;");
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [id]);
}
async function addGoal(id: string, owner = alice, extra = "") {
  await db.exec(
    `insert into public.goals(id, "userId", title ${extra ? ', "parentGoalId"' : ""}) values ('${id}', '${owner}', 'Goal' ${extra ? `, '${extra}'` : ""})`,
  );
}
const g1 = "00000000-0000-4000-8000-000000000011",
  g2 = "00000000-0000-4000-8000-000000000012",
  t1 = "00000000-0000-4000-8000-000000000021",
  t2 = "00000000-0000-4000-8000-000000000022",
  c1 = "00000000-0000-4000-8000-000000000031";
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create schema auth;
    create table auth.users(id uuid primary key, raw_user_meta_data jsonb default '{}');
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth, public to authenticated; grant execute on function auth.uid() to authenticated;`);
  await db.exec(
    readFileSync(
      new URL(
        "../supabase/migrations/202701010001_planner.sql",
        import.meta.url,
      ),
      "utf8",
    ),
  );
});
beforeEach(async () => {
  await db.exec(
    `reset role; truncate auth.users cascade; insert into auth.users(id) values ('${alice}'), ('${bob}');`,
  );
});
afterAll(async () => {
  await db?.close();
});
describe("migration and row-level security", () => {
  it("creates profiles and keeps users' reads and writes isolated", async () => {
    await asUser(alice);
    await addGoal(g1);
    expect((await db.query("select * from public.profiles")).rows).toHaveLength(
      1,
    );
    await asUser(bob);
    expect((await db.query("select * from public.goals")).rows).toHaveLength(0);
    await db.exec(
      `update public.goals set title = 'Changed' where id = '${g1}'; delete from public.goals where id = '${g1}';`,
    );
    await expect(addGoal(g2, alice)).rejects.toThrow();
    await asUser(alice);
    expect(
      (await db.query<{ title: string }>("select title from public.goals"))
        .rows[0].title,
    ).toBe("Goal");
  });
  it("rejects cross-owner category, goal, and parent relationships", async () => {
    await asUser(alice);
    await addGoal(g1);
    await db.exec(
      `insert into public.categories(id,"userId",name) values ('${c1}','${alice}','A'); insert into public.tasks(id,"userId",title) values ('${t1}','${alice}','Task');`,
    );
    await asUser(bob);
    await expect(
      db.exec(
        `insert into public.goals("userId",title,"categoryId") values ('${bob}','X','${c1}')`,
      ),
    ).rejects.toThrow();
    await expect(
      db.exec(
        `insert into public.tasks("userId",title,"goalId") values ('${bob}','X','${g1}')`,
      ),
    ).rejects.toThrow();
    await expect(
      db.exec(
        `insert into public.tasks("userId",title,"parentTaskId") values ('${bob}','X','${t1}')`,
      ),
    ).rejects.toThrow();
  });
  it("prevents goal and task cycles", async () => {
    await asUser(alice);
    await addGoal(g1);
    await addGoal(g2, alice, g1);
    await expect(
      db.exec(
        `update public.goals set "parentGoalId"='${g2}' where id='${g1}'`,
      ),
    ).rejects.toThrow();
    await db.exec(
      `insert into public.tasks(id,"userId",title) values ('${t1}','${alice}','A'); insert into public.tasks(id,"userId",title,"parentTaskId") values ('${t2}','${alice}','B','${t1}');`,
    );
    await expect(
      db.exec(
        `update public.tasks set "parentTaskId"='${t2}' where id='${t1}'`,
      ),
    ).rejects.toThrow();
  });
  it("reorders siblings atomically and denies foreign task IDs", async () => {
    await asUser(alice);
    await db.exec(
      `insert into public.tasks(id,"userId",title) values ('${t1}','${alice}','A'), ('${t2}','${alice}','B')`,
    );
    await db.query("select public.reorder_tasks($1::uuid[])", [[t2, t1]]);
    expect(
      (
        await db.query<{ id: string }>(
          "select id from public.tasks order by position",
        )
      ).rows.map((row) => row.id),
    ).toEqual([t2, t1]);
    await expect(
      db.query("select public.reorder_tasks($1::uuid[])", [[t1, t1]]),
    ).rejects.toThrow();
    await asUser(bob);
    await expect(
      db.query("select public.reorder_tasks($1::uuid[])", [[t1, t2]]),
    ).rejects.toThrow();
  });
  it("preserves records on category deletion and cascades goal descendants", async () => {
    await asUser(alice);
    await db.exec(
      `insert into public.categories(id,"userId",name) values ('${c1}','${alice}','A')`,
    );
    await addGoal(g1);
    await addGoal(g2, alice, g1);
    await db.exec(
      `update public.goals set "categoryId"='${c1}'; insert into public.tasks(id,"userId",title,"goalId") values ('${t1}','${alice}','A','${g2}'); delete from public.categories where id='${c1}'`,
    );
    expect(
      (
        await db.query<{ categoryId: string | null }>(
          'select "categoryId" from public.goals',
        )
      ).rows.every((row) => row.categoryId === null),
    ).toBe(true);
    await db.exec(`delete from public.goals where id='${g1}'`);
    expect((await db.query("select * from public.tasks")).rows).toHaveLength(0);
    expect((await db.query("select * from public.goals")).rows).toHaveLength(0);
  });
  it("validates task parent goal consistency, dates and time zones", async () => {
    await asUser(alice);
    await addGoal(g1);
    await db.exec(
      `insert into public.tasks(id,"userId",title,"goalId") values ('${t1}','${alice}','A','${g1}')`,
    );
    await expect(
      db.exec(
        `insert into public.tasks("userId",title,"parentTaskId") values ('${alice}','B','${t1}')`,
      ),
    ).rejects.toThrow();
    await expect(
      db.exec(
        `insert into public.tasks("userId",title,"startsAt","endsAt") values ('${alice}','B','2027-02-01','2027-01-01')`,
      ),
    ).rejects.toThrow();
    await expect(
      db.exec(
        `update public.profiles set "timeZone"='Not/AZone' where id='${alice}'`,
      ),
    ).rejects.toThrow();
  });
});
