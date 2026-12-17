export type Student = {
  id: string; fullName: string; phone: string; packageLessons: number;
  drivenHours: number; archived: boolean; paid: number; price: number;
  category: string; comment: string;
};
export type Expense = { id: string; date: string; category: string; amount: number; note: string };
export type Payment = { id: string; date: string; studentName: string; amount: number; note: string };
export type AppData = { students: Student[]; expenses: Expense[]; payments: Payment[] };
