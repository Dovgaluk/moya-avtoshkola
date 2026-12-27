import React, { useEffect, useMemo, useState } from 'react';
import { useThemedStyles } from '../ThemeContext';
import {
  Alert,
  Linking,
  Image,
  Modal,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as XLSX from 'xlsx';
import { Appointment, Instructor, Methodist, Payment, Student } from '../types';
import DatePickerField from '../Components/DatePickerField';

type Props = {
  students: Student[];
  onStudentsChange?: (students: Student[]) => void;
  onPaymentsChange?: (payments: Payment[]) => void;
  onAppointmentsChange?: (appointments: Appointment[]) => void;
  instructors?: Instructor[];
  appointments?: Appointment[];
  payments?: Payment[];
  methodists?: Methodist[];
  theme?: 'dark'|'light';
  scopeFilter?: string;
  initialOpenStudentId?: string;
  onStudentOpened?: () => void;
};

const normalizePhone = (value: string) => {
  let digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length === 11 && digits[0] === '8') digits = `7${digits.slice(1)}`;
  if (digits.length === 10) digits = `7${digits}`;
  return digits;
};

const phoneForDial = (value: string) => {
  let digits = value.replace(/\D/g, '');
  if (digits.length === 10) digits = `7${digits}`;
  if (digits.length === 11 && digits[0] === '8') digits = `7${digits.slice(1)}`;
  return digits;
};

const phoneForDisplay = (value: string) => {
  const digits = value.replace(/\D/g, '');
  if (!digits) return 'Телефон не указан';
  if (digits.length === 11 && (digits[0] === '7' || digits[0] === '8')) {
    return `+7 (${digits.slice(1,4)}) ${digits.slice(4,7)} ${digits.slice(7,9)} ${digits.slice(9,11)}`;
  }
  if (digits.length === 10) return `+7 (${digits.slice(0,3)}) ${digits.slice(3,6)} ${digits.slice(6,8)} ${digits.slice(8,10)}`;
  return value;
};

const normHeader=(v:any)=>String(v??'').toLowerCase().replace(/[ё]/g,'е').replace(/[^a-zа-я0-9]/gi,'');
const headerAliases:Record<string,string[]>={fullName:['фио','ф','фамилияимяотчество','ученик','фамилияимя','fullname','name'],phone:['телефон','тел','номертел','номер телефона','номер','phone'],group:['группа','номер группы','group'],startDate:['датаначала','датаначалаобучения','началообучения','датаоформления','startdate'],endDate:['датаокончания','окончаниеобучения','обучениезакончено','enddate'],price:['стоимость','стоимостькурса','суммаобучения','ценакурса','price'],paid:['оплачено','всегооплачено','оплата','paid'],debt:['долг','задолженность','debt'],drivenHours:['часовпроведено','проведеночасов','часы','drivenhours'],packageLessons:['количествозанятий','всегозанятий','занятий','курс','packagelessons'],category:['категория','категорияправ','category'],comment:['комментарий','примечание','коммент','comment'],instructor:['инструктор','фиоинструктора','instructor'],paymentDate:['датаплатежа','датаоплаты','датавнесения','paymentdate'],paymentAmount:['суммаплатежа','внесено','суммаоплаты','paymentamount'],paymentMethod:['способоплаты','методоплаты','paymentmethod'],completedLessons:['проведенозанятий','проведенозанятия','проведенуроков','проведеноуроков','completedlessons'],remainingLessons:['осталосьзанятий','осталосьуроков','остатокзанятий','remaininglessons'],lessonDate:['дата','датазанятия','датаурока','lessondate'],lessonTime:['время','времязанятия','времяурока','lessontime'],lessonNote:['заметки','комментарийзанятия','lessonnotes']};
const validISODate=(value:string)=>{const m=value.match(/^(\d{4})-(\d{2})-(\d{2})$/);if(!m)return false;const y=Number(m[1]),mo=Number(m[2]),d=Number(m[3]);const date=new Date(Date.UTC(y,mo-1,d));return date.getUTCFullYear()===y&&date.getUTCMonth()===mo-1&&date.getUTCDate()===d;};
const excelDate=(v:any)=>{if(v===undefined||v===null||v==='')return '';let result='';if(typeof v==='number'){const d=XLSX.SSF.parse_date_code(v);if(!d)return '';result=`${String(d.y).padStart(4,'0')}-${String(d.m).padStart(2,'0')}-${String(d.d).padStart(2,'0')}`;}else{const raw=String(v).trim();const m=raw.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);if(m)result=`${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`;else{const ru=raw.toLowerCase().match(/^(\d{1,2})\s+([а-яё]+)\s+(\d{4})/);if(ru){const months:Record<string,string>={января:'01',январь:'01',февраля:'02',февраль:'02',марта:'03',март:'03',апреля:'04',апрель:'04',мая:'05',май:'05',июня:'06',июнь:'06',июля:'07',июль:'07',августа:'08',август:'08',сентября:'09',сентябрь:'09',октября:'10',октябрь:'10',ноября:'11',ноябрь:'11',декабря:'12',декабрь:'12'};const mm=months[ru[2]];if(mm)result=`${ru[3]}-${mm}-${ru[1].padStart(2,'0')}`;}if(!result){const d=new Date(raw);if(!Number.isNaN(d.getTime()))result=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}}}return validISODate(result)?result:'';};
const num=(v:any)=>{const n=Number(String(v??'').replace(/\s/g,'').replace(',','.').replace(/[^0-9.-]/g,''));return Number.isFinite(n)?Math.max(0,n):0;};
const excelTime=(v:any)=>{if(v===undefined||v===null||v==='')return '';if(typeof v==='number'){const minutes=Math.round(v*1440);return `${String(Math.floor(minutes/60)%24).padStart(2,'0')}:${String(minutes%60).padStart(2,'0')}`;}const m=String(v).trim().match(/^(\d{1,2})[:.](\d{2})/);if(!m)return '';const h=Number(m[1]),min=Number(m[2]);return h<24&&min<60?`${String(h).padStart(2,'0')}:${String(min).padStart(2,'0')}`:'';};

const emptyForm = {
  fullName: '',
  phone: '',
  packageLessons: '25',
  drivenHours: '',
  price: '',
  paid: '',
  category: 'B',
  comment: '',
  instructorId: '',
  methodistId: '',
  group: '',
  startDate: '',
  endDate: '',
};

