import { showAppDialog } from '../Components/AppDialog';
import React, { useEffect, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { SchoolProfile } from '../types';

export type AppTheme = 'dark' | 'light';
type Props = { theme: AppTheme; onThemeChange: (theme: AppTheme) => void; accent: string; onAccentChange: (accent: string) => void; school: SchoolProfile; onSchoolChange: (school: SchoolProfile) => void };

const fields: {key:keyof SchoolProfile; label:string; placeholder?:string; multiline?:boolean}[] = [
  {key:'legalForm',label:'Организационно-правовая форма',placeholder:'ООО / ИП'},
  {key:'fullName',label:'Полное название автошколы'},
  {key:'shortName',label:'Краткое название'},
  {key:'inn',label:'ИНН'}, {key:'ogrn',label:'ОГРН / ОГРНИП'}, {key:'kpp',label:'КПП'},
  {key:'phone',label:'Телефон автошколы'}, {key:'email',label:'Электронная почта'}, {key:'website',label:'Сайт'},
  {key:'director',label:'Директор'}, {key:'directorPhone',label:'Телефон директора'}, {key:'directorEmail',label:'Почта директора'},
  {key:'legalAddress',label:'Юридический адрес',multiline:true}, {key:'actualAddress',label:'Фактический адрес',multiline:true},
  {key:'trainingAddress',label:'Адрес учебного класса',multiline:true},
  {key:'bankName',label:'Банк'}, {key:'bik',label:'БИК'}, {key:'bankAccount',label:'Расчётный счёт'}, {key:'correspondentAccount',label:'Корреспондентский счёт'},
  {key:'notes',label:'Дополнительные сведения',multiline:true},
];

export default function SettingsScreen({ theme, onThemeChange, accent, onAccentChange, school, onSchoolChange }: Props) {
  const dark = theme === 'dark';
  const [form,setForm] = useState<SchoolProfile>(school||{});
  const [accentDraft,setAccentDraft] = useState(accent);
  useEffect(()=>setForm(school||{}),[school]);
  useEffect(()=>setAccentDraft(accent),[accent]);
  const c = dark ? { bg:'#101114', card:'#1b1d22', title:'#f8fafc', text:'#cbd5e1', accent, border:'#30343b', soft:'#292027', input:'#252b35' } : { bg:'#f4f5f7', card:'#ffffff', title:'#171923', text:'#687080', accent, border:'#e5e7eb', soft:'#fff0ed', input:'#f8fafc' };
  const setField=(key:keyof SchoolProfile,value:string)=>{const next={...form,[key]:value};setForm(next);onSchoolChange(next);};
  const pickLogo=async()=>{try{const p=await ImagePicker.requestMediaLibraryPermissionsAsync();if(!p.granted){showAppDialog('Нет доступа к фото','Разреши доступ к галерее в настройках телефона.');return;}const r=await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],allowsEditing:true,aspect:[1,1],quality:0.85});if(!r.canceled&&r.assets[0])setField('logoUri',r.assets[0].uri);}catch{showAppDialog('Ошибка','Не удалось выбрать логотип.');}};
  return <ScrollView style={[s.screen,{backgroundColor:c.bg}]} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
    <Text style={[s.eyebrow,{color:c.accent}]}>ПЕРСОНАЛИЗАЦИЯ</Text><Text style={[s.title,{color:c.title}]}>Настройки</Text><Text style={[s.intro,{color:c.text}]}>Настрой приложение под свою работу.</Text>
    <View style={[s.card,{backgroundColor:c.card,borderColor:c.border}]}>
      <View style={s.cardHeading}><View style={[s.headingIcon,{backgroundColor:c.soft}]}><Text style={{fontSize:18}}>◐</Text></View><Text style={[s.cardTitle,{color:c.title}]}>Оформление</Text></View>
      <Text style={[s.text,{color:c.text}]}>Выбери внешний вид приложения. Настройка сохраняется на этом устройстве.</Text>
      <View style={s.options}>
        <TouchableOpacity accessibilityRole="button" onPress={()=>onThemeChange('dark')} style={[s.option,{borderColor:dark?c.accent:c.border,backgroundColor:dark?c.soft:c.card}]}>
          <Text style={[s.optionTitle,{color:c.title}]}>🌙 Тёмная тема</Text><Text style={[s.optionHint,{color:c.text}]}>Графитовый фон · красные и жёлтые акценты</Text>{dark&&<Text style={[s.chosen,{color:c.accent}]}>✓ Выбрана</Text>}
        </TouchableOpacity>
        <TouchableOpacity accessibilityRole="button" onPress={()=>onThemeChange('light')} style={[s.option,{borderColor:!dark?c.accent:c.border,backgroundColor:c.card}]}>
          <Text style={[s.optionTitle,{color:c.title}]}>☀️ Светлая тема</Text><Text style={[s.optionHint,{color:c.text}]}>Светлый фон · контрастные акценты</Text>{!dark&&<Text style={[s.chosen,{color:c.accent}]}>✓ Выбрана</Text>}
        </TouchableOpacity>
      </View>
      <Text style={[s.subheading,{color:c.title}]}>Цветовая схема</Text>
      <Text style={[s.text,{color:c.text}]}>Выбери цвет активных элементов и кнопок. Он применяется к шапке приложения, меню и настройкам.</Text>
      <View style={s.swatches}>{[{name:'Жёлтый',value:'#facc15'},{name:'Красный',value:'#ef4444'},{name:'Синий',value:'#3b82f6'},{name:'Бирюзовый',value:'#14b8a6'},{name:'Зелёный',value:'#22c55e'},{name:'Фиолетовый',value:'#a78bfa'},{name:'Оранжевый',value:'#f97316'},{name:'Розовый',value:'#ec4899'}].map(x=><TouchableOpacity key={x.value} accessibilityRole="button" accessibilityLabel={`Выбрать цвет ${x.name}`} onPress={()=>onAccentChange(x.value)} style={[s.swatch,{backgroundColor:x.value,borderColor:accent===x.value?c.title:c.border}]}>{accent===x.value&&<Text style={{color:'#111',fontWeight:'900'}}>✓</Text>}</TouchableOpacity>)}</View>
      <View style={s.customColorRow}><Text style={[s.label,{color:c.text}]}>Свой HEX-цвет</Text><TextInput value={accentDraft} onChangeText={setAccentDraft} autoCapitalize="characters" autoCorrect={false} maxLength={7} placeholder="#RRGGBB" placeholderTextColor={c.text} style={[s.hexInput,{color:c.title,borderColor:c.border,backgroundColor:c.input}]}/><View style={[s.colorPreview,{backgroundColor:/^#[0-9a-fA-F]{6}$/.test(accentDraft)?accentDraft:accent}]}/><TouchableOpacity accessibilityRole="button" onPress={()=>{if(/^#[0-9a-fA-F]{6}$/.test(accentDraft))onAccentChange(accentDraft);else showAppDialog("Неверный цвет","Введи HEX в формате #RRGGBB.");}} style={[s.applyColor,{backgroundColor:c.accent}]}><Text style={s.applyColorText}>Применить</Text></TouchableOpacity></View>
    </View>
    <View style={[s.card,{backgroundColor:c.card,borderColor:c.border}]}>
      <View style={s.cardHeading}><View style={[s.headingIcon,{backgroundColor:c.soft}]}><Text style={{fontSize:18}}>🏫</Text></View><Text style={[s.cardTitle,{color:c.title}]}>Данные автошколы</Text></View>
      <Text style={[s.text,{color:c.text}]}>Заполни реквизиты и контакты. Изменения сохраняются автоматически на устройстве.</Text>
      <TouchableOpacity onPress={pickLogo} style={[s.logoPick,{borderColor:c.border,backgroundColor:c.input}]}>
        {form.logoUri?<Image source={{uri:form.logoUri}} style={s.logo}/>:<Text style={[s.logoPlaceholder,{color:c.accent}]}>＋ Добавить логотип автошколы</Text>}
      </TouchableOpacity>
      {fields.map(item=><View key={String(item.key)} style={s.field}><Text style={[s.label,{color:c.text}]}>{item.label}</Text><TextInput value={String(form[item.key]??'')} onChangeText={v=>setField(item.key,v)} placeholder={item.placeholder||item.label} placeholderTextColor={dark?'#737b87':'#9ca3af'} multiline={!!item.multiline} style={[s.input,{backgroundColor:c.input,borderColor:c.border,color:c.title},item.multiline&&s.multiline]}/></View>)}
    </View>
    <View style={[s.card,{backgroundColor:c.card,borderColor:c.border}]}><View style={s.cardHeading}><View style={[s.headingIcon,{backgroundColor:c.soft}]}><Text style={{fontSize:17}}>▣</Text></View><Text style={[s.cardTitle,{color:c.title}]}>Хранение данных</Text></View><Text style={[s.text,{color:c.text}]}>Данные и настройки автошколы сохраняются локально на этом устройстве.</Text></View>
    <View style={[s.card,{backgroundColor:c.card,borderColor:c.border}]}><View style={s.cardHeading}><View style={[s.headingIcon,{backgroundColor:c.soft}]}><Text style={{fontSize:17}}>☁</Text></View><Text style={[s.cardTitle,{color:c.title}]}>Облачная синхронизация</Text></View><Text style={[s.text,{color:c.text}]}>Supabase ещё не подключён: схема таблиц, авторизация и политики доступа требуют отдельной настройки.</Text></View>
  </ScrollView>;
}
const s=StyleSheet.create({screen:{flex:1},content:{padding:18,gap:13,paddingBottom:36},eyebrow:{fontSize:10,fontWeight:'900',letterSpacing:1.6,marginTop:4},title:{fontSize:28,fontWeight:'900',letterSpacing:-.6},intro:{fontSize:13,marginTop:-8,marginBottom:5},card:{padding:16,borderRadius:18,borderWidth:1},cardHeading:{flexDirection:'row',alignItems:'center',gap:10,marginBottom:8},headingIcon:{width:36,height:36,borderRadius:12,alignItems:'center',justifyContent:'center'},cardTitle:{fontSize:16,fontWeight:'900'},text:{lineHeight:21,fontSize:13},options:{gap:9,marginTop:12},option:{borderWidth:1.5,borderRadius:14,padding:14},optionTitle:{fontSize:15,fontWeight:'900'},optionHint:{fontSize:12,marginTop:5},chosen:{fontSize:12,fontWeight:'900',marginTop:8},note:{fontSize:11,lineHeight:17,marginTop:10},subheading:{fontSize:14,fontWeight:'900',marginTop:16,marginBottom:6},swatches:{flexDirection:'row',flexWrap:'wrap',gap:12,marginTop:12},swatch:{width:38,height:38,borderRadius:19,borderWidth:3,alignItems:'center',justifyContent:'center'},customColorRow:{flexDirection:'row',alignItems:'center',gap:10,marginTop:12},hexInput:{borderWidth:1,borderRadius:9,padding:9,minWidth:95,textAlign:'center'},colorPreview:{width:30,height:30,borderRadius:8},applyColor:{paddingVertical:10,paddingHorizontal:12,borderRadius:9},applyColorText:{color:'#111827',fontWeight:'900',fontSize:12},logoPick:{minHeight:92,borderWidth:1,borderStyle:'dashed',borderRadius:13,alignItems:'center',justifyContent:'center',marginTop:10,marginBottom:8,padding:10},logo:{width:82,height:82,borderRadius:16},logoPlaceholder:{fontWeight:'800'},field:{marginTop:9},label:{fontSize:12,fontWeight:'800',marginBottom:5},input:{borderWidth:1,borderRadius:11,padding:12,minHeight:44},multiline:{minHeight:76,textAlignVertical:'top'}});
