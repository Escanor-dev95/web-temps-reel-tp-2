import express from "express";
import cors from "cors";
import { Server } from "socket.io";
import {
  addParticipant,
  getParticipant,
  isPseudoTaken,
  removeParticipant,
  setParticipantRoom,
} from "./participants";
import { getRoomPresence, ROOMS } from "./rooms";

const app = express();
app.use(cors());
app.use(express.json());

const PORT = Number(process.env.PORT) || 3001;

export const server = app.listen(PORT, () =>
  console.log(`http://localhost:${PORT}`));

const io = new Server(server, {
  cors: { origin: "*" },
});

io.use((socket, next) => {
  const pseudo = socket.handshake.auth.pseudo;
  if (typeof pseudo !== "string" || pseudo.trim() === "") {
    return next(new Error("Pseudo requis"));
  }
  if (isPseudoTaken(pseudo)) {
    return next(new Error("Pseudo déjà pris"));
  }
  next();
});

io.on("connection", (socket) => {
  const pseudo = socket.handshake.auth.pseudo as string;
  addParticipant(socket.id, pseudo);
  console.log("Connecté :", pseudo);

  socket.emit("rooms:list", ROOMS);

  socket.on("room:join", (room: string) => {
    if (!ROOMS.includes(room)) return;

    const participant = getParticipant(socket.id);
    if (!participant) return;

    const previousRoom = participant.room;
    if (previousRoom === room) return;

    if (previousRoom) socket.leave(previousRoom);
    socket.join(room);
    setParticipantRoom(socket.id, room);

    if (previousRoom) {
      io.to(previousRoom).emit("room:participants", getRoomPresence(io, previousRoom));
    }
    io.to(room).emit("room:participants", getRoomPresence(io, room));
  });

  socket.on("room:leave", () => {
    const participant = getParticipant(socket.id);
    const room = participant?.room;
    if (!room) return;

    socket.leave(room);
    setParticipantRoom(socket.id, null);
    io.to(room).emit("room:participants", getRoomPresence(io, room));
  });

  socket.on("disconnect", () => {
    const room = getParticipant(socket.id)?.room ?? null;
    removeParticipant(socket.id);
    console.log("Parti :", pseudo);

    if (room) {
      io.to(room).emit("room:participants", getRoomPresence(io, room));
    }
  });
});
