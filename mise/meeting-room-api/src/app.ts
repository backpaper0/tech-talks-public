import { createServer, type Server } from "node:http";

export type Room = {
  id: number;
  name: string;
  capacity: number;
};

// DB へのアクセス。dev では pg を使う実装を、テストでは DB なしの差し替えを渡す
export type RoomRepository = {
  listRooms(): Promise<Room[]>;
};

export function createApp(roomRepository: RoomRepository): Server {
  return createServer(async (req, res) => {
    if (req.method === "GET" && req.url === "/rooms") {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify(await roomRepository.listRooms()));
      return;
    }
    res.writeHead(404).end();
  });
}
