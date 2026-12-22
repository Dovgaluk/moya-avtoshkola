import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as XLSX from 'xlsx';
import { AppData, Student, Payment, Appointment } from '../types';

const norm=(v:any)=>String(v??'').trim().toLowerCase().replace(/ё/g,'е').replace(/[^\p{L}\p{N}]+/gu,'');
const phoneNorm=(v:any)=>String(v??'').replace(/\D/g,'').replace(/^8/,'7');
const id=()=>`${Date.now()}-${Math.random().toString(36).slice(2,9)}`;
const pick=(row:any,keys:string[])=>{for(const k of Object.keys(row)){if(keys.map(norm).includes(norm(k))&&row[k]!==undefined&&row[k]!==null&&String(row[k]).trim()!=='')return row[k]}return undefined};
function dateValue(v:any):string {
 if(v===undefined||v===null||v==='')return '';
 let result='';
 if(typeof v==='number'){const d=XLSX.SSF.parse_date_code(v);if(d)result=`${String(d.y).padStart(4,'0')}-${String(d.m).padStart(2,'0')}-${String(d.d).padStart(2,'0')}`;}
 else {const value=String(v).trim();let m=value.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);if(m)result=`${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`;else {m=value.match(/^(\d{4})-(\d{2})-(\d{2})$/);if(m)result=`${m[1]}-${m[2]}-${m[3]}`;}}
 const match=result.match(/^(\d{4})-(\d{2})-(\d{2})$/);if(!match)return '';
 const y=Number(match[1]),mo=Number(match[2]),day=Number(match[3]);const check=new Date(Date.UTC(y,mo-1,day));
 return check.getUTCFullYear()===y&&check.getUTCMonth()===mo-1&&check.getUTCDate()===day?result:'';
}
function timeValue(v:any):string {if(v===undefined||v===null||v==='')return '';if(typeof v==='number'){const mins=Math.round(v*1440);return `${String(Math.floor(mins/60)%24).padStart(2,'0')}:${String(mins%60).padStart(2,'0')}`}const m=String(v).match(/(?:^|\s)(\d{1,2})[:.](\d{2})/);return m?`${m[1].padStart(2,'0')}:${m[2]}`:''}
const num=(v:any)=>{if(typeof v==='number')return v;const n=Number(String(v??'').replace(/\s/g,'').replace(',','.').replace(/[^\d.-]/g,''));return Number.isFinite(n)?n:0};
export async function importExcelIntoData(current:AppData):Promise<{data:AppData;addedStudents:number;addedPayments:number;addedAppointments:number;skippedDuplicates:number;unmatchedRows:number;fileName:string}|null>{
 const file=await DocumentPicker.getDocumentAsync({type:['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','application/vnd.ms-excel','.xlsx','.xls'],copyToCacheDirectory:true});
 if(file.canceled||!file.assets?.[0]?.uri)return null;
 const asset=file.assets[0];const b64=await FileSystem.readAsStringAsync(asset.uri,{encoding:FileSystem.EncodingType.Base64});const wb=XLSX.read(b64,{type:'base64',cellDates:false});
 let rows:any[]=[];for(const sheetName of wb.SheetNames){const sheet=wb.Sheets[sheetName];const found=XLSX.utils.sheet_to_json(sheet,{defval:'',raw:true}) as any[];if(found.length){rows=found;break}}
 if(!rows.length)throw new Error('В Excel не найдены строки с заголовками и данными.');
 const data:AppData={...current,students:[...current.students],payments:[...current.payments],appointments:[...current.appointments]};
 let addedStudents=0,addedPayments=0,addedAppointments=0,skippedDuplicates=0,unmatchedRows=0;
 const studentByKey=()=>data.students;
 for(const row of rows){
  const name=String(pick(row,['фио','фамилияимяотчество','ученик','фамилияимя','full name','fullname'])??'').trim();
  const phone=String(pick(row,['телефон','номер телефона','phone','мобильный'])??'').trim();
  const group=String(pick(row,['группа','номер группы','group'])??'').trim();
  const startDate=dateValue(pick(row,['датаначала','началообучения','датаобучения','startdate']));
  const price=num(pick(row,['стоимость','стоимостькурса','ценакурса','цена','price']));
  const paidField=pick(row,['оплачено','всегооплачено','суммаоплат','paid']);
  const debt=num(pick(row,['долг','задолженность','debt']));
  const completed=num(pick(row,['проведено','проведенныхзанятий','занятийпроведено','completedlessons']));
  const remaining=num(pick(row,['осталось','остатокзанятий','remaininglessons']));
  const comment=String(pick(row,['комментарий','примечание','comment','note'])??'').trim();
  const instructorName=String(pick(row,['инструктор','фиоинструктора','instructor'])??'').trim();
  let student=data.students.find(s=>(phoneNorm(phone)&&phoneNorm(s.phone)===phoneNorm(phone))||(name&&norm(s.fullName)===norm(name)));
  if(!student&&name){const instructor=data.instructors?.find(i=>norm(i.fullName)===norm(instructorName));student={id:id(),fullName:name,phone,packageLessons:25,drivenHours:completed*2,archived:false,paid:num(paidField),price:price||debt+num(paidField),category:'',comment,group, startDate:startDate||undefined,instructorId:instructor?.id};data.students.push(student);addedStudents++;}
  else if(student){skippedDuplicates++;if(!student.phone&&phone)student.phone=phone;if(!student.group&&group)student.group=group;if(!student.startDate&&startDate)student.startDate=startDate;if(!student.comment&&comment)student.comment=comment;if(!student.price&&price)student.price=price;}
  if(!student){unmatchedRows++;continue;}
  const pDate=dateValue(pick(row,['датаплатежа','датаоплаты','дата','paymentdate']));const pAmount=num(pick(row,['суммаплатежа','суммаоплаты','платеж','оплата','paymentamount']));
  if(pDate&&pAmount>0){const duplicate=data.payments.some(p=>p.studentId===student!.id&&p.date===pDate&&p.amount===pAmount);if(duplicate)skippedDuplicates++;else{data.payments.push({id:id(),date:pDate,studentId:student.id,studentName:student.fullName,amount:pAmount,note:'Импорт из Excel',kind:'course',instructorId:student.instructorId,instructorName:data.instructors?.find(i=>i.id===student!.instructorId)?.fullName});addedPayments++;}}
  const aDate=dateValue(pick(row,['датазанятия','датаурока','датаурока','lessondate']));const aTime=timeValue(pick(row,['времязанятия','времяурока','время','lessontime']));
  if(aDate){const duplicate=data.appointments.some(a=>a.studentId===student!.id&&a.date===aDate&&(!aTime||a.time===aTime));if(duplicate)skippedDuplicates++;else{const instructor=data.instructors?.find(i=>norm(i.fullName)===norm(instructorName));data.appointments.push({id:id(),date:aDate,time:aTime||'09:00',duration:2,studentId:student.id,studentName:student.fullName,status:'Проведено',note:'Импорт из Excel',instructorId:instructor?.id,lessonDeducted:true});addedAppointments++;}}
 }
 return {data,addedStudents,addedPayments,addedAppointments,skippedDuplicates,unmatchedRows,fileName:asset.name};
}
