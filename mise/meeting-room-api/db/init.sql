-- 初期データ。DB を初めて起動したときに postgres のイメージが実行する
CREATE TABLE rooms (
  id integer PRIMARY KEY,
  name text NOT NULL,
  capacity integer NOT NULL
);

INSERT INTO rooms (id, name, capacity) VALUES
  (1, '会議室 A', 6),
  (2, '会議室 B', 10),
  (3, '会議室 C', 4);
