import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
export default function Stat({label,value,dark=false}:{label:string;value:string|number;dark?:boolean}) {
  return <View style={[s.box,dark&&{backgroundColor:'#1b1d22',borderWidth:1,borderColor:'#30343b'}]}><Text style={[s.value,dark&&{color:'#f8fafc'}]}>{value}</Text><Text style={[s.label,dark&&{color:'#a1a1aa'}]}>{label}</Text></View>;
}
const s=StyleSheet.create({box:{backgroundColor:'#fff',padding:14,borderRadius:14,minWidth:'45%',flexGrow:1},value:{fontSize:22,fontWeight:'800',color:'#172554'},label:{fontSize:12,color:'#64748b',marginTop:5}});
