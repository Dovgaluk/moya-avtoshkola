import { AppData, Student, Payment, Appointment, Instructor } from '../types';
const sid=(n:number)=>`import-150-${n}`;
const dt=(s:string)=>{const [d,m,y]=s.split('.');return `${y}-${m}-${d}`};
const lessons:Record<number,[string,string][]>={
150:[['07.10.2026','08:30'],['12.10.2026','08:30'],['15.10.2026','10:00'],['19.10.2026','08:30'],['27.10.2026','15:30'],['04.11.2026','14:00'],['10.11.2026','08:30'],['11.11.2026','15:30'],['17.11.2026','10:00'],['19.11.2026','08:30'],['25.11.2026','08:30'],['26.11.2026','10:00'],['30.11.2026','10:00'],['02.12.2026','08:30'],['07.12.2026','—'],['10.12.2026','14:00'],['17.12.2026','08:30']],
151:[['15.10.2026','15:30'],['23.10.2026','10:00'],['23.10.2026','11:30'],['30.10.2026','15:30'],['30.10.2026','17:00'],['06.11.2026','10:00'],['06.11.2026','11:30'],['09.11.2026','15:30'],['16.11.2026','08:00'],['20.11.2026','10:00'],['20.11.2026','11:30'],['23.11.2026','14:00'],['30.11.2026','08:00'],['04.12.2026','10:00'],['04.12.2026','11:30'],['07.12.2026','15:30'],['14.12.2026','08:00'],['18.12.2026','10:00'],['18.12.2026','11:30']],
152:[['17.11.2026','17:00'],['30.11.2026','—'],['03.12.2026','14:00'],['08.12.2026','11:30'],['11.12.2026','08:30'],['11.12.2026','10:00'],['11.12.2026','11:30'],['15.12.2026','14:00'],['18.12.2026','08:30']],
153:[['01.12.2026','17:00'],['09.12.2026','14:00'],['15.12.2026','10:00']],154:[]};
const people=[
{n:150,name:'Прасолова Екатерина Александровна',phone:'+7(978) 835-91-99',group:'44-В/2026',start:'22.08.2026',paid:32500,comment:'',payments:[['10.11.2026',10000],['25.11.2026',10000],['02.12.2026',12500]]},
{n:151,name:'Тимошин Данил Владимирович',phone:'+7(978) 229-12-80',group:'47-В/2026',start:'06.09.2026',paid:32500,comment:'',payments:[['17.10.2026',15000],['20.11.2026',17500]]},
{n:152,name:'Чумаченко Маргарита Андреевна',phone:'+7(978) 516-76-96',group:'51-В/2026',start:'25.09.2026',paid:0,comment:'Маткапитал',payments:[]},
{n:153,name:'Блиничкина Карина Александровна',phone:'+7(978) 838-44-47',group:'51-В/2026',start:'25.09.2026',paid:0,comment:'Маткапитал',payments:[]},
{n:154,name:'Якобчук',phone:'',group:'',start:'',paid:0,comment:'',payments:[]}
];
const clean=(s:string)=>s.toLowerCase().replace(/ё/g,'е').replace(/[^\p{L}\p{N}]/gu,'');
export function addStudents150Once(data:AppData):AppData {
 if(data.legacyImport150Done)return data;
 const instructors=data.instructors||[];let instructor=instructors.find(i=>clean(i.fullName).includes(clean('Довгалюк'))&&clean(i.fullName).includes(clean('Виктор')));
 let nextInstructors=[...instructors];if(!instructor){instructor={id:'instructor-dovgalyuk-viktor-import',fullName:'Довгалюк Виктор',phone:'',car:'',plate:'',description:''} as Instructor;nextInstructors.push(instructor)}
 let students=[...data.students],payments=[...data.payments],appointments=[...data.appointments];
 for(const p of people){let st=students.find(x=>(p.phone&&x.phone.replace(/\D/g,'')===p.phone.replace(/\D/g,''))||clean(x.fullName)===clean(p.name));if(!st){st={id:sid(p.n),fullName:p.name,phone:p.phone,packageLessons:25,drivenHours:lessons[p.n].length*2,archived:false,paid:p.paid,price:32500,debtOverride:0,category:'',comment:p.comment,instructorId:instructor.id,group:p.group,startDate:p.start?dt(p.start):undefined};students.push(st)}else{st.instructorId=instructor.id;st.debtOverride=0;if(!st.comment&&p.comment)st.comment=p.comment;}
  for(const [d,amount] of p.payments){const date=dt(String(d));if(!payments.some(x=>x.studentId===st!.id&&x.date===date&&x.amount===amount))payments.push({id:`${sid(p.n)}-pay-${date}`,date,studentId:st.id,studentName:st.fullName,amount,note:'Импорт исходных данных'} as Payment)}
  for(let i=0;i<lessons[p.n].length;i++){const [d,time]=lessons[p.n][i];const date=dt(d);if(!appointments.some(x=>x.studentId===st!.id&&x.date===date&&x.time===time))appointments.push({id:`${sid(p.n)}-lesson-${i+1}`,date,time,duration:2,studentId:st.id,studentName:st.fullName,status:'Проведено',note:'Импорт исходных данных',instructorId:instructor.id,lessonDeducted:true} as Appointment)}
 }
 return {...data,students,payments,appointments,instructors:nextInstructors,legacyImport150Done:true};
}
