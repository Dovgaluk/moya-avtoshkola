import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useThemedStyles } from '../ThemeContext';

type Props={label:string;value:string;onChange:(value:string)=>void;dark?:boolean};
type WheelProps={items:string[];selectedIndex:number;onSelect:(index:number)=>void;dark:boolean};
const pad=(n:number)=>String(n).padStart(2,'0');
const key=(d:Date)=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const parse=(v:string)=>{const [y,m,d]=v.split('-').map(Number);return /^\d{4}-\d{2}-\d{2}$/.test(v)?new Date(y,m-1,d,12):new Date()};
const months=Array.from({length:12},(_,i)=>new Date(2020,i,1).toLocaleDateString('ru-RU',{month:'long'}));
const years=Array.from({length:201},(_,i)=>String(1900+i));

function WheelList({items,selectedIndex,onSelect,dark}:WheelProps){
 const ref=useRef<ScrollView>(null);
 useEffect(()=>{const timer=setTimeout(()=>ref.current?.scrollTo({y:Math.max(0,selectedIndex)*44,animated:false}),80);return()=>clearTimeout(timer)},[selectedIndex,items.length]);
 return <ScrollView ref={ref} style={[s.wheel,dark&&s.wheelDark]} contentContainerStyle={s.wheelContent} showsVerticalScrollIndicator={false} snapToInterval={44} decelerationRate="fast"
  onMomentumScrollEnd={e=>onSelect(Math.max(0,Math.min(items.length-1,Math.round(e.nativeEvent.contentOffset.y/44))))}>
  {items.map((item,index)=><TouchableOpacity key={`${item}-${index}`} activeOpacity={0.75} onPress={()=>onSelect(index)} style={s.wheelItem}><Text style={[s.wheelText,dark&&s.wheelTextDark,index===selectedIndex&&s.wheelActive]}>{item}</Text></TouchableOpacity>)}
 </ScrollView>;
}