export default function StudentsScreen({ students, onStudentsChange, instructors = [], appointments = [], payments = [], methodists = [], onPaymentsChange, onAppointmentsChange, theme='dark', scopeFilter='all', initialOpenStudentId, onStudentOpened }: Props) {
  const themedStyles = useThemedStyles(styles);
  const dark=theme==='dark';
  const [items, setItems] = useState<Student[]>(students);
  const [query, setQuery] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [showTrash, setShowTrash] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [photoUri,setPhotoUri]=useState('');
  const [detailStudent,setDetailStudent]=useState<Student|null>(null);
  const [extraOpen,setExtraOpen]=useState(false);
  const [extraLast,setExtraLast]=useState('');
  const [extraFirst,setExtraFirst]=useState('');
  const [extraMiddle,setExtraMiddle]=useState('');
  const [extraPhone,setExtraPhone]=useState('');
  const [extraAmount,setExtraAmount]=useState('');
  const [extraInstructor,setExtraInstructor]=useState('');
  const [importPreview,setImportPreview]=useState<{students:Student[];payments:Payment[];appointments:Appointment[];summaryLessons:number;duplicates:number;invalid:number;errors:{row:number;reason:string}[]}|null>(null);
  const [assignInstructor,setAssignInstructor]=useState(false);
  const [assignMethodist,setAssignMethodist]=useState(false);
  const [leaveUnassigned,setLeaveUnassigned]=useState(true);
  const [importInstructorId,setImportInstructorId]=useState('');
  const [importMethodistId,setImportMethodistId]=useState('');
  const [instructorSearch,setInstructorSearch]=useState('');
  const [methodistSearch,setMethodistSearch]=useState('');
  const pickPhoto=async()=>{try{const permission=await ImagePicker.requestMediaLibraryPermissionsAsync();if(!permission.granted){Alert.alert('Нет доступа к фото','Разреши доступ к галерее в настройках телефона.');return;}const result=await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],allowsEditing:true,aspect:[1,1],quality:0.8});if(!result.canceled&&result.assets[0])setPhotoUri(result.assets[0].uri);}catch{Alert.alert('Ошибка','Не удалось открыть галерею.');}};

  useEffect(() => {
    setItems(students);
  }, [students]);
  useEffect(() => { if(initialOpenStudentId){ const found=students.find(x=>x.id===initialOpenStudentId&&!x.deletedAt); if(found){setDetailStudent(found);onStudentOpened?.();} } }, [initialOpenStudentId,students]);

  const updateItems = (next: Student[]) => {
    setItems(next);
    onStudentsChange?.(next);
  };

  const importExcel=async()=>{
    try{
      const picked=await DocumentPicker.getDocumentAsync({type:['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','application/vnd.ms-excel','application/octet-stream'],copyToCacheDirectory:true});
      if(picked.canceled||!picked.assets?.[0]?.uri)return;
      const base64=await FileSystem.readAsStringAsync(picked.assets[0].uri,{encoding:FileSystem.EncodingType.Base64});
      const workbook=XLSX.read(base64,{type:'base64',cellDates:false});
      let rows:Record<string,any>[]=[];let sourceHeaders:string[]=[];
      for(const sheetName of workbook.SheetNames){const sheet=workbook.Sheets[sheetName];const candidate=XLSX.utils.sheet_to_json<Record<string,any>>(sheet,{defval:'',raw:true});if(candidate.length){rows=candidate;sourceHeaders=Object.keys(candidate[0]);break;}}
      if(!rows.length)throw new Error('В выбранном файле нет строк с данными.');
      const find=(row:Record<string,any>,key:string)=>{const aliases=(headerAliases[key]||[]).map(normHeader);const actual=sourceHeaders.find(h=>aliases.includes(normHeader(h))&&row[h]!==undefined&&row[h]!==null&&String(row[h]).trim()!=='');return actual?row[actual]:'';};
      const incoming:Student[]=[];const importedPayments:Payment[]=[];const importedAppointments:Appointment[]=[];let summaryLessons=0;let skipped=0,invalid=0;const rowErrors:{row:number;reason:string}[]=[];
      const existingByName=new Map<string,Student>(items.map(st=>[st.fullName.trim().toLowerCase().replace(/\s+/g,' '),st] as [string,Student]));
      const existingByPhone=new Map<string,Student>(items.filter(st=>st.phone).map(st=>[normalizePhone(st.phone),st] as [string,Student]));
      let currentStudent:Student|null=null;
      const paymentExists=(studentId:string,studentName:string,date:string,amount:number)=>payments.some(p=>(p.studentId===studentId||(!p.studentId&&p.studentName.trim().toLowerCase()===studentName.trim().toLowerCase()))&&p.date===date&&p.amount===amount)||importedPayments.some(p=>p.studentId===studentId&&p.date===date&&p.amount===amount);
      const appointmentExists=(studentId:string,studentName:string,date:string,time:string)=>appointments.some(a=>(a.studentId===studentId||(!a.studentId&&a.studentName.trim().toLowerCase()===studentName.trim().toLowerCase()))&&a.date===date&&a.time===time)||importedAppointments.some(a=>a.studentId===studentId&&a.date===date&&a.time===time);
      for(let rowIndex=0;rowIndex<rows.length;rowIndex++){
        const row=rows[rowIndex];
        try{
          const fullName=String(find(row,'fullName')||'').trim();
          const phone=normalizePhone(String(find(row,'phone')||''));
          if(fullName){
            const nameKey=fullName.toLowerCase().replace(/\s+/g,' ');
            const existing=(phone?existingByPhone.get(phone):undefined)||existingByName.get(nameKey);
            if(existing){currentStudent=existing;skipped++;}
            else{
              const rawPaid=find(row,'paid'),rawDebt=find(row,'debt'),rawPrice=find(row,'price');
              for(const [label,value] of [['Оплачено',rawPaid],['Долг',rawDebt],['Стоимость',rawPrice]] as [string,any][])if(String(value??'').trim()!==''&&num(value)===0&&!/^0+(?:[,.]0+)?$/.test(String(value).trim()))rowErrors.push({row:rowIndex+2,reason:`Поле «${label}» содержит нечисловое значение — принято за 0`});
              const completedLessons=num(find(row,'completedLessons'));
              const remainingLessons=num(find(row,'remainingLessons'));
              const explicitHours=num(find(row,'drivenHours'));
              const explicitPackage=num(find(row,'packageLessons'));
              const packageLessons=explicitPackage||((completedLessons+remainingLessons)>0?completedLessons+remainingLessons:25);
              const instructorName=String(find(row,'instructor')||'').trim().toLowerCase();
              const sourceInstructor=instructors.find(x=>x.fullName.trim().toLowerCase()===instructorName);
              currentStudent={id:`import-${Date.now()}-${incoming.length}-${Math.random().toString(36).slice(2,7)}`,fullName,phone,packageLessons,drivenHours:explicitHours||completedLessons*2,archived:false,paid:num(find(row,'paid')),price:num(find(row,'price'))||(num(find(row,'paid'))+num(find(row,'debt'))),category:String(find(row,'category')||'B'),comment:String(find(row,'comment')||''),group:String(find(row,'group')||''),startDate:excelDate(find(row,'startDate'))||undefined,endDate:excelDate(find(row,'endDate'))||undefined,instructorId:sourceInstructor?.id};
              incoming.push(currentStudent);summaryLessons+=Math.floor(currentStudent.drivenHours/2);existingByName.set(nameKey,currentStudent);if(phone)existingByPhone.set(phone,currentStudent);
            }
            const startRaw=find(row,'startDate'),endRaw=find(row,'endDate');
            if(startRaw&&!excelDate(startRaw))rowErrors.push({row:rowIndex+2,reason:'Некорректная дата начала обучения — значение пропущено'});
            if(endRaw&&!excelDate(endRaw))rowErrors.push({row:rowIndex+2,reason:'Некорректная дата окончания обучения — значение пропущено'});
          }
          const hasPayment=String(find(row,'paymentDate')??'').trim()!==''||String(find(row,'paymentAmount')??'').trim()!=='';
          const hasLesson=String(find(row,'lessonDate')??'').trim()!==''||String(find(row,'lessonTime')??'').trim()!=='';
          const rowHasAny=Object.values(row).some(v=>v!==''&&v!==null&&v!==undefined);
          if(!currentStudent){if(rowHasAny&&!fullName){invalid++;rowErrors.push({row:rowIndex+2,reason:'Строка содержит данные, но не привязана к ученику'});}continue;}
          if(hasPayment){
            const rawDate=find(row,'paymentDate');const rawAmount=find(row,'paymentAmount');const paymentDate=excelDate(rawDate);const amount=num(rawAmount);
            if(rawDate&& !paymentDate)rowErrors.push({row:rowIndex+2,reason:'Некорректная дата платежа — платёж пропущен'});if(amount>0&&!rawDate)rowErrors.push({row:rowIndex+2,reason:'Не указана дата платежа — платёж пропущен'});if(rawDate&&amount<=0&&!String(rawAmount??'').trim())rowErrors.push({row:rowIndex+2,reason:'Не указана сумма платежа — платёж пропущен'});
            if(String(rawAmount??'').trim()!==''&&amount===0&&!/^0+(?:[,.]0+)?$/.test(String(rawAmount).trim()))rowErrors.push({row:rowIndex+2,reason:'Сумма платежа не является числом — платёж пропущен'});
            if(amount>0&&paymentDate){if(paymentExists(currentStudent.id,currentStudent.fullName,paymentDate,amount))skipped++;else importedPayments.push({id:`import-payment-${currentStudent.id}-${paymentDate}-${importedPayments.length}`,date:paymentDate,studentName:currentStudent.fullName,studentId:currentStudent.id,amount,note:'Импорт из Excel',kind:'course',instructorId:currentStudent.instructorId,instructorName:instructors.find(i=>i.id===currentStudent!.instructorId)?.fullName});}
          }
          if(hasLesson){
            const rawDate=find(row,'lessonDate');const rawTime=find(row,'lessonTime');const lessonDate=excelDate(rawDate);const parsedTime=excelTime(rawTime);const lessonTime=parsedTime||'—';
            if(rawDate&&!lessonDate)rowErrors.push({row:rowIndex+2,reason:'Некорректная дата занятия — запись пропущена'});if(!rawDate&&rawTime)rowErrors.push({row:rowIndex+2,reason:'Не указана дата занятия — запись пропущена'});
            if(rawTime&&!parsedTime)rowErrors.push({row:rowIndex+2,reason:'Некорректное время занятия — запись пропущена'});if(!rawTime&&lessonDate)rowErrors.push({row:rowIndex+2,reason:'Время занятия не указано — дата сохранена без времени'});
            if(lessonDate&&(!rawTime||parsedTime)){if(appointmentExists(currentStudent.id,currentStudent.fullName,lessonDate,lessonTime))skipped++;else importedAppointments.push({id:`import-lesson-${currentStudent.id}-${lessonDate}-${lessonTime}`,date:lessonDate,time:lessonTime,duration:2,studentId:currentStudent.id,studentName:currentStudent.fullName,status:'Проведено',note:String(find(row,'lessonNote')||'Импорт из Excel'),instructorId:currentStudent.instructorId,lessonDeducted:true,kind:'course'});}
          }
        }catch(error:any){invalid++;rowErrors.push({row:rowIndex+2,reason:error?.message||'Ошибка обработки строки'});}
      }
      if(!incoming.length&&!importedPayments.length&&!importedAppointments.length){Alert.alert('Импорт не выполнен',`Новых учеников и записей не найдено. Дубликатов: ${skipped}. Проблемных строк: ${invalid}.`);return;}
      setImportPreview({students:incoming,payments:importedPayments,appointments:importedAppointments,summaryLessons,duplicates:skipped,invalid,errors:rowErrors});
      setAssignInstructor(false);setAssignMethodist(false);setLeaveUnassigned(true);setImportInstructorId('');setImportMethodistId('');setInstructorSearch('');setMethodistSearch('');
    }catch(e:any){Alert.alert('Ошибка импорта',e?.message||'Не удалось прочитать Excel-файл. Поддерживаются .xlsx и .xls.');}
  };

  const confirmImport=()=>{
    if(!importPreview)return;
    if(assignInstructor&&!importInstructorId){Alert.alert('Выберите инструктора','Укажите активного инструктора для назначения импортируемым ученикам.');return;}
    if(assignMethodist&&!importMethodistId){Alert.alert('Выберите методиста','Укажите активного методиста для назначения импортируемым ученикам.');return;}
    if(!assignInstructor&&!assignMethodist&&!leaveUnassigned){Alert.alert('Выберите назначение','Назначьте сотрудника или включите «Оставить без назначения».');return;}
    const nextStudents=importPreview.students.map(st=>({...st,instructorId:assignInstructor?importInstructorId:undefined,methodistId:assignMethodist?importMethodistId:undefined}));
    const instructor=instructors.find(x=>x.id===importInstructorId);
    const nextPayments=importPreview.payments.map(p=>({...p,instructorId:assignInstructor?importInstructorId:p.instructorId,instructorName:assignInstructor?instructor?.fullName:p.instructorName}));
    const nextAppointments=importPreview.appointments.map(a=>({...a,instructorId:assignInstructor?importInstructorId:a.instructorId}));
    if(nextStudents.length)updateItems([...nextStudents,...items]);
    if(nextPayments.length)onPaymentsChange?.([...payments,...nextPayments]);
    if(nextAppointments.length)onAppointmentsChange?.([...appointments,...nextAppointments]);
    const count=nextStudents.length,payCount=nextPayments.length,lessonCount=nextAppointments.length;setImportPreview(null);Alert.alert('Импорт завершён',`Новых учеников: ${count}. Платежей: ${payCount}. Исторических занятий с датой: ${lessonCount}. По сводке карточек проведено: ${importPreview.summaryLessons}. Дубликатов пропущено: ${importPreview.duplicates}.` );
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const qDigits = q.replace(/\D/g, '');
    return items.filter((student) => {
      const archiveMatch = showTrash ? !!student.deletedAt : !student.deletedAt && (showArchived ? student.archived : !student.archived);
      const scopedMatch = scopeFilter==='all' || (scopeFilter.startsWith('i:') ? student.instructorId===scopeFilter.slice(2) : scopeFilter.startsWith('m:') ? student.methodistId===scopeFilter.slice(2) : true);
      const searchMatch =
        !q || student.fullName.toLowerCase().includes(q) || (!!qDigits && student.phone.replace(/\D/g, '').includes(qDigits)) || `${student.fullName} ${student.phone}`.toLowerCase().includes(q);
      return archiveMatch && searchMatch && scopedMatch;
    });
  }, [items, query, showArchived, showTrash, scopeFilter]);

  const setField = (key: keyof typeof emptyForm, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const startAdd = () => {
    setEditingId(null);
    setForm(emptyForm);
    setPhotoUri('');
    setShowForm(true);
  };

  const startEdit = (student: Student) => {
    setEditingId(student.id);
    setPhotoUri(student.photoUri||'');
    setForm({
      fullName: student.fullName,
      phone: student.phone,
      packageLessons: String(student.packageLessons),
      drivenHours: student.drivenHours ? String(Math.floor(student.drivenHours/2)) : '',
      price: student.price ? String(student.price) : '',
      paid: student.paid ? String(student.paid) : '',
      category: student.category || 'B',
      comment: student.comment || '',
      instructorId: student.instructorId || '',
      methodistId: student.methodistId || '',
      group: student.group || '',
      startDate: student.startDate || '',
      endDate: student.endDate || '',
    });
    setShowForm(true);
  };

  const saveStudent = () => {
    const fullName = form.fullName.trim();
    if (!fullName) {
      Alert.alert('Нужно ФИО', 'Введите фамилию, имя и отчество ученика.');
      return;
    }

    const packageLessons = Math.max(0, Number(form.packageLessons) || 25);
    const drivenHours = Math.max(0, Number(form.drivenHours) || 0) * 2;
    const price = Math.max(0, Number(form.price) || 0);
    const paid = Math.max(0, Number(form.paid) || 0);

    if (editingId) {
      updateItems(items.map((student) =>
        student.id === editingId
          ? { ...student, fullName, phone: normalizePhone(form.phone), packageLessons, drivenHours, price, paid, category: form.category.trim(), comment: form.comment.trim(), instructorId: form.instructorId || undefined, methodistId: form.methodistId || undefined, photoUri:photoUri||undefined, group:form.group.trim(), startDate:form.startDate||undefined, endDate:form.endDate||undefined }
          : student
      ));
    } else {
      const newStudent: Student = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        fullName,
        phone: normalizePhone(form.phone),
        packageLessons,
        drivenHours,
        archived: false,
        paid,
        price,
        category: form.category.trim() || 'B',
        comment: form.comment.trim(),
        instructorId: form.instructorId || undefined,
        methodistId: form.methodistId || undefined,
        photoUri:photoUri||undefined,
        group:form.group.trim(),startDate:form.startDate||undefined,endDate:form.endDate||undefined,
      };
      updateItems([newStudent, ...items]);
    }
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(false);
  };

  const moveToTrash = (student: Student) => { Alert.alert('Переместить в корзину?', `Карточка ученика «${student.fullName}» будет скрыта. История занятий и оплат сохранится.`, [{text:'Отмена',style:'cancel'},{text:'В корзину',style:'destructive',onPress:()=>{updateItems(items.map(x=>x.id===student.id?{...x,deletedAt:new Date().toISOString()}:x));setDetailStudent(null);}}]); };
  const restoreFromTrash = (student:Student) => { updateItems(items.map(x=>x.id===student.id?{...x,deletedAt:undefined}:x)); };

  const toggleArchive = (student: Student) => {
    const action = student.archived ? 'вернуть из архива' : 'переместить в архив';
    Alert.alert('Подтверждение', `Вы хотите ${action} ученика ${student.fullName}?`, [
      { text: 'Отмена', style: 'cancel' },
      {
        text: 'Да',
        onPress: () => updateItems(items.map((item) =>
          item.id === student.id ? { ...item, archived: !item.archived } : item
        )),
      },
    ]);
  };

  const addHours = (student: Student) => {
    updateItems(items.map(item=>{if(item.id!==student.id)return item;const drivenHours=(Number(item.drivenHours)||0)+2;const completed=Math.floor(drivenHours/2)>=item.packageLessons;return {...item,drivenHours,archived:item.archiveWhenComplete&&completed?true:item.archived,archiveWhenComplete:item.archiveWhenComplete&&completed?false:item.archiveWhenComplete};}));
    Alert.alert('Занятие добавлено', 'Добавлено одно занятие. Остаток занятий пересчитан автоматически.');
  };
  const toggleArchiveWhenComplete=(student:Student)=>{const next=!student.archiveWhenComplete;const alreadyComplete=Math.floor(student.drivenHours/2)>=student.packageLessons;updateItems(items.map(item=>item.id===student.id?{...item,archiveWhenComplete:next&&!alreadyComplete?true:false,archived:next&&alreadyComplete?true:item.archived}:item));};

  return (
    <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':'height'} keyboardVerticalOffset={Platform.OS==='ios'?72:18}>
      <View style={[themedStyles.screen,{backgroundColor:dark?'#081426':'#edf2f8',padding:15}]}>
        <View style={newStyles.topRow}>
          <View style={{flex:1}}>
            <Text style={[newStyles.eyebrow,{color:dark?'#ffd21f':'#bd8b00'}]}>УПРАВЛЕНИЕ ОБУЧЕНИЕМ</Text>
            <Text style={[newStyles.heading,{color:dark?'#f4f7fc':'#17243b'}]}>{showTrash?'Корзина':showArchived?'Архив учеников':'Ученики'}</Text>
            <Text style={[newStyles.subheading,{color:dark?'#9db0ca':'#65758c'}]}>{filtered.length} {filtered.length===1?'ученик':filtered.length>1&&filtered.length<5?'ученика':'учеников'} в списке</Text>
          </View>
          <TouchableOpacity onPress={startAdd} style={newStyles.addCircle}><Text style={newStyles.addCircleText}>＋</Text></TouchableOpacity>
        </View>

        <View style={[newStyles.searchWrap,{backgroundColor:dark?'#12243d':'#fff',borderColor:dark?'#263e5e':'#d8e1ed'}]}>
          <Text style={{fontSize:18,color:dark?'#ffd21f':'#bd8b00'}}>⌕</Text>
          <TextInput value={query} onChangeText={setQuery} placeholder="Поиск по ФИО или телефону" placeholderTextColor={dark?'#8195b1':'#8795a8'} style={[newStyles.searchInput,{color:dark?'#f4f7fc':'#17243b'}]}/>
          {!!query&&<TouchableOpacity onPress={()=>setQuery('')}><Text style={{fontSize:18,color:dark?'#9db0ca':'#65758c'}}>×</Text></TouchableOpacity>}
        </View>

        <View style={newStyles.actionRow}>
          <TouchableOpacity onPress={startAdd} style={newStyles.primaryAction}><Text style={newStyles.primaryActionText}>＋ Добавить ученика</Text></TouchableOpacity>
          <TouchableOpacity onPress={importExcel} style={[newStyles.iconAction,{backgroundColor:dark?'#172c49':'#fff',borderColor:dark?'#263e5e':'#d8e1ed'}]}><Text style={{color:dark?'#ffd21f':'#bd8b00',fontWeight:'900'}}>⇧ Excel</Text></TouchableOpacity>
          <TouchableOpacity onPress={()=>{setExtraLast('');setExtraFirst('');setExtraMiddle('');setExtraPhone('');setExtraAmount('');setExtraInstructor('');setExtraOpen(true);}} style={[newStyles.iconAction,{backgroundColor:dark?'#172c49':'#fff',borderColor:dark?'#263e5e':'#d8e1ed'}]}><Text style={{color:dark?'#ffd21f':'#bd8b00',fontWeight:'900'}}>＋ Занятие</Text></TouchableOpacity>
        </View>
        <View style={newStyles.tabsRow}>
          <TouchableOpacity onPress={()=>{setShowArchived(false);setShowTrash(false);}} style={[newStyles.tabChip,( !showArchived&&!showTrash)&&newStyles.tabActive]}><Text style={[newStyles.tabText,(!showArchived&&!showTrash)&&newStyles.tabTextActive]}>Активные</Text></TouchableOpacity>
          <TouchableOpacity onPress={()=>{setShowArchived(true);setShowTrash(false);}} style={[newStyles.tabChip,showArchived&&newStyles.tabActive]}><Text style={[newStyles.tabText,showArchived&&newStyles.tabTextActive]}>Архив</Text></TouchableOpacity>
          <TouchableOpacity onPress={()=>{setShowTrash(true);setShowArchived(false);}} style={[newStyles.tabChip,showTrash&&newStyles.tabActive]}><Text style={[newStyles.tabText,showTrash&&newStyles.tabTextActive]}>Корзина</Text></TouchableOpacity>
        </View>

        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={newStyles.list} automaticallyAdjustKeyboardInsets={true} showsVerticalScrollIndicator={false}>
          {filtered.map((student) => {
            const usedLessons=Math.floor(student.drivenHours/2);
            const missedLessons=appointments.filter(a=>a.studentId===student.id&&a.status==='Прогул'&&a.kind!=='additional').length;
            const actuallyCompleted=Math.max(0,usedLessons-missedLessons);
            const remaining=Math.max(0,student.packageLessons-usedLessons);
            const debt=Math.max(0,student.price-student.paid);
            const progress=student.packageLessons>0?Math.min(1,usedLessons/student.packageLessons):0;
            const instructorName=instructors.find(x=>x.id===student.instructorId)?.fullName||'Инструктор не назначен';
            return (
              <View key={student.id} style={[newStyles.studentCard,{backgroundColor:dark?'#12243d':'#fff',borderColor:dark?'#263e5e':'#d8e1ed'}]}>
                <TouchableOpacity onPress={()=>setDetailStudent(student)} style={newStyles.studentHead} activeOpacity={0.85}>
                  {student.photoUri?<Image source={{uri:student.photoUri}} style={newStyles.avatar}/>:<View style={[newStyles.avatar,newStyles.avatarEmpty]}><Text style={{fontSize:24,color:dark?'#ffd21f':'#bd8b00'}}>👤</Text></View>}
                  <View style={{flex:1,minWidth:0}}>
                    <Text numberOfLines={2} style={[newStyles.studentName,{color:dark?'#f4f7fc':'#17243b'}]}>{student.fullName}</Text>
                    <Text style={[newStyles.phone,{color:dark?'#ffd21f':'#bd8b00'}]}>{phoneForDisplay(student.phone)||'Телефон не указан'}</Text>
                    <Text numberOfLines={1} style={[newStyles.meta,{color:dark?'#9db0ca':'#65758c'}]}>{student.group||'Без группы'} · {instructorName}</Text>
                  </View>
                  <Text style={{color:dark?'#9db0ca':'#8795a8',fontSize:22}}>›</Text>
                </TouchableOpacity>
                <View style={newStyles.metricRow}>
                  <View style={{flex:1}}>
                    <Text style={[newStyles.metricLabel,{color:dark?'#9db0ca':'#65758c'}]}>ОСТАЛОСЬ</Text>
                    <Text style={[newStyles.metricValue,{color:dark?'#ffd21f':'#bd8b00'}]}>{remaining}<Text style={[newStyles.metricTotal,{color:dark?'#9db0ca':'#65758c'}]}> / {student.packageLessons}</Text></Text>
                  </View>
                  <View style={newStyles.metricDivider}/>
                  <View style={{flex:1}}>
                    <Text style={[newStyles.metricLabel,{color:dark?'#9db0ca':'#65758c'}]}>ПРОВЕДЕНО</Text>
                    <Text style={[newStyles.metricValue,{color:dark?'#37d99a':'#159b6b'}]}>{actuallyCompleted}</Text>
                  </View>
                  <View style={newStyles.metricDivider}/>
                  <View style={{flex:1}}>
                    <Text style={[newStyles.metricLabel,{color:dark?'#9db0ca':'#65758c'}]}>ЗАДОЛЖЕННОСТЬ</Text>
                    <Text style={[newStyles.metricValue,{fontSize:15,color:debt>0?'#ff6673':(dark?'#37d99a':'#159b6b')}]}>{debt.toLocaleString('ru-RU')} ₽</Text>
                  </View>
                </View>
                <View style={[newStyles.progressTrack,{backgroundColor:dark?'#263e5e':'#e3eaf3'}]}><View style={[newStyles.progressFill,{width:`${progress*100}%`,backgroundColor:dark?'#ffd21f':'#e4ad00'}]}/></View>
                {missedLessons>0&&<Text style={[newStyles.meta,{color:'#ff9b73',marginTop:8}]}>Прогулов: {missedLessons}</Text>}
                {!!student.comment&&<Text numberOfLines={2} style={[newStyles.comment,{color:dark?'#9db0ca':'#65758c'}]}>{student.comment}</Text>}
                {!student.archived&&!showTrash&&<TouchableOpacity onPress={()=>toggleArchiveWhenComplete(student)} style={newStyles.archiveCheck}><Text style={{fontSize:16,color:student.archiveWhenComplete?'#37d99a':(dark?'#8195b1':'#8795a8')}}>{student.archiveWhenComplete?'☑':'□'}</Text><Text style={[newStyles.meta,{color:dark?'#9db0ca':'#65758c'}]}>В архив после последнего занятия</Text></TouchableOpacity>}
                <View style={newStyles.cardActions}>
                  {showTrash?<TouchableOpacity style={[newStyles.smallAction,{backgroundColor:dark?'#243a58':'#edf2f8'}]} onPress={()=>restoreFromTrash(student)}><Text style={{color:dark?'#f4f7fc':'#17243b',fontWeight:'800'}}>↶ Восстановить</Text></TouchableOpacity>:<>
                    <TouchableOpacity style={[newStyles.smallAction,{backgroundColor:dark?'#243a58':'#edf2f8'}]} onPress={()=>startEdit(student)}><Text style={{color:dark?'#f4f7fc':'#17243b',fontWeight:'800'}}>✎ Изменить</Text></TouchableOpacity>
                    {!showArchived&&<TouchableOpacity style={[newStyles.smallAction,{backgroundColor:dark?'#243a58':'#edf2f8'}]} onPress={()=>addHours(student)}><Text style={{color:dark?'#f4f7fc':'#17243b',fontWeight:'800'}}>＋ Занятие</Text></TouchableOpacity>}
                    <TouchableOpacity style={[newStyles.smallAction,{backgroundColor:dark?'#243a58':'#edf2f8'}]} onPress={()=>toggleArchive(student)}><Text style={{color:dark?'#f4f7fc':'#17243b',fontWeight:'800'}}>{student.archived?'Вернуть':'Архив'}</Text></TouchableOpacity>
                    <TouchableOpacity style={[newStyles.smallAction,{backgroundColor:dark?'#3b2b35':'#ffedf0'}]} onPress={()=>moveToTrash(student)}><Text style={{color:'#ff6673',fontWeight:'900'}}>⌫</Text></TouchableOpacity>
                  </>}
                </View>
              </View>
            );
          })}
          {filtered.length===0&&<View style={[newStyles.emptyBox,{backgroundColor:dark?'#12243d':'#fff',borderColor:dark?'#263e5e':'#d8e1ed'}]}><Text style={{fontSize:32,marginBottom:8}}>👥</Text><Text style={{color:dark?'#f4f7fc':'#17243b',fontWeight:'900',fontSize:16}}>Здесь пока пусто</Text><Text style={{color:dark?'#9db0ca':'#65758c',marginTop:5,textAlign:'center'}}>Добавьте ученика или измените параметры поиска.</Text></View>}
        </ScrollView>
      <Modal visible={extraOpen} transparent animationType="slide" onRequestClose={()=>setExtraOpen(false)}><View style={themedStyles.modalOverlay}><KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':'height'} style={themedStyles.modalKeyboard}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={themedStyles.modalScroll}><View style={[themedStyles.formCard,dark&&{backgroundColor:'#12243d',borderColor:'#ffd21f'}]}><Text style={[themedStyles.formTitle,dark&&{color:'#f8fafc'}]}>Дополнительное занятие</Text><Text style={themedStyles.muted}>Разовая запись — постоянная карточка ученика не создаётся.</Text><TextInput style={[themedStyles.input,dark&&{backgroundColor:'#1b2d47',borderColor:'#405572',color:'#f8fafc'}]} placeholder="Фамилия" value={extraLast} onChangeText={setExtraLast}/><TextInput style={[themedStyles.input,dark&&{backgroundColor:'#1b2d47',borderColor:'#405572',color:'#f8fafc'}]} placeholder="Имя" value={extraFirst} onChangeText={setExtraFirst}/><TextInput style={[themedStyles.input,dark&&{backgroundColor:'#1b2d47',borderColor:'#405572',color:'#f8fafc'}]} placeholder="Отчество" value={extraMiddle} onChangeText={setExtraMiddle}/><TextInput style={[themedStyles.input,dark&&{backgroundColor:'#1b2d47',borderColor:'#405572',color:'#f8fafc'}]} placeholder="Номер телефона" value={extraPhone} onChangeText={setExtraPhone} keyboardType="phone-pad"/><TextInput style={[themedStyles.input,dark&&{backgroundColor:'#1b2d47',borderColor:'#405572',color:'#f8fafc'}]} placeholder="Сумма занятия, ₽" value={extraAmount} onChangeText={setExtraAmount} keyboardType="decimal-pad"/><Text style={[themedStyles.fieldLabel,dark&&{color:'#cbd5e1'}]}>Инструктор, который провёл занятие</Text><View style={themedStyles.assignmentRow}>{instructors.map(i=><TouchableOpacity key={i.id} onPress={()=>setExtraInstructor(i.id)} style={[themedStyles.assignmentChip,extraInstructor===i.id&&themedStyles.assignmentChipActive]}><Text style={themedStyles.assignmentText}>{i.fullName}</Text></TouchableOpacity>)}</View><TouchableOpacity style={themedStyles.primaryButton} onPress={()=>{const amount=Number(extraAmount.replace(',','.'));const fullName=[extraLast,extraFirst,extraMiddle].map(x=>x.trim()).filter(Boolean).join(' ');const instructor=instructors.find(i=>i.id===extraInstructor);if(!extraLast.trim()||!extraFirst.trim()||!extraPhone.trim()||!Number.isFinite(amount)||amount<=0||!instructor){Alert.alert('Заполните форму','Укажите фамилию, имя, телефон, сумму и инструктора, который провёл занятие.');return;}const payment:Payment={id:`${Date.now()}-${Math.random().toString(36).slice(2,7)}`,date:new Date().toISOString().slice(0,10),studentName:fullName,amount,note:`Разовое дополнительное занятие · Телефон: ${extraPhone.trim()}`,kind:'additional',instructorId:instructor.id,instructorName:instructor.fullName};onPaymentsChange?.([payment,...payments]);setExtraOpen(false);Alert.alert('Сохранено','Разовая запись добавлена в дополнительные поступления инструктора.');}}><Text style={themedStyles.primaryButtonText}>💾 Сохранить разовую запись</Text></TouchableOpacity><TouchableOpacity style={themedStyles.secondaryButton} onPress={()=>setExtraOpen(false)}><Text style={themedStyles.secondaryButtonText}>Отмена</Text></TouchableOpacity></View></ScrollView></KeyboardAvoidingView></View></Modal>
      <Modal visible={showForm} transparent animationType="slide" onRequestClose={() => setShowForm(false)}>
        <View style={themedStyles.modalOverlay}>
          <KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':'height'} style={themedStyles.modalKeyboard}>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={themedStyles.modalScroll}>
          <View style={[themedStyles.formCard,dark&&{backgroundColor:'#12243d',borderWidth:1,borderColor:'#263e5e'}]}>
            <Text style={[themedStyles.formTitle,dark&&{color:'#f8fafc'}]}>{editingId ? 'Редактировать ученика' : 'Новый ученик'}</Text>
            <TouchableOpacity onPress={pickPhoto} style={themedStyles.photoPick}>{photoUri?<Image source={{uri:photoUri}} style={themedStyles.studentAvatar}/>:<View style={themedStyles.studentAvatarEmpty}><Text style={{fontSize:24}}>＋</Text><Text style={themedStyles.openCard}>Добавить фото</Text></View>}</TouchableOpacity>
            <Text style={[themedStyles.fieldLabel,dark&&{color:'#cbd5e1'}]}>ФИО ученика *</Text>
            <TextInput style={[themedStyles.input,dark&&{backgroundColor:'#1b2d47',borderColor:'#405572',color:'#f8fafc'}]} placeholder="Фамилия Имя Отчество" value={form.fullName} onChangeText={(v) => setField('fullName', v)} />
            <Text style={[themedStyles.fieldLabel,dark&&{color:'#cbd5e1'}]}>Номер телефона</Text>
            <TextInput style={[themedStyles.input,dark&&{backgroundColor:'#1b2d47',borderColor:'#405572',color:'#f8fafc'}]} placeholder="+7 (___) ___ __ __" value={form.phone} onChangeText={(v) => setField('phone', v.replace(/[^0-9+() -]/g, '').slice(0, 20))} keyboardType="phone-pad" maxLength={20} />
            <Text style={[themedStyles.fieldLabel,dark&&{color:'#cbd5e1'}]}>Обучение</Text>
            <View style={themedStyles.twoColumns}>
              <TextInput style={[themedStyles.input, themedStyles.half,dark&&{backgroundColor:'#1b2d47',borderColor:'#405572',color:'#f8fafc'}]} placeholder="Количество занятий" value={form.packageLessons} onChangeText={(v) => setField('packageLessons', v)} keyboardType="numeric" />
              <TextInput style={[themedStyles.input, themedStyles.half,dark&&{backgroundColor:'#1b2d47',borderColor:'#405572',color:'#f8fafc'}]} placeholder="Проведено занятий" value={form.drivenHours} onChangeText={(v) => setField('drivenHours', v)} keyboardType="numeric" />
            </View>
            <Text style={[themedStyles.fieldLabel,dark&&{color:'#cbd5e1'}]}>Стоимость и оплата</Text>
            <View style={themedStyles.twoColumns}>
              <TextInput style={[themedStyles.input, themedStyles.half,dark&&{backgroundColor:'#1b2d47',borderColor:'#405572',color:'#f8fafc'}]} placeholder="Стоимость, ₽" value={form.price} onChangeText={(v) => setField('price', v)} keyboardType="numeric" />
              <TextInput style={[themedStyles.input, themedStyles.half,dark&&{backgroundColor:'#1b2d47',borderColor:'#405572',color:'#f8fafc'}]} placeholder="Оплачено, ₽" value={form.paid} onChangeText={(v) => setField('paid', v)} keyboardType="numeric" />
            </View>
            <Text style={[themedStyles.fieldLabel,dark&&{color:'#cbd5e1'}]}>Категория водительских прав</Text>
            <TextInput style={[themedStyles.input,dark&&{backgroundColor:'#1b2d47',borderColor:'#405572',color:'#f8fafc'}]} placeholder="Например, B" value={form.category} onChangeText={(v) => setField('category', v)} />
            <Text style={[themedStyles.fieldLabel,dark&&{color:'#cbd5e1'}]}>Группа</Text><TextInput style={[themedStyles.input,dark&&{backgroundColor:'#1b2d47',borderColor:'#405572',color:'#f8fafc'}]} placeholder="Например, Группа 12" value={form.group} onChangeText={(v)=>setField('group',v)}/>
            <DatePickerField label="Дата начала обучения" value={form.startDate} onChange={(v)=>setField('startDate',v)} dark={dark}/><DatePickerField label="Дата окончания обучения" value={form.endDate} onChange={(v)=>setField('endDate',v)} dark={dark}/>
            <Text style={[themedStyles.assignmentLabel,dark&&{color:'#cbd5e1'}]}>Инструктор</Text>
            <View style={themedStyles.assignmentRow}>
              <TouchableOpacity style={[themedStyles.assignmentChip, !form.instructorId && themedStyles.assignmentChipActive]} onPress={() => setField('instructorId', '')}><Text style={themedStyles.assignmentText}>Не назначен</Text></TouchableOpacity>
              {instructors.map((instructor) => <TouchableOpacity key={instructor.id} style={[themedStyles.assignmentChip, form.instructorId === instructor.id && themedStyles.assignmentChipActive]} onPress={() => setField('instructorId', instructor.id)}><Text style={themedStyles.assignmentText}>{instructor.fullName}</Text></TouchableOpacity>)}
            </View>
            <Text style={[themedStyles.assignmentLabel,dark&&{color:'#cbd5e1'}]}>Методист</Text>
            <View style={themedStyles.assignmentRow}><TouchableOpacity style={[themedStyles.assignmentChip,!form.methodistId&&themedStyles.assignmentChipActive]} onPress={()=>setField('methodistId','')}><Text style={themedStyles.assignmentText}>Не назначен</Text></TouchableOpacity>{methodists.map(person=><TouchableOpacity key={person.id} style={[themedStyles.assignmentChip,form.methodistId===person.id&&themedStyles.assignmentChipActive]} onPress={()=>setField('methodistId',person.id)}><Text style={themedStyles.assignmentText}>{person.fullName}</Text></TouchableOpacity>)}</View>
            <Text style={[themedStyles.fieldLabel,dark&&{color:'#cbd5e1'}]}>Комментарий</Text>
            <TextInput style={[themedStyles.input, themedStyles.comment,dark&&{backgroundColor:'#1b2d47',borderColor:'#405572',color:'#f8fafc'}]} placeholder="Дополнительная информация" value={form.comment} onChangeText={(v) => setField('comment', v)} multiline />
            <View style={themedStyles.toolbar}>
              <TouchableOpacity style={themedStyles.primaryButton} onPress={saveStudent}>
                <Text style={themedStyles.primaryButtonText}>💾 Сохранить</Text>
              </TouchableOpacity>
              <TouchableOpacity style={themedStyles.secondaryButton} onPress={() => { setEditingId(null); setForm(emptyForm); setShowForm(false); }}>
                <Text style={themedStyles.secondaryButtonText}>Отмена</Text>
              </TouchableOpacity>
            </View>
          </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </Modal>
      <Modal visible={!!importPreview} transparent animationType="slide" onRequestClose={()=>setImportPreview(null)}><View style={themedStyles.modalOverlay}><KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':'height'} style={themedStyles.modalKeyboard}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={themedStyles.modalScroll}><View style={[themedStyles.formCard,dark&&{backgroundColor:'#12243d',borderColor:'#ffd21f'}]}><Text style={[themedStyles.formTitle,dark&&{color:'#f8fafc'}]}>Предварительная настройка импорта</Text><Text style={themedStyles.muted}>Новых учеников: {importPreview?.students.length||0} · Дубликатов: {importPreview?.duplicates||0} · Строк без корректного ФИО: {importPreview?.invalid||0} · Ошибок значений: {importPreview?.errors.length||0}</Text><Text style={themedStyles.muted}>Платежей с корректной датой: {importPreview?.payments.length||0} · Исторических занятий с датой: {importPreview?.appointments.length||0}{(importPreview?.summaryLessons||0)>0?` · По сводке: ${importPreview?.summaryLessons} · без отдельной даты: ${Math.max(0,(importPreview?.summaryLessons||0)-(importPreview?.appointments.length||0))}`:''}</Text>
        <Text style={[themedStyles.fieldLabel,dark&&{color:'#cbd5e1'}]}>Назначение сотрудников</Text>
        <TouchableOpacity style={themedStyles.assignmentChip} onPress={()=>{setAssignInstructor(!assignInstructor);if(!assignInstructor)setLeaveUnassigned(false);}}><Text style={themedStyles.assignmentText}>{assignInstructor?'☑':'☐'} Назначить инструктору</Text></TouchableOpacity>
        {assignInstructor&&<><TextInput value={instructorSearch} onChangeText={setInstructorSearch} placeholder="Поиск инструктора" style={[themedStyles.input,dark&&{backgroundColor:'#1b2d47',color:'#fff'}]}/><View style={themedStyles.assignmentRow}>{instructors.filter(x=>x.fullName.toLowerCase().includes(instructorSearch.toLowerCase())).map(x=><TouchableOpacity key={x.id} onPress={()=>setImportInstructorId(x.id)} style={[themedStyles.assignmentChip,importInstructorId===x.id&&themedStyles.assignmentChipActive]}><Text style={themedStyles.assignmentText}>{x.fullName}</Text></TouchableOpacity>)}</View></>}
        <TouchableOpacity style={themedStyles.assignmentChip} onPress={()=>{setAssignMethodist(!assignMethodist);if(!assignMethodist)setLeaveUnassigned(false);}}><Text style={themedStyles.assignmentText}>{assignMethodist?'☑':'☐'} Назначить методисту</Text></TouchableOpacity>
        {assignMethodist&&<><TextInput value={methodistSearch} onChangeText={setMethodistSearch} placeholder="Поиск методиста" style={[themedStyles.input,dark&&{backgroundColor:'#1b2d47',color:'#fff'}]}/><View style={themedStyles.assignmentRow}>{methodists.filter(x=>x.fullName.toLowerCase().includes(methodistSearch.toLowerCase())).map(x=><TouchableOpacity key={x.id} onPress={()=>setImportMethodistId(x.id)} style={[themedStyles.assignmentChip,importMethodistId===x.id&&themedStyles.assignmentChipActive]}><Text style={themedStyles.assignmentText}>{x.fullName}</Text></TouchableOpacity>)}</View></>}
        <TouchableOpacity style={themedStyles.assignmentChip} onPress={()=>{setLeaveUnassigned(!leaveUnassigned);if(!leaveUnassigned){setAssignInstructor(false);setAssignMethodist(false);setImportInstructorId('');setImportMethodistId('');}}}><Text style={themedStyles.assignmentText}>{leaveUnassigned?'☑':'☐'} Оставить без назначения</Text></TouchableOpacity>
        {!!importPreview?.errors.length&&<><Text style={[themedStyles.fieldLabel,dark&&{color:'#cbd5e1'}]}>Проблемные строки (импорт остальных продолжается)</Text>{importPreview.errors.map((e,i)=><Text key={`${e.row}-${i}`} style={{color:'#f59e0b',fontSize:12}}>Строка {e.row}: {e.reason}</Text>)}</>}
        <Text style={themedStyles.muted}>Будут добавлены: {importPreview?.students.slice(0,5).map(x=>x.fullName).join(', ')}{(importPreview?.students.length||0)>5?'…':''}</Text>
        <View style={themedStyles.toolbar}><TouchableOpacity style={themedStyles.primaryButton} onPress={confirmImport}><Text style={themedStyles.primaryButtonText}>Импортировать</Text></TouchableOpacity><TouchableOpacity style={themedStyles.secondaryButton} onPress={()=>setImportPreview(null)}><Text style={themedStyles.secondaryButtonText}>Отмена</Text></TouchableOpacity></View>
      </View></ScrollView></KeyboardAvoidingView></View></Modal>
      <Modal visible={!!detailStudent} transparent animationType="slide" onRequestClose={()=>setDetailStudent(null)}>
        <View style={themedStyles.modalOverlay}>
          <ScrollView contentContainerStyle={newStyles.detailScroll}>
            {!!detailStudent&&(()=>{
              const st=detailStudent;
              const used=Math.floor(st.drivenHours/2);
              const missed=appointments.filter(a=>a.studentId===st.id&&a.status==='Прогул'&&a.kind!=='additional').length;
              const done=Math.max(0,used-missed);
              const remaining=Math.max(0,st.packageLessons-used);
              const debt=Math.max(0,st.price-st.paid);
              const studentPayments=payments.filter(p=>p.studentId===st.id||p.studentName===st.fullName).sort((a,b)=>b.date.localeCompare(a.date));
              const studentLessons=appointments.filter(a=>a.studentId===st.id).sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time));
              return <View style={[newStyles.detailCard,{backgroundColor:dark?'#12243d':'#fff',borderColor:dark?'#263e5e':'#d8e1ed'}]}>
                <View style={newStyles.detailTop}>
                  {st.photoUri?<Image source={{uri:st.photoUri}} style={newStyles.detailAvatar}/>:<View style={[newStyles.detailAvatar,newStyles.avatarEmpty]}><Text style={{fontSize:32}}>👤</Text></View>}
                  <View style={{flex:1,minWidth:0}}>
                    <Text style={[newStyles.detailName,{color:dark?'#f4f7fc':'#17243b'}]}>{st.fullName}</Text>
                    <TouchableOpacity disabled={!st.phone} onPress={()=>Linking.openURL(`tel:${phoneForDial(st.phone)}`)}><Text style={[newStyles.phone,{color:dark?'#ffd21f':'#bd8b00'}]}>{phoneForDisplay(st.phone)||'Телефон не указан'}  ☎</Text></TouchableOpacity>
                    <Text style={[newStyles.meta,{color:dark?'#9db0ca':'#65758c'}]}>{st.group||'Без группы'} · Категория {st.category||'—'}</Text>
                  </View>
                </View>
                <View style={[newStyles.detailStatus,{backgroundColor:dark?'#1a3854':'#edf5ff'}]}><Text style={{color:dark?'#72d6aa':'#16875f',fontSize:11,fontWeight:'900'}}>{st.archived?'В АРХИВЕ':'● ОБУЧАЕТСЯ'}</Text><Text style={{color:dark?'#9db0ca':'#65758c',fontSize:10,fontWeight:'700'}}>Обучение: {st.startDate?st.startDate.split('-').reverse().join('.'):'—'} — {st.endDate?st.endDate.split('-').reverse().join('.'):'—'}</Text></View>
                <View style={[newStyles.detailMetrics,{borderColor:dark?'#263e5e':'#e3eaf3'}]}>
                  <View style={{flex:1}}><Text style={[newStyles.metricLabel,{color:dark?'#9db0ca':'#65758c'}]}>ОСТАЛОСЬ</Text><Text style={[newStyles.metricValue,{color:dark?'#ffd21f':'#bd8b00'}]}>{remaining}</Text></View>
                  <View style={newStyles.metricDivider}/>
                  <View style={{flex:1}}><Text style={[newStyles.metricLabel,{color:dark?'#9db0ca':'#65758c'}]}>ПРОВЕДЕНО</Text><Text style={[newStyles.metricValue,{color:dark?'#37d99a':'#159b6b'}]}>{done}</Text></View>
                  <View style={newStyles.metricDivider}/>
                  <View style={{flex:1}}><Text style={[newStyles.metricLabel,{color:dark?'#9db0ca':'#65758c'}]}>ДОЛГ</Text><Text style={[newStyles.metricValue,{fontSize:15,color:debt>0?'#ff6673':(dark?'#37d99a':'#159b6b')}]}>{debt.toLocaleString('ru-RU')} ₽</Text></View>
                </View>
                <Text style={[newStyles.detailSection,{color:dark?'#f4f7fc':'#17243b'}]}>Информация об ученике</Text>
                <Text style={[newStyles.detailLine,{color:dark?'#9db0ca':'#65758c'}]}>Инструктор: {instructors.find(i=>i.id===st.instructorId)?.fullName||'Не назначен'}</Text>
                <Text style={[newStyles.detailLine,{color:dark?'#9db0ca':'#65758c'}]}>Методист: {methodists.find(i=>i.id===st.methodistId)?.fullName||'Не назначен'}</Text>
                <Text style={[newStyles.detailLine,{color:dark?'#9db0ca':'#65758c'}]}>Стоимость курса: {st.price.toLocaleString('ru-RU')} ₽ · Оплачено: {st.paid.toLocaleString('ru-RU')} ₽</Text>
                {!!st.comment&&<Text style={[newStyles.detailLine,{color:dark?'#9db0ca':'#65758c'}]}>Комментарий: {st.comment}</Text>}
                <Text style={[newStyles.detailSection,{color:dark?'#f4f7fc':'#17243b'}]}>История занятий</Text>
                {studentLessons.slice(0,12).map(a=><View key={a.id} style={[newStyles.historyItem,{borderColor:dark?'#263e5e':'#e3eaf3'}]}><Text style={[newStyles.historyTitle,{color:dark?'#f4f7fc':'#17243b'}]}>{a.date.split('-').reverse().join('.')} · {a.time}</Text><Text style={[newStyles.detailLine,{color:dark?'#9db0ca':'#65758c'}]}>{a.status}{a.kind==='additional'?' · Дополнительное занятие':''} · {instructors.find(i=>i.id===a.instructorId)?.fullName||'Инструктор не указан'}</Text></View>)}
                {studentLessons.length===0&&<Text style={[newStyles.detailLine,{color:dark?'#9db0ca':'#65758c'}]}>Записей пока нет.</Text>}
                <Text style={[newStyles.detailSection,{color:dark?'#f4f7fc':'#17243b'}]}>История оплат</Text>
                {studentPayments.map(p=><View key={p.id} style={[newStyles.historyItem,{borderColor:dark?'#263e5e':'#e3eaf3'}]}><Text style={[newStyles.historyTitle,{color:dark?'#f4f7fc':'#17243b'}]}>{p.date.split('-').reverse().join('.')} · {p.amount.toLocaleString('ru-RU')} ₽</Text><Text style={[newStyles.detailLine,{color:dark?'#9db0ca':'#65758c'}]}>{p.kind==='additional'?'Дополнительное занятие':'Оплата курса'}{p.method?` · ${p.method}`:''}</Text>{!!p.note&&<Text style={[newStyles.detailLine,{color:dark?'#9db0ca':'#65758c'}]}>{p.note}</Text>}</View>)}
                {studentPayments.length===0&&<Text style={[newStyles.detailLine,{color:dark?'#9db0ca':'#65758c'}]}>Платежей пока нет.</Text>}
                <View style={newStyles.detailActions}>
                  {st.deletedAt?<TouchableOpacity style={newStyles.primaryAction} onPress={()=>{restoreFromTrash(st);setDetailStudent(null);}}><Text style={newStyles.primaryActionText}>↶ Восстановить</Text></TouchableOpacity>:<>
                    <TouchableOpacity style={newStyles.primaryAction} onPress={()=>{setDetailStudent(null);startEdit(st);}}><Text style={newStyles.primaryActionText}>✎ Изменить карточку</Text></TouchableOpacity>
                    <TouchableOpacity style={[newStyles.smallAction,{backgroundColor:dark?'#3b2b35':'#ffedf0'}]} onPress={()=>moveToTrash(st)}><Text style={{color:'#ff6673',fontWeight:'900'}}>В корзину</Text></TouchableOpacity>
                  </>}
                  <TouchableOpacity style={[newStyles.smallAction,{backgroundColor:dark?'#243a58':'#edf2f8'}]} onPress={()=>setDetailStudent(null)}><Text style={{color:dark?'#f4f7fc':'#17243b',fontWeight:'800'}}>Закрыть</Text></TouchableOpacity>
                </View>
              </View>;
            })()}
          </ScrollView>
        </View>
      </Modal>
    </View>
    </KeyboardAvoidingView>
  );
}

