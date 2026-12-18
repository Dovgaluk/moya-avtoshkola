export type Student = {
  id: string; fullName: string; phone: string; packageLessons: number;
  drivenHours: number; archived: boolean; paid: number; price: number;
  category: string; comment: string; instructorId?: string; methodistId?: string;
};
export type Expense = { id: string; date: string; category: string; amount: number; note: string };
export type Payment = { id: string; date: string; studentName: string; amount: number; note: string };
export type Instructor = { id: string; fullName: string; phone: string; car: string; plate: string; description: string };
export type WorkSlot = { id: string; instructorId: string; date: string; time: string };
export type Appointment = {
  id: string; date: string; time: string; duration: number; studentId: string;
  studentName: string; status: 'Запланировано' | 'Проведено' | 'Отменено'; note: string;
  instructorId?: string;
};
export type AppData = {
  students: Student[]; expenses: Expense[]; payments: Payment[]; appointments: Appointment[];
  instructors?: Instructor[]; workSlots?: WorkSlot[];
};
