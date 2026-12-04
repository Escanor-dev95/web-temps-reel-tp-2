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
import {
  closePoll,
  getPollForRoom,
  getResults,
  hasVoted,
  openPoll,
  recordVote,
} from "./polls";
import type { Poll } from "./types";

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

type PollOpenRequest = { room: string; question: string; choices: string[] };
type PollCloseRequest = { room: string };
type PollActionResponse = { ok: true; poll: Poll } | { ok: false; reason: string };
type PollVoteRequest = { choice: string };
type PollVoteResponse = { ok: true } | { ok: false; reason: string };

const admin = io.of("/admin");

admin.use((socket, next) => {
  const token = socket.handshake.auth.token;
  if (token !== process.env.ADMIN_TOKEN) {
    return next(new Error("unauthorized"));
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

    const poll = getPollForRoom(room);
    if (poll?.open) {
      socket.emit("poll:open", { poll, results: getResults(poll) });
    }
  });

  socket.on("room:leave", () => {
    const participant = getParticipant(socket.id);
    const room = participant?.room;
    if (!room) return;

    socket.leave(room);
    setParticipantRoom(socket.id, null);
    io.to(room).emit("room:participants", getRoomPresence(io, room));
  });

  socket.on(
    "poll:vote",
    ({ choice }: PollVoteRequest, ack: (response: PollVoteResponse) => void) => {
      const participant = getParticipant(socket.id);
      const room = participant?.room;
      if (!participant || !room) {
        return ack({ ok: false, reason: "Participant hors de la salle" });
      }

      const poll = getPollForRoom(room);
      if (!poll || !poll.open) {
        return ack({ ok: false, reason: "Sondage clos" });
      }

      if (!poll.choices.includes(choice)) {
        return ack({ ok: false, reason: "Choix inconnu" });
      }

      if (hasVoted(poll.id, participant.pseudo)) {
        return ack({ ok: false, reason: "Vote déjà fait" });
      }

      recordVote({ pollId: poll.id, pseudo: participant.pseudo, choice });
      ack({ ok: true });

      const results = getResults(poll);
      io.to(room).emit("poll:results", { poll, results });
      admin.emit("poll:results", { poll, results });
    },
  );

  socket.on("disconnect", () => {
    const room = getParticipant(socket.id)?.room ?? null;
    removeParticipant(socket.id);
    console.log("Parti :", pseudo);

    if (room) {
      io.to(room).emit("room:participants", getRoomPresence(io, room));
    }
  });
});

admin.on("connection", (socket) => {
  socket.emit("rooms:list", ROOMS);

  socket.on(
    "poll:open",
    ({ room, question, choices }: PollOpenRequest, ack: (response: PollActionResponse) => void) => {
      if (!ROOMS.includes(room)) {
        return ack({ ok: false, reason: "Salle inconnue" });
      }
      if (question.trim() === "") {
        return ack({ ok: false, reason: "Question requise" });
      }
      if (choices.length < 2 || choices.length > 4) {
        return ack({ ok: false, reason: "2 à 4 choix sont requis" });
      }

      const existing = getPollForRoom(room);
      if (existing?.open) {
        return ack({ ok: false, reason: "Un sondage est déjà ouvert dans cette salle" });
      }

      const poll = openPoll(room, question, choices);
      ack({ ok: true, poll });
      io.to(room).emit("poll:open", { poll, results: getResults(poll) });
    },
  );

  socket.on(
    "poll:close",
    ({ room }: PollCloseRequest, ack: (response: PollActionResponse) => void) => {
      const poll = getPollForRoom(room);
      if (!poll || !poll.open) {
        return ack({ ok: false, reason: "Aucun sondage ouvert dans cette salle" });
      }

      closePoll(room);
      ack({ ok: true, poll });
      io.to(room).emit("poll:close", { poll, results: getResults(poll) });
    },
  );
});
