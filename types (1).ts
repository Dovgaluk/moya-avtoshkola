export type Student = {
  id: string; fullName: string; phone: string; packageLessons: number; deletedAt?: string;
  drivenHours: number; archived: boolean; archiveWhenComplete?: boolean; paid: number; price: number; debtOverride?: number;
  category: string; comment: string; instructorId?: string; methodistId?: string; photoUri?: string; group?: string; startDate?: string; endDate?: string;
};
export type Expense = { id: string; date: string; category: string; amount: number; note: string; instructorId?: string; instructorName?: string };
export type Payment = { id: string; date: string; studentName: string; amount: number; note: string; studentId?: string; method?: string; kind?: 'course'|'additional'; instructorId?: string; instructorName?: string };
export type Instructor = { id: string; fullName: string; phone: string; car: string; plate: string; description: string; vehicleId?: string; vehicleIds?: string[]; photoUri?: string };
export type Methodist = { id: string; fullName: string; phone: string; address: string; room: string; description: string; photoUri?: string };
export type Vehicle = { id: string; name: string; plate: string; instructorId?: string; mileage: number; nextServiceMileage: number; serviceDate: string; notes: string; transmission?: 'МКПП'|'АКПП'; photoUri?: string };
export type SchoolRecord = { id: string; kind: 'Документ' | 'Экзамен'; title: string; studentId?: string; date: string; status: string; note: string };
export type ChatMessage = { id: string; chatId: string; sender: string; text: string; date: string; imageUri?: string };
export type ActivityLogEntry = { id: string; date: string; area: string; action: string; actor: string };
export type WorkSlot = { id: string; instructorId: string; date: string; time: string; reserved?: boolean };
export type Appointment = {
  id: string; date: string; time: string; duration: number; studentId: string;
  studentName: string; status: 'Запланировано' | 'Проведено' | 'Прогул' | 'Отменено'; note: string;
  instructorId?: string; lessonDeducted?: boolean; completedAt?: string; kind?: 'course'|'additional';
};
export type DailyCash = { date: string; openingBalance: number; instructorId?: string; instructorName?: string };
export type SchoolProfile = {
  legalForm?: string; fullName?: string; shortName?: string; inn?: string; ogrn?: string; kpp?: string;
  phone?: string; email?: string; website?: string; director?: string; directorPhone?: string; directorEmail?: string;
  legalAddress?: string; actualAddress?: string; trainingAddress?: string; bankName?: string; bik?: string;
  bankAccount?: string; correspondentAccount?: string; notes?: string; logoUri?: string;
};
export type AppData = {
  students: Student[]; expenses: Expense[]; payments: Payment[]; appointments: Appointment[];
  instructors?: Instructor[]; workSlots?: WorkSlot[]; publishedWorkSlots?: WorkSlot[]; scheduleMode?: 'editing'|'published'; methodists?: Methodist[];
  vehicles?: Vehicle[]; records?: SchoolRecord[]; messages?: ChatMessage[]; activityLog?: ActivityLogEntry[]; dailyCash?: DailyCash[]; school?: SchoolProfile; legacyImport150Done?: boolean;
};
