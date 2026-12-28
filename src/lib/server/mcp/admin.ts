export const isPending = (row: { requestedAt: Date; decidedAt: Date | null }) =>
	row.decidedAt === null || row.decidedAt < row.requestedAt;
