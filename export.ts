import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as XLSX from 'xlsx';
import { Document, Packer, Paragraph, HeadingLevel, Table, TableRow, TableCell, WidthType } from 'docx';
import { SchoolProfile } from '../types';

type ExportRow = Record<string, string | number | boolean | null | undefined>;
const safeName = (s:string) => s.replace(/[^\p{L}\p{N}_-]+/gu,'_').slice(0,60) || 'report';
const stamp = () => new Date().toISOString().replace(/[:.]/g,'-');
async function shareFile(uri:string,mimeType:string){
  if(await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri,{mimeType,dialogTitle:'Экспорт отчёта «Моя автошкола»'});
}
export async function exportExcel(title:string, period:string, rows:ExportRow[], totals:ExportRow={}, school?:SchoolProfile){
  const wb=XLSX.utils.book_new();
  const schoolLines=school?[school.fullName||school.shortName,school.inn?`ИНН: ${school.inn}`:'',school.phone?`Телефон: ${school.phone}`:'',school.email?`Email: ${school.email}`:'',school.trainingAddress?`Адрес: ${school.trainingAddress}`:''].filter(Boolean).map(x=>[x]):[];
  const meta=[['Моя автошкола'],...schoolLines,[title],[`Период: ${period}`],[`Дата формирования: ${new Date().toLocaleString('ru-RU')}`],[],...Object.entries(totals).map(([k,v])=>[k,String(v??'')]),[],...(rows.length?[Object.keys(rows[0]),...rows.map(r=>Object.values(r).map(v=>v??''))]:[['Нет данных']])];
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(meta),'Отчёт');
  const base64=XLSX.write(wb,{type:'base64',bookType:'xlsx'});
  const uri=(FileSystem.cacheDirectory||FileSystem.documentDirectory||'')+`${safeName(title)}_${stamp()}.xlsx`;
  await FileSystem.writeAsStringAsync(uri,base64,{encoding:FileSystem.EncodingType.Base64});
  await shareFile(uri,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
}
export async function exportWord(title:string,period:string,rows:ExportRow[],totals:ExportRow={},school?:SchoolProfile){
  const headers=rows.length?Object.keys(rows[0]):['Результат'];
  const table=new Table({width:{size:100,type:WidthType.PERCENTAGE},rows:[new TableRow({children:headers.map(h=>new TableCell({children:[new Paragraph({text:h})]}))}),...(rows.length?rows.map(r=>new TableRow({children:headers.map(h=>new TableCell({children:[new Paragraph(String(r[h]??''))]}))})):[new TableRow({children:[new TableCell({children:[new Paragraph('Нет данных')],columnSpan:headers.length})]})])]});
  const schoolParagraphs=school?[school.fullName||school.shortName,school.inn?`ИНН: ${school.inn}`:'',school.phone?`Телефон: ${school.phone}`:'',school.email?`Email: ${school.email}`:'',school.trainingAddress?`Адрес: ${school.trainingAddress}`:''].filter(Boolean).map(x=>new Paragraph(String(x))):[];
  const doc=new Document({sections:[{children:[new Paragraph({text:'Моя автошкола',heading:HeadingLevel.HEADING_1}),...schoolParagraphs,new Paragraph({text:title,heading:HeadingLevel.HEADING_2}),new Paragraph(`Период: ${period}`),new Paragraph(`Дата формирования: ${new Date().toLocaleString('ru-RU')}`),...Object.entries(totals).map(([k,v])=>new Paragraph(`${k}: ${v??''}`)),table]}]});
  const base64=await Packer.toBase64String(doc);
  const uri=(FileSystem.cacheDirectory||FileSystem.documentDirectory||'')+`${safeName(title)}_${stamp()}.docx`;
  await FileSystem.writeAsStringAsync(uri,base64,{encoding:FileSystem.EncodingType.Base64});
  await shareFile(uri,'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
}
