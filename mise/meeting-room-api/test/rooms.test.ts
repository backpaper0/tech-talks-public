import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import { createApp, type Room } from "../src/app.ts";

// DB の代わりに、決まった会議室を返す差し替えを渡す
const rooms: Room[] = [
  { id: 1, name: "会議室 A", capacity: 6 },
  { id: 2, name: "会議室 B", capacity: 10 },
];
const server = createApp({ listRooms: async () => rooms });
let baseUrl = "";

before(async () => {
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const { port } = server.address() as AddressInfo;
  baseUrl = `http://localhost:${port}`;
});

after(() => {
  server.close();
});

test("GET /rooms は会議室の一覧を JSON で返す", async () => {
  const res = await fetch(`${baseUrl}/rooms`);

  assert.equal(res.status, 200);
  assert.match(res.headers.get("content-type") ?? "", /^application\/json/);
  assert.deepEqual(await res.json(), rooms);
});
