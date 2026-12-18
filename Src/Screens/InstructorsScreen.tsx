import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Instructor } from '../types';

type Props = { instructors: Instructor[]; onChange: (items: Instructor[]) => void };
const id = () => `${Date.now()}-${Math.random().toString(36).slice(2,7)}`;
export default function InstructorsScreen({ instructors, onChange }: Props) {
  const [name,setName]=useState(''); const [phone,setPhone]=useState(''); const [car,setCar]=useState(''); const [plate,setPlate]=useState(''); const [description,setDescription]=useState(''); const [editingId,setEditingId]=useState<string|null>(null);
  const reset=()=>{setEditingId(null);setName('');setPhone('');setCar('');setPlate('');setDescription('');};
  const add=()=>{ if(!name.trim()){Alert.alert('Укажите ФИО','Введите имя инструктора.');return;} const item={id:editingId||id(),fullName:name.trim(),phone:phone.trim(),car:car.trim(),plate:plate.trim(),description:description.trim()}; onChange(editingId?instructors.map(x=>x.id===editingId?item:x):[...instructors,item]); reset(); };
  const edit=(item:Instructor)=>{setEditingId(item.id);setName(item.fullName);setPhone(item.phone);setCar(item.car);setPlate(item.plate);setDescription(item.description);};
  const remove=(item:Instructor)=>Alert.alert('Удалить инструктора?',item.fullName,[{text:'Отмена',style:'cancel'},{text:'Удалить',style:'destructive',onPress:()=>onChange(instructors.filter(x=>x.id!==item.id))}]);
  return <ScrollView style={s.screen} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
    <Text style={s.heading}>Инструкторы</Text><Text style={s.sub}>Добавляйте инструкторов и указывайте закреплённый автомобиль.</Text>
    <View style={s.card}><Text style={s.section}>{editingId?'Редактирование инструктора':'Новый инструктор'}</Text>
      <Text style={s.label}>ФИО инструктора</Text><TextInput value={name} onChangeText={setName} placeholder="Иванов Иван Иванович" style={s.input}/>
      <Text style={s.label}>Телефон</Text><TextInput value={phone} onChangeText={setPhone} placeholder="+7 ..." keyboardType="phone-pad" style={s.input}/>
      <Text style={s.label}>Автомобиль</Text><TextInput value={car} onChangeText={setCar} placeholder="Марка и модель" style={s.input}/>
      <Text style={s.label}>Государственный номер</Text><TextInput value={plate} onChangeText={setPlate} placeholder="А000АА 00" style={s.input}/>
      <Text style={s.label}>Описание автомобиля</Text><TextInput value={description} onChangeText={setDescription} placeholder="Цвет, коробка передач и другое" style={s.input}/>
      <TouchableOpacity style={s.add} onPress={add}><Text style={s.addText}>{editingId?'Сохранить изменения':'Добавить инструктора'}</Text></TouchableOpacity>{editingId&&<TouchableOpacity style={s.cancel} onPress={reset}><Text style={s.cancelText}>Отмена</Text></TouchableOpacity>}
    </View>
    <View style={s.card}><Text style={s.section}>Список инструкторов ({instructors.length})</Text>{instructors.length===0?<Text style={s.empty}>Пока инструкторов нет. Добавьте первого выше.</Text>:instructors.map(item=><View key={item.id} style={s.person}><Text style={s.name}>{item.fullName}</Text>{!!item.phone&&<Text style={s.detail}>Телефон: {item.phone}</Text>}{!!item.car&&<Text style={s.detail}>Автомобиль: {item.car}</Text>}{!!item.plate&&<Text style={s.detail}>Госномер: {item.plate}</Text>}{!!item.description&&<Text style={s.detail}>{item.description}</Text>}<View style={s.actions}><TouchableOpacity onPress={()=>edit(item)}><Text style={s.edit}>Изменить</Text></TouchableOpacity><TouchableOpacity onPress={()=>remove(item)}><Text style={s.delete}>Удалить</Text></TouchableOpacity></View></View>)}</View>
  </ScrollView>;
}
const s=StyleSheet.create({screen:{flex:1,backgroundColor:'#f1f5f9'},content:{padding:16,paddingBottom:28},heading:{fontSize:24,fontWeight:'800',color:'#172554'},sub:{color:'#64748b',marginTop:5,marginBottom:14,lineHeight:20},card:{backgroundColor:'#fff',borderRadius:14,padding:15,marginBottom:14},section:{fontSize:18,fontWeight:'800',color:'#172554',marginBottom:12},label:{color:'#334155',fontWeight:'700',marginTop:9,marginBottom:5},input:{borderWidth:1,borderColor:'#cbd5e1',borderRadius:9,paddingHorizontal:11,paddingVertical:10,color:'#0f172a',backgroundColor:'#fff'},add:{backgroundColor:'#1d4ed8',padding:14,borderRadius:10,alignItems:'center',marginTop:15},addText:{color:'#fff',fontWeight:'800'},empty:{color:'#64748b',lineHeight:21},person:{borderTopWidth:1,borderTopColor:'#e2e8f0',paddingTop:12,marginTop:12},name:{fontSize:16,fontWeight:'800',color:'#172554'},detail:{color:'#475569',marginTop:4},delete:{color:'#dc2626',fontWeight:'700',marginTop:10},edit:{color:'#1d4ed8',fontWeight:'700',marginTop:10,marginRight:22},actions:{flexDirection:'row'},cancel:{padding:12,alignItems:'center',marginTop:6},cancelText:{color:'#475569',fontWeight:'700'}});