const newStyles=StyleSheet.create({
 topRow:{flexDirection:'row',alignItems:'center',marginBottom:13},eyebrow:{fontSize:9,fontWeight:'900',letterSpacing:1.5},heading:{fontSize:27,fontWeight:'900',letterSpacing:-.6,marginTop:4},subheading:{fontSize:12,marginTop:3,fontWeight:'700'},
 addCircle:{width:48,height:48,borderRadius:16,backgroundColor:'#ffd21f',alignItems:'center',justifyContent:'center',elevation:4},addCircleText:{fontSize:29,color:'#15243a',fontWeight:'500',marginTop:-2},
 searchWrap:{height:49,borderWidth:1,borderRadius:15,paddingHorizontal:13,flexDirection:'row',alignItems:'center',gap:10},searchInput:{flex:1,fontSize:13,paddingVertical:0},
 actionRow:{flexDirection:'row',gap:7,marginTop:11},primaryAction:{flex:1,backgroundColor:'#ffd21f',borderRadius:13,minHeight:43,alignItems:'center',justifyContent:'center',paddingHorizontal:9},primaryActionText:{fontSize:12,fontWeight:'900',color:'#15243a'},iconAction:{borderWidth:1,borderRadius:13,minHeight:43,paddingHorizontal:10,alignItems:'center',justifyContent:'center'},
 tabsRow:{flexDirection:'row',gap:8,marginTop:13,marginBottom:5},tabChip:{paddingHorizontal:14,paddingVertical:8,borderRadius:20,backgroundColor:'rgba(128,150,180,0.12)'},tabActive:{backgroundColor:'#ffd21f'},tabText:{fontSize:11,fontWeight:'800',color:'#9db0ca'},tabTextActive:{color:'#15243a'},
 list:{paddingBottom:28,gap:11},studentCard:{borderWidth:1,borderRadius:19,padding:13,elevation:3,shadowColor:'#000',shadowOpacity:.16,shadowRadius:8,shadowOffset:{width:0,height:4}},studentHead:{flexDirection:'row',alignItems:'center',gap:11},avatar:{width:55,height:55,borderRadius:16},avatarEmpty:{backgroundColor:'rgba(128,150,180,0.15)',alignItems:'center',justifyContent:'center'},studentName:{fontSize:15,fontWeight:'900',lineHeight:19},phone:{fontSize:12,fontWeight:'900',marginTop:4},meta:{fontSize:10,fontWeight:'700',marginTop:4},metricRow:{flexDirection:'row',alignItems:'center',marginTop:14,paddingTop:12,borderTopWidth:1,borderTopColor:'rgba(128,150,180,0.17)'},metricLabel:{fontSize:8,fontWeight:'900',letterSpacing:.5},metricValue:{fontSize:20,fontWeight:'900',marginTop:4},metricTotal:{fontSize:11,fontWeight:'700'},metricDivider:{width:1,height:32,backgroundColor:'rgba(128,150,180,0.2)',marginHorizontal:8},progressTrack:{height:5,borderRadius:5,overflow:'hidden',marginTop:10},progressFill:{height:5,borderRadius:5},comment:{fontSize:11,marginTop:8,lineHeight:15},archiveCheck:{flexDirection:'row',alignItems:'center',gap:7,marginTop:7},cardActions:{flexDirection:'row',flexWrap:'wrap',gap:7,marginTop:12},smallAction:{paddingHorizontal:11,paddingVertical:8,borderRadius:10},emptyBox:{borderWidth:1,borderRadius:18,padding:25,alignItems:'center',marginTop:10},detailScroll:{flexGrow:1,justifyContent:'center',padding:12},detailCard:{borderWidth:1,borderRadius:22,padding:17,gap:8,elevation:5,shadowColor:'#000',shadowOpacity:.2,shadowRadius:10,shadowOffset:{width:0,height:5}},detailTop:{flexDirection:'row',alignItems:'center',gap:13},detailAvatar:{width:82,height:82,borderRadius:22},detailName:{fontSize:19,fontWeight:'900',lineHeight:24},detailStatus:{padding:11,borderRadius:12,marginTop:8,gap:5},detailMetrics:{flexDirection:'row',paddingVertical:13,borderTopWidth:1,borderBottomWidth:1,marginTop:5},detailSection:{fontSize:15,fontWeight:'900',marginTop:9},detailLine:{fontSize:11,lineHeight:16,marginTop:3},historyItem:{paddingVertical:8,borderBottomWidth:1},historyTitle:{fontSize:12,fontWeight:'900'},detailActions:{flexDirection:'row',flexWrap:'wrap',gap:8,marginTop:13}
});
const styles = StyleSheet.create({
  screen: { flex: 1, padding: 16, backgroundColor: '#081426' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.72)', justifyContent: 'center', padding: 12 },
  modalKeyboard: { maxHeight: '94%' },
  modalScroll: { flexGrow: 1, justifyContent: 'center' },
  title: { fontSize: 27, fontWeight: '900', letterSpacing: -0.5, color: '#f8fafc', marginBottom: 14 },
  search: { backgroundColor: '#12243d', color: '#f8fafc', borderWidth: 1, borderColor: '#263e5e', borderRadius: 15, padding: 14, marginBottom: 12 },
  toolbar: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center', marginBottom: 8 },
  primaryButton: { backgroundColor: '#ffd21f', paddingVertical: 13, paddingHorizontal: 16, borderRadius: 13, elevation: 2 },
  primaryButtonText: { color: '#171717', fontWeight: '900' },
  secondaryButton: { backgroundColor: '#243a58', borderWidth: 1, borderColor: '#414957', paddingVertical: 11, paddingHorizontal: 13, borderRadius: 12 },
  secondaryButtonText: { color: '#e5e7eb', fontWeight: '700' },
  list: { paddingBottom: 24 },
  studentCardHead:{flexDirection:'row',alignItems:'center',gap:12},studentAvatar:{width:58,height:58,borderRadius:14},studentAvatarEmpty:{width:58,height:58,borderRadius:14,backgroundColor:'#243a58',alignItems:'center',justifyContent:'center'},openCard:{fontSize:11,color:'#ffd21f',fontWeight:'700',marginTop:4},photoPick:{alignSelf:'flex-start'},detailScroll:{flexGrow:1,justifyContent:'center'},detailHead:{flexDirection:'row',alignItems:'center',gap:12},detailPhoto:{width:82,height:82,borderRadius:18},detailPhotoEmpty:{width:82,height:82,borderRadius:18,backgroundColor:'#243a58',alignItems:'center',justifyContent:'center'},sectionTitle:{fontSize:16,fontWeight:'900',color:'#ffd21f',marginTop:15,marginBottom:6},historyRow:{paddingVertical:8,borderTopWidth:1,borderTopColor:'#263e5e'},historyMain:{color:'#e5e7eb',fontWeight:'800'},
  formCard: { backgroundColor: '#12243d', borderColor: '#263e5e', borderWidth: 0, borderRadius: 22, padding: 17, marginBottom: 14, gap: 10, elevation: 7, shadowColor: '#000', shadowOpacity: 0.22, shadowRadius: 12, shadowOffset: {width:0,height:5} },
  formTitle: { fontSize: 20, fontWeight: '900', color: '#f8fafc' },
  fieldLabel: { color: '#cbd5e1', fontWeight: '800', marginTop: 5, marginBottom: -2 },
  phone: { color: '#ffd21f', fontWeight: '800', marginTop: 6 },
  input: { backgroundColor: '#1b2d47', color: '#f8fafc', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: '#405572' },
  twoColumns: { flexDirection: 'row', gap: 8 },
  half: { flex: 1, minWidth: 0 },
  comment: { minHeight: 65, textAlignVertical: 'top' },
  card: { backgroundColor: '#12243d', borderWidth: 1, borderColor: '#263e5e', padding: 17, borderRadius: 19, marginBottom: 12 },
  name: { fontSize: 18, fontWeight: '900', color: '#f8fafc' },
  muted: { color: '#aab4c2', marginTop: 6 },
  remaining: { color: '#ffd21f', fontWeight: '900', marginTop: 10 },
  commentText: { color: '#475569', marginTop: 8 },
  empty: { color: '#64748b', textAlign: 'center', padding: 20 },
  assignmentLabel: { color: '#334155', fontWeight: '700', marginTop: 4 },
  assignmentRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  assignmentChip: { backgroundColor: '#243a58', borderRadius: 11, paddingVertical: 9, paddingHorizontal: 11 },
  assignmentChipActive: { backgroundColor: '#3a3218', borderWidth: 1, borderColor: '#ffd21f' },
  assignmentText: { color: '#f8fafc', fontWeight: '700', fontSize: 12 },
});
