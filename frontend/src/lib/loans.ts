import { api } from "./api";
import { GameLoan, LoanDirection } from "../types";

interface LoanPage {
  data: GameLoan[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
}

export async function getActiveLoans(direction: LoanDirection): Promise<GameLoan[]> {
  const pageSize = 100;
  const firstPage = await api.get<LoanPage>(
    `/loans?direction=${direction}&status=ACTIVE&page=1&pageSize=${pageSize}`,
  );
  const loans = [...firstPage.data.data];
  for (let page = 2; page <= firstPage.data.pagination.totalPages; page += 1) {
    const response = await api.get<LoanPage>(
      `/loans?direction=${direction}&status=ACTIVE&page=${page}&pageSize=${pageSize}`,
    );
    loans.push(...response.data.data);
  }
  return loans;
}
