import React from 'react';
import { View,Text,StyleSheet } from 'react-native';
export default function BasicScreen({title,description,theme='dark'}:{title:string;description:string;theme?:'dark'|'light'}) {
 const dark=theme==='dark';
 return <View style={[s.wrap,dark&&{backgroundColor:'#101114'}]}><Text style={[s.title,dark&&{color:'#f8fafc'}]}>{title}</Text><Text style={[s.desc,dark&&{color:'#a1a1aa'}]}>{description}</Text><View style={[s.card,dark&&{backgroundColor:'#1b1d22',borderWidth:1,borderColor:'#30343b'}]}><Text style={[s.info,dark&&{color:'#cbd5e1'}]}>Раздел подготовлен. После проверки структуры Supabase здесь будут включены рабочие операции и синхронизация.</Text></View></View>;
}
const s=StyleSheet.create({wrap:{padding:18,flex:1},title:{fontSize:25,fontWeight:'800',color:'#1f2937'},desc:{color:'#64748b',marginTop:6},card:{backgroundColor:'#fff',padding:16,borderRadius:14,marginTop:18},info:{lineHeight:22,color:'#334155'}});