export default function DatePickerField({label,value,onChange,dark=false}:Props){
 const themedStyles=useThemedStyles(s);
 const [open,setOpen]=useState(false);
 const [wheelMode,setWheelMode]=useState<'month'|'year'|null>(null);
 const [month,setMonth]=useState(()=>{const d=parse(value);return new Date(d.getFullYear(),d.getMonth(),1,12)});
 const cells=useMemo(()=>{const first=new Date(month.getFullYear(),month.getMonth(),1,12);const offset=(first.getDay()+6)%7;return Array.from({length:42},(_,i)=>{const d=new Date(first);d.setDate(1-offset+i);return d})},[month]);
 const selected=parse(value);
 const display=value?`${value.slice(8,10)}.${value.slice(5,7)}.${value.slice(0,4)}`:'';
 const monthIndex=month.getMonth();
 const yearIndex=Math.max(0,years.indexOf(String(month.getFullYear())));
 const chooseMonth=(index:number)=>setMonth(current=>new Date(current.getFullYear(),index,1,12));
 const chooseYear=(index:number)=>setMonth(current=>new Date(Number(years[index]),current.getMonth(),1,12));
 return <View style={{marginTop:9}}>
  <Text style={[themedStyles.label,dark&&themedStyles.labelDark]}>{label}</Text>
  <TouchableOpacity onPress={()=>{setMonth(new Date(selected.getFullYear(),selected.getMonth(),1,12));setWheelMode(null);setOpen(true)}} style={[themedStyles.field,dark&&themedStyles.fieldDark]}><Text style={[themedStyles.fieldText,dark&&themedStyles.textDark]}>{display||'Выбрать дату'}</Text><Text style={themedStyles.icon}>▦</Text></TouchableOpacity>
  <Modal visible={open} transparent animationType="fade" onRequestClose={()=>{setOpen(false);setWheelMode(null)}}>
   <View style={themedStyles.overlay}>
    <View style={[themedStyles.modal,dark&&themedStyles.modalDark]}>
     <View style={themedStyles.head}>
      <TouchableOpacity onPress={()=>setMonth(current=>new Date(current.getFullYear(),current.getMonth()-1,1,12))}><Text style={themedStyles.arrow}>‹</Text></TouchableOpacity>
      <View style={{flexDirection:'row',alignItems:'center',gap:8}}>
       <TouchableOpacity accessibilityRole="button" accessibilityLabel="Выбрать месяц" onPress={()=>setWheelMode(wheelMode==='month'?null:'month')} style={[s.monthYearButton,wheelMode==='month'&&s.monthYearButtonActive]}><Text style={[themedStyles.month,dark&&themedStyles.textDark]}>{months[monthIndex]}</Text></TouchableOpacity>
       <TouchableOpacity accessibilityRole="button" accessibilityLabel="Выбрать год" onPress={()=>setWheelMode(wheelMode==='year'?null:'year')} style={[s.monthYearButton,wheelMode==='year'&&s.monthYearButtonActive]}><Text style={[themedStyles.month,dark&&themedStyles.textDark]}>{month.getFullYear()}</Text></TouchableOpacity>
      </View>
      <TouchableOpacity onPress={()=>setMonth(current=>new Date(current.getFullYear(),current.getMonth()+1,1,12))}><Text style={themedStyles.arrow}>›</Text></TouchableOpacity>
     </View>
     {wheelMode&&<View style={[s.wheelPanel,dark&&s.wheelPanelDark]}>
      <Text style={[s.wheelLabel,dark&&s.wheelLabelDark]}>Выберите {wheelMode==='month'?'месяц':'год'}</Text>
      <WheelList items={wheelMode==='month'?months:years} selectedIndex={wheelMode==='month'?monthIndex:yearIndex} onSelect={wheelMode==='month'?chooseMonth:chooseYear} dark={dark}/>
      <TouchableOpacity style={s.wheelDone} onPress={()=>setWheelMode(null)}><Text style={s.wheelDoneText}>Готово</Text></TouchableOpacity>
     </View>}
     <View style={themedStyles.grid}>
      {['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map(x=><Text key={x} style={themedStyles.weekday}>{x}</Text>)}
      {cells.map((d,i)=>{const active=key(d)===value;const same=d.getMonth()===month.getMonth();return <TouchableOpacity key={i} onPress={()=>{onChange(key(d));setOpen(false);setWheelMode(null)}} style={[themedStyles.day,active&&themedStyles.active,!same&&themedStyles.outside]}><Text style={[themedStyles.dayText,active&&themedStyles.activeText,!same&&themedStyles.outsideText]}>{d.getDate()}</Text></TouchableOpacity>})}
     </View>
     <TouchableOpacity style={themedStyles.cancel} onPress={()=>{setOpen(false);setWheelMode(null)}}><Text style={themedStyles.cancelText}>Закрыть</Text></TouchableOpacity>
    </View>
   </View>
  </Modal>
 </View>;
}

const s=StyleSheet.create({
 label:{fontWeight:'700',color:'#475569',marginBottom:6},labelDark:{color:'#cbd5e1'},field:{backgroundColor:'#fff',borderWidth:1,borderColor:'#cbd5e1',borderRadius:11,padding:13,flexDirection:'row',justifyContent:'space-between'},fieldDark:{backgroundColor:'#1b1d22',borderColor:'#3b4049'},fieldText:{color:'#172033',fontWeight:'700'},textDark:{color:'#f8fafc'},icon:{color:'#facc15',fontSize:18},overlay:{flex:1,backgroundColor:'rgba(0,0,0,.68)',justifyContent:'center',padding:18},modal:{backgroundColor:'#fff',borderRadius:18,padding:16},modalDark:{backgroundColor:'#1b1d22'},head:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:14},arrow:{fontSize:30,color:'#facc15',paddingHorizontal:10},month:{fontSize:17,fontWeight:'900',textTransform:'capitalize',color:'#172033'},grid:{flexDirection:'row',flexWrap:'wrap'},weekday:{width:'14.285%',textAlign:'center',color:'#94a3b8',fontSize:11,fontWeight:'800',paddingVertical:8},day:{width:'14.285%',aspectRatio:1,alignItems:'center',justifyContent:'center',borderRadius:10},active:{backgroundColor:'#facc15'},outside:{opacity:.35},dayText:{color:'#334155',fontWeight:'700'},activeText:{color:'#171717'},outsideText:{color:'#94a3b8'},cancel:{marginTop:12,padding:11,alignItems:'center',backgroundColor:'#303640',borderRadius:10},cancelText:{color:'#f8fafc',fontWeight:'800'},
 monthYearButton:{paddingHorizontal:6,paddingVertical:6,borderRadius:8},monthYearButtonActive:{backgroundColor:'#facc1530'},wheelPanel:{borderWidth:1,borderColor:'#facc15',borderRadius:12,padding:10,marginBottom:12,alignItems:'center'},wheelPanelDark:{backgroundColor:'#24262c'},wheelLabel:{fontSize:12,fontWeight:'900',color:'#475569',marginBottom:6},wheelLabelDark:{color:'#cbd5e1'},wheel:{height:176,width:'100%',backgroundColor:'#f1f5f9',borderRadius:10},wheelDark:{backgroundColor:'#171a20'},wheelContent:{paddingVertical:66},wheelItem:{height:44,alignItems:'center',justifyContent:'center'},wheelText:{fontSize:18,color:'#64748b'},wheelTextDark:{color:'#a1a1aa'},wheelActive:{fontSize:22,fontWeight:'900',color:'#dc2626'},wheelDone:{marginTop:8,backgroundColor:'#303640',borderRadius:9,paddingVertical:9,paddingHorizontal:20},wheelDoneText:{color:'#f8fafc',fontWeight:'900'}
});
