import type { Server } from "socket.io";
import { getParticipant } from "./participants";

export const ROOMS: string[] = ["Salle A", "Salle B", "Salle C"];

export function getRoomPresence(io: Server, room: string): string[] {
  const socketIds = io.sockets.adapter.rooms.get(room);
  if (!socketIds) return [];

  const pseudos: string[] = [];
  for (const socketId of socketIds) {
    const participant = getParticipant(socketId);
    if (participant) pseudos.push(participant.pseudo);
  }
  return pseudos;
}
