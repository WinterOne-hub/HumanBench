import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { models } from '../lib/catalog.ts';
test('PostgreSQL permissions, public feed, revisions and deletion', async () => {
  const db = new PGlite();
  const a = '00000000-0000-4000-8000-000000000001',
    b = '00000000-0000-4000-8000-000000000002';
  try {
    await db.exec(`create role anon; create role authenticated;
      create schema auth; create table auth.users(id uuid primary key);
      insert into auth.users values ('${a}'),('${b}');
      create function auth.uid() returns uuid stable language sql as
        $$ select current_setting('test.uid',true)::uuid $$;
      grant usage on schema auth to authenticated,anon;`);
    await db.exec(readFileSync('supabase/schema.sql', 'utf8'));
    await db.exec(readFileSync('supabase/catalog.sql', 'utf8'));
    assert.deepEqual(
      (
        await db.query<{ id: string }>(
          'select id from models except select model_id from final_scores order by id',
        )
      ).rows.map((m) => m.id),
      models.map((m) => m.id).sort(),
    );
    const post = (uid: string, n: number) =>
      db.exec(`insert into reviews(user_id,model_id,nickname,stars,scenario,channel,duration,paid,recommend,body)
       values ('${uid}','gpt-5-5','Example',${n},'code',1,2,true,true,'test')
       on conflict(user_id,model_id) do update set stars=excluded.stars,user_id=excluded.user_id,model_id=excluded.model_id;`);
    await db.exec(`set role authenticated; set test.uid='${a}'`);
    await assert.rejects(() => post(b, 4), /row-level security/);
    await assert.rejects(() => post(a, 6), /check constraint/);
    await post(a, 4);
    await post(a, 2);
    const current = (await db.query<{ mine: boolean; stars: number }>('select * from review_feed')).rows;
    assert.equal(current.length, 1);
    assert.equal(current[0].mine, true);
    assert.equal(current[0].stars, 2);
    assert.ok(!('user_id' in current[0]));
    const previous = await db.query<{ snapshot: { stars: number } }>('select snapshot from review_history');
    assert.equal(previous.rows[0].snapshot.stars, 4);
    await db.exec(`set test.uid='${b}'`);
    assert.equal((await db.query('select * from review_history')).rows.length, 0);
    await db.exec('delete from reviews; update reviews set stars=5');
    assert.equal(
      (await db.query<{ mine: boolean; stars: number }>('select * from review_feed')).rows[0].stars,
      2,
    );
    assert.equal(
      (await db.query<{ mine: boolean; stars: number }>('select * from review_feed')).rows[0].mine,
      false,
    );
    await db.exec('set role anon');
    assert.equal(
      (await db.query<{ mine: boolean; stars: number }>('select * from review_feed')).rows.length,
      1,
    );
    await assert.rejects(() => db.query('select * from reviews'), /permission denied/);
    await assert.rejects(() => db.query('delete from review_feed'), /permission denied/);
    await db.exec(
      "reset role; update review_history set snapshot=jsonb_set(snapshot,'{updated_at}',to_jsonb(now()-interval '2 days')); select retire('gpt-5-5','Test',current_date,'https://example.org')",
    );
    await db.exec(`set role authenticated; set test.uid='${a}'`);
    await assert.rejects(() => post(a, 5), /row-level security/);
    await db.exec('delete from reviews');
    assert.equal(
      (await db.query<{ score: string }>("select score from final_scores where model_id='gpt-5-5'")).rows[0]
        .score,
      '8.0',
    );
    assert.equal((await db.query('select * from review_history')).rows.length, 0);
    assert.equal(
      (await db.query<{ mine: boolean; stars: number }>('select * from review_feed')).rows.length,
      0,
    );
  } finally {
    await db.close();
  }
});
