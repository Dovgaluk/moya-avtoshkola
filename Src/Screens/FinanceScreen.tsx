import React, { useMemo, useState } from 'react';
import { useThemedStyles } from '../ThemeContext';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Expense, Payment, Student, Instructor } from '../types';
import DatePickerField from '../Components/DatePickerField';
import { exportExcel, exportWord } from '../Lib/export';

type Props = {
  mode: 'cash' | 'expenses';
  payments: Payment[];
  expenses: Expense[];
  students: Student[];
  instructors: Instructor[];
  onStudentsChange: (items: Student[]) => void;
  onPaymentsChange: (items: Payment[]) => void;
  onExpensesChange: (items: Expense[]) => void;
  theme?: 'dark'|'light';
  dailyCash?: {date:string;openingBalance:number;instructorId?:string}[];
};

const today = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const expenseCategories = ['Газ', 'Бензин', 'Масло', 'Мойка автомобиля', 'Ремонт автомобиля', 'Разное'];

export default function FinanceScreen({
  mode,
  payments,
  expenses,
  students,
  instructors,
  onStudentsChange,
  onPaymentsChange,
  onExpensesChange,
  theme = 'dark',
  dailyCash = [],
}: Props) {
  const themedStyles = useThemedStyles(styles);
  const dark = theme === 'dark';
  const isCash = mode === 'cash';
  const [date, setDate] = useState(today());
  const [from,setFrom]=useState(today());const [to,setTo]=useState(today());
  const [amount, setAmount] = useState('');
  const [studentId, setStudentId] = useState('');
  const selectedStudent = students.find((student) => student.id === studentId && !student.archived&&!student.deletedAt);
  const [category, setCategory] = useState(expenseCategories[0]);
  const [expenseInstructorId,setExpenseInstructorId]=useState('');
  const [note, setNote] = useState('');
  const [paymentModal,setPaymentModal]=useState(false);
  const [studentPickerOpen,setStudentPickerOpen]=useState(false);
  const [extraOpen,setExtraOpen]=useState(false);
  const [extraLast,setExtraLast]=useState(''); const [extraFirst,setExtraFirst]=useState(''); const [extraMiddle,setExtraMiddle]=useState(''); const [extraPhone,setExtraPhone]=useState(''); const [extraAmount,setExtraAmount]=useState(''); const [extraInstructorId,setExtraInstructorId]=useState('');
  const [studentSearch,setStudentSearch]=useState('');
  const [paymentMethod,setPaymentMethod]=useState('Наличные');
  const [paymentKind,setPaymentKind]=useState<'course'|'additional'>('course');
  const [paymentInstructorId,setPaymentInstructorId]=useState('');
  const [filterInstructorId,setFilterInstructorId]=useState('');const [instructorPickerPurpose,setInstructorPickerPurpose]=useState<''|'extra'|'expense'|'filter'>('');

  const list = useMemo(
    () => (isCash ? payments.filter(item=>item.date>=from&&item.date<=to&&(!filterInstructorId||(item.instructorId||students.find(st=>st.id===item.studentId||st.fullName===item.studentName)?.instructorId)===filterInstructorId)) : expenses.filter(item=>item.date>=from&&item.date<=to&&(!filterInstructorId||item.instructorId===filterInstructorId||instructors.find(i=>i.fullName===item.instructorName)?.id===filterInstructorId))),
    [isCash,payments,expenses,students,instructors,from,to,filterInstructorId],
  );
  const total = list.reduce((sum, item) => sum + item.amount, 0);

  const save = () => {
    const value = Number(amount.replace(',', '.'));
    if (!Number.isFinite(value) || value <= 0) {
      Alert.alert('Проверьте сумму', 'Введите сумму больше нуля.');
      return;
    }
    if (!isCash && !expenseInstructorId) { Alert.alert('Укажите сотрудника','Выберите инструктора, который совершил расход.'); return; }
    if (isCash && !selectedStudent) {
      Alert.alert('Выберите ученика', 'Выберите ученика из списка.');
      return;
    }

    if (isCash) {
      const assignedInstructor=instructors.find(x=>x.id===selectedStudent!.instructorId);
      const actualInstructorId=paymentKind==='additional'?paymentInstructorId:selectedStudent!.instructorId||'';
      const actualInstructor=instructors.find(x=>x.id===actualInstructorId);
      if(paymentKind==='additional'&&!paymentInstructorId){Alert.alert('Укажите инструктора','Выберите инструктора, который фактически провёл дополнительное занятие.');return;}
      const payment: Payment = {id:`${Date.now()}-${Math.random().toString(36).slice(2,7)}`,date,studentName:selectedStudent!.fullName,studentId:selectedStudent!.id,amount:value,note:note.trim(),method:paymentMethod,kind:paymentKind,instructorId:actualInstructorId||undefined,instructorName:(actualInstructor||assignedInstructor)?.fullName};
      onPaymentsChange([payment,...payments]);
      if(paymentKind==='course')onStudentsChange(students.map(student=>student.id===selectedStudent!.id?{...student,paid:Math.max(0,Number(student.paid||0))+value}:student));
      setStudentId('');
    } else {
      const expense: Expense = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        date,
        category,
        amount: value,
        note: note.trim(),
        instructorId: expenseInstructorId,
        instructorName: instructors.find(x=>x.id===expenseInstructorId)?.fullName || '',
      };
      onExpensesChange([expense, ...expenses]);
    }
    setAmount('');
    setNote('');
    if(!isCash)setExpenseInstructorId('');
    Alert.alert('Сохранено', isCash ? 'Оплата добавлена в кассу.' : 'Расход добавлен.');
  };

  const remove = (id: string) => {
    Alert.alert('Удалить запись?', 'Эту запись нельзя будет восстановить.', [
      { text: 'Отмена', style: 'cancel' },
      {
        text: 'Удалить',
        style: 'destructive',
        onPress: () => {
          if (isCash) {
            const payment = payments.find((item) => item.id === id);
            onPaymentsChange(payments.filter((item) => item.id !== id));
            if(payment&&payment.kind!=='additional')onStudentsChange(students.map(student=>student.id===payment.studentId||(!payment.studentId&&student.fullName===payment.studentName)?{...student,paid:Math.max(0,Number(student.paid||0)-payment.amount)}:student));
          } else onExpensesChange(expenses.filter((item) => item.id !== id));
        },
      },
    ]);
  };

  return (
    <View style={[themedStyles.screen,dark&&{backgroundColor:'#101114'}]}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={themedStyles.content} automaticallyAdjustKeyboardInsets>
        <Text style={[themedStyles.title,dark&&{color:'#f8fafc'}]}>{isCash ? 'Касса' : 'Расходы'}</Text>
        <Text style={[themedStyles.label,dark&&{color:'#cbd5e1'}]}>Фильтр по инструктору</Text><TouchableOpacity onPress={()=>setInstructorPickerPurpose('filter')} style={[themedStyles.input,dark&&{backgroundColor:'#24262c',borderColor:'#3b4049'}]}><Text style={{color:dark?'#f8fafc':'#1f2937',fontWeight:'800'}}>{instructors.find(x=>x.id===filterInstructorId)?.fullName||'Все кассы'}  ⌄</Text></TouchableOpacity>
        <Text style={[themedStyles.label,dark&&{color:'#cbd5e1'}]}>Период для просмотра</Text><View style={themedStyles.rangeRow}><TouchableOpacity onPress={()=>{setFrom(today());setTo(today())}} style={themedStyles.rangeChip}><Text style={themedStyles.rangeChipText}>Сегодня</Text></TouchableOpacity><TouchableOpacity onPress={()=>{const d=new Date();const a=new Date(d);a.setDate(d.getDate()-((d.getDay()+6)%7));setFrom(`${a.getFullYear()}-${String(a.getMonth()+1).padStart(2,'0')}-${String(a.getDate()).padStart(2,'0')}`);setTo(today())}} style={themedStyles.rangeChip}><Text style={themedStyles.rangeChipText}>Неделя</Text></TouchableOpacity><TouchableOpacity onPress={()=>{const d=new Date();setFrom(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-01`);setTo(today())}} style={themedStyles.rangeChip}><Text style={themedStyles.rangeChipText}>Месяц</Text></TouchableOpacity></View><DatePickerField label="С" value={from} onChange={setFrom} dark={dark}/><DatePickerField label="По" value={to} onChange={setTo} dark={dark}/>{!isCash&&<DatePickerField label="Дата нового расхода" value={date} onChange={setDate} dark={dark}/>}
        {isCash&&<View style={[themedStyles.totalCard,dark&&{backgroundColor:'#24262c',borderWidth:1,borderColor:'#3b4049'}]}><Text style={[themedStyles.totalLabel,dark&&{color:'#facc15'}]}>Остаток кассы на начало дня</Text><Text style={[themedStyles.total,dark&&{color:'#f8fafc'}]}>{dailyCash.filter(x=>x.date===today()&&(!filterInstructorId||x.instructorId===filterInstructorId)).reduce((n,x)=>n+(Number(x.openingBalance)||0),0).toLocaleString('ru-RU')} ₽</Text></View>}
        <View style={[themedStyles.totalCard,dark&&{backgroundColor:'#24262c',borderWidth:1,borderColor:'#3b4049'}]}>
          <Text style={[themedStyles.totalLabel,dark&&{color:'#facc15'}]}>{isCash ? 'Поступления за выбранный период' : 'Расходы за выбранный период'}</Text>
          <Text style={[themedStyles.total,dark&&{color:'#f8fafc'}]}>{total.toLocaleString('ru-RU')} ₽</Text>
        </View>

        <View style={{flexDirection:'row',gap:8,marginTop:10}}><TouchableOpacity style={[themedStyles.saveButton,{flex:1}]} onPress={()=>exportExcel(isCash?'Отчёт по кассе':'Отчёт по расходам',`${from.split('-').reverse().join('.')} — ${to.split('-').reverse().join('.')}`,list.map(item=>isCash?({'Дата':item.date.split('-').reverse().join('.'),'Ученик':(item as Payment).studentName,'Способ':(item as Payment).method||'','Назначение':(item as Payment).kind==='additional'?'Доп. занятие':'Основной курс','Инструктор':(item as Payment).instructorName||'','Сумма':item.amount,'Комментарий':item.note}):({'Дата':item.date.split('-').reverse().join('.'),'Категория':(item as Expense).category,'Ответственный':(item as Expense).instructorName||'','Сумма':item.amount,'Комментарий':item.note})),{Всего:`${total} ₽`,Записей:list.length}).catch(()=>Alert.alert('Ошибка','Не удалось сформировать Excel-файл.'))}><Text style={themedStyles.saveText}>Excel</Text></TouchableOpacity><TouchableOpacity style={[themedStyles.saveButton,{flex:1,backgroundColor:'#303640'}]} onPress={()=>exportWord(isCash?'Отчёт по кассе':'Отчёт по расходам',`${from.split('-').reverse().join('.')} — ${to.split('-').reverse().join('.')}`,list.map(item=>isCash?({'Дата':item.date.split('-').reverse().join('.'),'Ученик':(item as Payment).studentName,'Способ':(item as Payment).method||'','Назначение':(item as Payment).kind==='additional'?'Доп. занятие':'Основной курс','Инструктор':(item as Payment).instructorName||'','Сумма':item.amount,'Комментарий':item.note}):({'Дата':item.date.split('-').reverse().join('.'),'Категория':(item as Expense).category,'Ответственный':(item as Expense).instructorName||'','Сумма':item.amount,'Комментарий':item.note})),{Всего:`${total} ₽`,Записей:list.length}).catch(()=>Alert.alert('Ошибка','Не удалось сформировать Word-файл.'))}><Text style={themedStyles.saveText}>Word</Text></TouchableOpacity></View>

        {isCash ? <View style={{flexDirection:'row',gap:8}}><TouchableOpacity style={[themedStyles.saveButton,{flex:1}]} onPress={()=>{setDate(today());setAmount('');setNote('');setStudentId('');setPaymentMethod('Наличные');setPaymentKind('course');setPaymentInstructorId('');setPaymentModal(true)}}><Text style={themedStyles.saveText}>＋ Оплата курса</Text></TouchableOpacity><TouchableOpacity style={[themedStyles.saveButton,{flex:1,backgroundColor:'#303640'}]} onPress={()=>{setExtraLast('');setExtraFirst('');setExtraMiddle('');setExtraPhone('');setExtraAmount('');setExtraInstructorId('');setExtraOpen(true)}}><Text style={themedStyles.saveText}>＋ Доп. занятие</Text></TouchableOpacity></View> : <View style={[themedStyles.form,dark&&{backgroundColor:'#1b1d22',borderWidth:1,borderColor:'#30343b'}]}>
          <Text style={[themedStyles.formTitle,dark&&{color:'#f8fafc'}]}>Добавить расход</Text>
          <Text style={[themedStyles.label,dark&&{color:'#cbd5e1'}]}>Кто совершил расход? (обязательно)</Text>
          <TouchableOpacity onPress={()=>setInstructorPickerPurpose('expense')} style={[themedStyles.input,dark&&{backgroundColor:'#24262c',borderColor:'#3b4049'}]}><Text style={{color:dark?'#f8fafc':'#1f2937',fontWeight:'800'}}>{instructors.find(x=>x.id===expenseInstructorId)?.fullName||'Выбрать инструктора'}  ⌄</Text></TouchableOpacity>
          {instructors.length===0&&<Text style={[themedStyles.label,{color:'#dc2626'}]}>Сначала добавьте инструктора в разделе «Инструкторы».</Text>}
          <Text style={[themedStyles.label,dark&&{color:'#cbd5e1'}]}>Категория расхода</Text>
          <View style={themedStyles.categories}>{expenseCategories.map((item) => (<TouchableOpacity key={item} onPress={() => setCategory(item)} style={[themedStyles.category, category === item && themedStyles.categoryActive]}><Text style={[themedStyles.categoryText, category === item && themedStyles.categoryTextActive]}>{item}</Text></TouchableOpacity>))}</View>
          <Text style={[themedStyles.label,dark&&{color:'#cbd5e1'}]}>Сумма, ₽</Text>
          <TextInput value={amount} onChangeText={setAmount} style={[themedStyles.input,dark&&{backgroundColor:'#1b1d22',borderColor:'#30343b',color:'#f8fafc'}]} placeholder="Например, 1500" keyboardType="decimal-pad" />
          <Text style={[themedStyles.label,dark&&{color:'#cbd5e1'}]}>Комментарий (необязательно)</Text>
          <TextInput value={note} onChangeText={setNote} style={[themedStyles.input,dark&&{backgroundColor:'#1b1d22',borderColor:'#30343b',color:'#f8fafc'}]} placeholder="Комментарий" />
          <TouchableOpacity style={themedStyles.saveButton} onPress={save}><Text style={themedStyles.saveText}>💾 Сохранить расход</Text></TouchableOpacity>
        </View>}

        <Modal visible={studentPickerOpen} transparent animationType="fade" onRequestClose={()=>setStudentPickerOpen(false)}><View style={{flex:1,backgroundColor:'rgba(0,0,0,.72)',justifyContent:'center',padding:16}}><View style={[themedStyles.form,dark&&{backgroundColor:'#1b1d22',borderWidth:1,borderColor:'#facc15'}]}><View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}><Text style={[themedStyles.formTitle,dark&&{color:'#f8fafc'}]}>Выберите ученика</Text><TouchableOpacity onPress={()=>setStudentPickerOpen(false)}><Text style={{fontSize:22,color:'#94a3b8'}}>✕</Text></TouchableOpacity></View><TextInput value={studentSearch} onChangeText={setStudentSearch} placeholder="Поиск по ФИО" placeholderTextColor={dark?'#94a3b8':'#64748b'} style={[themedStyles.input,dark&&{backgroundColor:'#24262c',borderColor:'#3b4049',color:'#f8fafc'}]}/><ScrollView style={{maxHeight:380,marginTop:8}} keyboardShouldPersistTaps="handled">{students.filter(st=>!st.archived&&!st.deletedAt&&(!filterInstructorId||st.instructorId===filterInstructorId)&&st.fullName.toLowerCase().includes(studentSearch.trim().toLowerCase())).map(st=><TouchableOpacity key={st.id} onPress={()=>{setStudentId(st.id);setStudentPickerOpen(false);}} style={[themedStyles.studentChoice,studentId===st.id&&themedStyles.studentChoiceActive,{marginBottom:6}]}><Text style={[themedStyles.studentChoiceText,studentId===st.id&&themedStyles.studentChoiceTextActive]}>{st.fullName}</Text></TouchableOpacity>)}{students.filter(st=>!st.archived&&!st.deletedAt&&(!filterInstructorId||st.instructorId===filterInstructorId)&&st.fullName.toLowerCase().includes(studentSearch.trim().toLowerCase())).length===0&&<Text style={{color:dark?'#cbd5e1':'#64748b',padding:12}}>Ученики не найдены.</Text>}</ScrollView></View></View></Modal>
        <Modal visible={extraOpen} transparent animationType="slide" onRequestClose={()=>setExtraOpen(false)}><View style={{flex:1,backgroundColor:'rgba(0,0,0,.75)',justifyContent:'center',padding:14}}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{flexGrow:1,justifyContent:'center'}}><View style={[themedStyles.form,dark&&{backgroundColor:'#1b1d22',borderWidth:1,borderColor:'#facc15'}]}><Text style={[themedStyles.formTitle,dark&&{color:'#f8fafc'}]}>Разовое дополнительное занятие</Text><TextInput value={extraLast} onChangeText={setExtraLast} placeholder="Фамилия" style={[themedStyles.input,dark&&{backgroundColor:'#24262c',color:'#f8fafc'}]}/><TextInput value={extraFirst} onChangeText={setExtraFirst} placeholder="Имя" style={[themedStyles.input,dark&&{backgroundColor:'#24262c',color:'#f8fafc'}]}/><TextInput value={extraMiddle} onChangeText={setExtraMiddle} placeholder="Отчество" style={[themedStyles.input,dark&&{backgroundColor:'#24262c',color:'#f8fafc'}]}/><TextInput value={extraPhone} onChangeText={setExtraPhone} placeholder="Номер телефона" keyboardType="phone-pad" style={[themedStyles.input,dark&&{backgroundColor:'#24262c',color:'#f8fafc'}]}/><TextInput value={extraAmount} onChangeText={setExtraAmount} placeholder="Сумма занятия, ₽" keyboardType="decimal-pad" style={[themedStyles.input,dark&&{backgroundColor:'#24262c',color:'#f8fafc'}]}/><Text style={[themedStyles.label,dark&&{color:'#cbd5e1'}]}>Кто фактически провёл занятие?</Text><TouchableOpacity onPress={()=>setInstructorPickerPurpose('extra')} style={[themedStyles.input,dark&&{backgroundColor:'#24262c',borderColor:'#3b4049'}]}><Text style={{color:dark?'#f8fafc':'#1f2937',fontWeight:'800'}}>{instructors.find(i=>i.id===extraInstructorId)?.fullName||'Выбрать инструктора'}  ⌄</Text></TouchableOpacity><TouchableOpacity style={themedStyles.saveButton} onPress={()=>{const value=Number(extraAmount.replace(',','.'));const name=[extraLast,extraFirst,extraMiddle].map(x=>x.trim()).filter(Boolean).join(' ');const instructor=instructors.find(i=>i.id===extraInstructorId);if(!extraLast.trim()||!extraFirst.trim()||!extraPhone.trim()||!Number.isFinite(value)||value<=0||!instructor){Alert.alert('Проверьте форму','Заполните фамилию, имя, телефон, сумму и выберите инструктора.');return;}const payment:Payment={id:`${Date.now()}-${Math.random().toString(36).slice(2,7)}`,date:today(),studentName:name,amount:value,note:`Разовое дополнительное занятие · Телефон: ${extraPhone.trim()}`,method:'Наличные',kind:'additional',instructorId:instructor.id,instructorName:instructor.fullName};onPaymentsChange([payment,...payments]);setExtraOpen(false);Alert.alert('Сохранено','Разовое дополнительное занятие записано в кассу фактического инструктора. Карточка ученика и основной долг не изменены.');}}><Text style={themedStyles.saveText}>💾 Сохранить</Text></TouchableOpacity><TouchableOpacity style={[themedStyles.saveButton,{backgroundColor:'#303640'}]} onPress={()=>setExtraOpen(false)}><Text style={themedStyles.saveText}>Отмена</Text></TouchableOpacity></View></ScrollView></View></Modal>
        <Modal visible={!!instructorPickerPurpose} transparent animationType="fade" onRequestClose={()=>setInstructorPickerPurpose('')}><View style={{flex:1,backgroundColor:'rgba(0,0,0,.72)',justifyContent:'center',padding:16}}><View style={[themedStyles.form,dark&&{backgroundColor:'#1b1d22',borderWidth:1,borderColor:'#facc15'}]}><View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}><Text style={[themedStyles.formTitle,dark&&{color:'#f8fafc'}]}>Выбрать инструктора</Text><TouchableOpacity onPress={()=>setInstructorPickerPurpose('')}><Text style={{fontSize:22,color:'#94a3b8'}}>✕</Text></TouchableOpacity></View><ScrollView style={{maxHeight:390}}><TouchableOpacity onPress={()=>{if(instructorPickerPurpose==='filter')setFilterInstructorId('');if(instructorPickerPurpose==='expense')setExpenseInstructorId('');if(instructorPickerPurpose==='extra')setExtraInstructorId('');setInstructorPickerPurpose('')}} style={{padding:13,borderBottomWidth:1,borderColor:'#424b59'}}><Text style={{color:dark?'#f8fafc':'#1f2937',fontWeight:'800'}}>{instructorPickerPurpose==='filter'?'Все кассы':'Не выбрано'}</Text></TouchableOpacity>{instructors.map(person=><TouchableOpacity key={person.id} onPress={()=>{if(instructorPickerPurpose==='filter')setFilterInstructorId(person.id);if(instructorPickerPurpose==='expense')setExpenseInstructorId(person.id);if(instructorPickerPurpose==='extra')setExtraInstructorId(person.id);setInstructorPickerPurpose('')}} style={{padding:13,borderBottomWidth:1,borderColor:'#424b59'}}><Text style={{color:dark?'#f8fafc':'#1f2937',fontWeight:'700'}}>{person.fullName}</Text></TouchableOpacity>)}</ScrollView></View></View></Modal>
        <Modal visible={paymentModal} transparent animationType="slide" onRequestClose={()=>setPaymentModal(false)}><View style={{flex:1,backgroundColor:'rgba(0,0,0,0.72)',justifyContent:'center',padding:14}}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{flexGrow:1,justifyContent:'center'}}><View style={[themedStyles.form,dark&&{backgroundColor:'#1b1d22',borderWidth:1,borderColor:'#facc15'}]}><Text style={[themedStyles.formTitle,dark&&{color:'#f8fafc'}]}>Новая оплата</Text><Text style={[themedStyles.label,dark&&{color:'#cbd5e1'}]}>Ученик</Text><TouchableOpacity onPress={()=>{setStudentSearch('');setStudentPickerOpen(true);}} style={[themedStyles.input,dark&&{backgroundColor:'#24262c',borderColor:'#3b4049',justifyContent:'center'}]}><Text style={{color:selectedStudent?(dark?'#f8fafc':'#1f2937'):'#94a3b8',fontWeight:'700'}}>{selectedStudent?.fullName||'Выбрать ученика из списка'}  ⌄</Text></TouchableOpacity><DatePickerField label="Дата оплаты" value={date} onChange={setDate} dark={dark}/><Text style={[themedStyles.label,dark&&{color:'#cbd5e1'}]}>Сумма, ₽</Text><TextInput value={amount} onChangeText={setAmount} style={[themedStyles.input,dark&&{backgroundColor:'#24262c',borderColor:'#3b4049',color:'#f8fafc'}]} placeholder="Например, 5000" keyboardType="decimal-pad"/><Text style={[themedStyles.label,dark&&{color:'#cbd5e1'}]}>Способ оплаты</Text><View style={themedStyles.categories}>{['Наличные','Перевод','Карта','Другое'].map(x=><TouchableOpacity key={x} onPress={()=>setPaymentMethod(x)} style={[themedStyles.category,paymentMethod===x&&themedStyles.categoryActive]}><Text style={[themedStyles.categoryText,paymentMethod===x&&themedStyles.categoryTextActive]}>{x}</Text></TouchableOpacity>)}</View><Text style={[themedStyles.label,dark&&{color:'#cbd5e1'}]}>Комментарий (необязательно)</Text><TextInput value={note} onChangeText={setNote} style={[themedStyles.input,dark&&{backgroundColor:'#24262c',borderColor:'#3b4049',color:'#f8fafc'}]} placeholder="Комментарий"/><TouchableOpacity style={themedStyles.saveButton} onPress={()=>{const value=Number(amount.replace(',','.'));const student=students.find(x=>x.id===studentId&&!x.archived&&!x.deletedAt);if(!student){Alert.alert('Выберите ученика','Выберите ученика из списка.');return}if(!Number.isFinite(value)||value<=0){Alert.alert('Проверьте сумму','Введите сумму больше нуля.');return}const assigned=instructors.find(i=>i.id===student.instructorId);const actualId=student.instructorId||'';const actual=instructors.find(i=>i.id===actualId);const payment:Payment={id:`${Date.now()}-${Math.random().toString(36).slice(2,7)}`,date,studentName:student.fullName,studentId:student.id,amount:value,note:note.trim(),method:paymentMethod,kind:'course',instructorId:actualId||undefined,instructorName:(actual||assigned)?.fullName};onPaymentsChange([payment,...payments]);if(paymentKind==='course')onStudentsChange(students.map(st=>st.id===student.id?{...st,paid:Math.max(0,Number(st.paid||0))+value}:st));setPaymentModal(false);setPaymentKind('course');setPaymentInstructorId('');Alert.alert('Сохранено','Оплата добавлена в карточку ученика и кассу.')}}><Text style={themedStyles.saveText}>💾 Сохранить оплату</Text></TouchableOpacity><TouchableOpacity style={[themedStyles.saveButton,{backgroundColor:'#303640'}]} onPress={()=>setPaymentModal(false)}><Text style={themedStyles.saveText}>Отмена</Text></TouchableOpacity></View></ScrollView></View></Modal>

        <Text style={[themedStyles.sectionTitle,dark&&{color:'#f8fafc'}]}>Записи за период {from.split('-').reverse().join('.')} — {to.split('-').reverse().join('.')}</Text>
        {list.map((item) => (
          <View key={item.id} style={[themedStyles.row,dark&&{backgroundColor:'#1b1d22',borderWidth:1,borderColor:'#30343b'}]}>
            <View style={themedStyles.rowInfo}>
              <Text style={[themedStyles.rowTitle,dark&&{color:'#f8fafc'}]}>{isCash ? `${(item as Payment).studentName}${(item as Payment).kind==='additional'?' · Доп. занятие':''}` : (item as Expense).category}</Text>
              {isCash&&!!(item as Payment).method&&<Text style={[themedStyles.rowNote,dark&&{color:'#a1a1aa'}]}>{(item as Payment).method}</Text>}{isCash&&!!(item as Payment).instructorName&&<Text style={[themedStyles.rowNote,dark&&{color:'#a1a1aa'}]}>Инструктор: {(item as Payment).instructorName}</Text>}{!isCash&&!!(item as Expense).instructorName&&<Text style={[themedStyles.rowNote,dark&&{color:'#a1a1aa'}]}>Ответственный: {(item as Expense).instructorName}</Text>}{!!item.note && <Text style={[themedStyles.rowNote,dark&&{color:'#a1a1aa'}]}>{item.note}</Text>}
              <Text style={themedStyles.rowDate}>{item.date.split('-').reverse().join('.')}</Text>
            </View>
            <View style={themedStyles.rowRight}>
              <Text style={[themedStyles.rowAmount,dark&&{color:'#f8fafc'}]}>{item.amount.toLocaleString('ru-RU')} ₽</Text>
              <TouchableOpacity onPress={() => remove(item.id)}>
                <Text style={themedStyles.delete}>Удалить</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
        {list.length === 0 && <Text style={themedStyles.empty}>За эту дату записей пока нет.</Text>}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  rangeRow:{flexDirection:'row',gap:7,marginTop:5},rangeChip:{backgroundColor:'#302a18',paddingVertical:8,paddingHorizontal:12,borderRadius:9},rangeChipText:{color:'#facc15',fontWeight:'800',fontSize:12},
  content: { padding: 16, paddingBottom: 28 },
  title: { fontSize: 25, fontWeight: '800', color: '#1f2937', marginBottom: 14 },
  label: { color: '#475569', fontWeight: '600', marginBottom: 6, marginTop: 8 },
  input: { backgroundColor: '#fff', borderRadius: 10, padding: 12, borderWidth: 1, borderColor: '#fee2e2', color: '#0f172a' },
  totalCard: { backgroundColor: '#fee2e2', borderRadius: 14, padding: 16, marginTop: 14 },
  totalLabel: { color: '#1e40af', fontWeight: '600' },
  total: { color: '#1f2937', fontSize: 27, fontWeight: '800', marginTop: 5 },
  form: { backgroundColor: '#fff', padding: 14, borderRadius: 14, marginTop: 16, gap: 5 },
  formTitle: { fontSize: 18, fontWeight: '800', color: '#1f2937', marginBottom: 5 },
  categories: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  category: { backgroundColor: '#f1f5f9', paddingVertical: 8, paddingHorizontal: 10, borderRadius: 9 },
  categoryActive: { backgroundColor: '#dc2626' },
  categoryText: { color: '#334155', fontWeight: '600' },
  categoryTextActive: { color: '#fff' },
  saveButton: { backgroundColor: '#dc2626', padding: 13, borderRadius: 10, alignItems: 'center', marginTop: 10 },
  saveText: { color: '#fff', fontWeight: '800' },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: '#1f2937', marginTop: 20, marginBottom: 10 },
  row: { backgroundColor: '#fff', borderRadius: 12, padding: 13, marginBottom: 8, flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  rowInfo: { flex: 1 },
  rowTitle: { fontWeight: '700', color: '#0f172a', fontSize: 15 },
  rowNote: { color: '#64748b', marginTop: 4 },
  rowDate: { color: '#94a3b8', fontSize: 12, marginTop: 5 },
  rowRight: { alignItems: 'flex-end' },
  rowAmount: { fontWeight: '800', color: '#1f2937' },
  delete: { color: '#dc2626', marginTop: 8, fontWeight: '600' },
  empty: { color: '#64748b', paddingVertical: 14, textAlign: 'center' },
  studentPicker: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  studentChoice: { backgroundColor: '#f1f5f9', paddingVertical: 9, paddingHorizontal: 11, borderRadius: 9, borderWidth: 1, borderColor: '#e2e8f0' },
  studentChoiceActive: { backgroundColor: '#fee2e2', borderColor: '#ef4444' },
  studentChoiceText: { color: '#334155', fontWeight: '600' },
  studentChoiceTextActive: { color: '#dc2626', fontWeight: '800' },
  selectedStudent: { color: '#15803d', fontWeight: '700', marginTop: 7 },
});
