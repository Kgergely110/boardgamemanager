import { Prisma } from "@prisma/client";

export function emptyClosedGameNightWhere(id?: string): Prisma.GameNightWhereInput {
  return {
    ...(id ? { id } : {}),
    endedAt: { not: null },
    playLogs: { none: {} },
    ongoingGames: { none: {} },
  };
}
