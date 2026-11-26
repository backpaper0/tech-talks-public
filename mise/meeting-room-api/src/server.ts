import pg from "pg";
import { createApp, type Room } from "./app.ts";

// 接続情報は mise.toml の [env] から。パスワードは mise が許可したタスクにだけ渡す DB_PASSWORD から
const pool = new pg.Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.DB_USER,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
});

const server = createApp({
  async listRooms() {
    const { rows } = await pool.query<Room>(
      "SELECT id, name, capacity FROM rooms ORDER BY id",
    );
    return rows;
  },
});

server.listen(3000, () => {
  console.log("listening on :3000");
});
