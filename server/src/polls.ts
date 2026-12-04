import type { Poll, Vote } from "./types";

const pollsByRoom = new Map<string, Poll>();
const votes: Vote[] = [];
let nextId = 1;

export function getPollForRoom(room: string): Poll | undefined {
  return pollsByRoom.get(room);
}

export function openPoll(room: string, question: string, choices: string[]): Poll {
  const poll: Poll = { id: nextId++, room, question, choices, open: true };
  pollsByRoom.set(room, poll);
  return poll;
}

export function closePoll(room: string): Poll | undefined {
  const poll = pollsByRoom.get(room);
  if (!poll) return undefined;
  poll.open = false;
  return poll;
}

export function hasVoted(pollId: number, pseudo: string): boolean {
  return votes.some((vote) => vote.pollId === pollId && vote.pseudo === pseudo);
}

export function recordVote(vote: Vote): void {
  votes.push(vote);
}

export function getResults(poll: Poll): Record<string, number> {
  const results: Record<string, number> = {};
  for (const choice of poll.choices) results[choice] = 0;
  for (const vote of votes) {
    if (vote.pollId === poll.id) results[vote.choice] = (results[vote.choice] ?? 0) + 1;
  }
  return results;
}
