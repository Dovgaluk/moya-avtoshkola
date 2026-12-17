import React,{useEffect,useState} from 'react';
import { SafeAreaView,View,Text,TouchableOpacity,ScrollView,StyleSheet,StatusBar } from 'react-native';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
import HomeScreen from './src/screens/HomeScreen';
import StudentsScreen from './src/screens/StudentsScreen';
import BasicScreen from './src/screens/BasicScreen';
import { loadLocal,saveLocal } from './src/lib/storage';
import { AppData } from './src/types';

const initial:AppData={students:[],expenses:[],payments:[]};
const tabs=[['Главная','home'],['Ученики','students'],['Касса','cash'],['Расходы','expenses'],['Отчёты','reports'],['Календарь','calendar'],['Инструкторы','instructors']] as const;
export default function App(){
 const [tab,setTab]=useState('home'); const [data,setData]=useState<AppData>(initial);
 useEffect(()=>{loadLocal(initial).then(setData)},[]);
 useEffect(()=>{saveLocal(data)},[data]);
 const title=tabs.find(t=>t[1]===tab)?.[0]||'Моя автошкола';
 return <SafeAreaView style={s.safe}><ExpoStatusBar style="dark"/><View style={s.header}><Text style={s.brand}>МОЯ АВТОШКОЛА</Text><Text style={s.headerTitle}>{title}</Text></View>
 <View style={s.content}>{tab==='home'?<HomeScreen data={data}/>:tab==='students'?<StudentsScreen students={data.students}/>:<BasicScreen title={title} description="Управление автошколой"/>}</View>
 <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.nav} contentContainerStyle={s.navInner}>{tabs.map(([label,id])=><TouchableOpacity key={id} onPress={()=>setTab(id)} style={[s.navItem,tab===id&&s.active]}><Text style={[s.navText,tab===id&&s.activeText]}>{label}</Text></TouchableOpacity>)}</ScrollView>
 </SafeAreaView>
}
const s=StyleSheet.create({safe:{flex:1,backgroundColor:'#f1f5f9',paddingTop:StatusBar.currentHeight||0},header:{paddingHorizontal:18,paddingTop:12,paddingBottom:10,backgroundColor:'#fff'},brand:{fontSize:11,fontWeight:'800',letterSpacing:1.5,color:'#64748b'},headerTitle:{fontSize:20,fontWeight:'800',color:'#172554',marginTop:4},content:{flex:1},nav:{maxHeight:64,backgroundColor:'#fff',borderTopWidth:1,borderTopColor:'#e2e8f0'},navInner:{alignItems:'center',paddingHorizontal:8,gap:4},navItem:{paddingVertical:12,paddingHorizontal:13,borderRadius:10},active:{backgroundColor:'#dbeafe'},navText:{fontSize:12,color:'#475569',fontWeight:'600'},activeText:{color:'#1d4ed8'}});
