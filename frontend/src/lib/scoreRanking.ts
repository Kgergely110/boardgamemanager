export function rankByScore<T extends { score: string }>(
  participants: readonly T[],
): Array<T & { placement: string }> {
  const scoredParticipants = participants.flatMap((participant, index) => {
    if (!participant.score.trim()) return [];
    const score = Number(participant.score);
    return Number.isFinite(score) ? [{ index, score }] : [];
  }).sort((left, right) => right.score - left.score || left.index - right.index);

  const places = new Map<number, number>();
  let previousScore: number | undefined;
  let place = 0;
  scoredParticipants.forEach((participant, index) => {
    if (index === 0 || participant.score !== previousScore) place = index + 1;
    places.set(participant.index, place);
    previousScore = participant.score;
  });

  return participants.map((participant, index) => {
    const participantPlace = places.get(index);
    return { ...participant, placement: participantPlace ? String(participantPlace) : "" };
  });
}
