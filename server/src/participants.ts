import type { Participant } from "./types";

const participants = new Map<string, Participant>();

export function isPseudoTaken(pseudo: string): boolean {
  for (const participant of participants.values()) {
    if (participant.pseudo === pseudo) return true;
  }
  return false;
}

export function addParticipant(socketId: string, pseudo: string): void {
  participants.set(socketId, { pseudo, room: null });
}

export function removeParticipant(socketId: string): void {
  participants.delete(socketId);
}

export function getParticipant(socketId: string): Participant | undefined {
  return participants.get(socketId);
}

export function setParticipantRoom(socketId: string, room: string | null): void {
  const participant = participants.get(socketId);
  if (participant) participant.room = room;
}
