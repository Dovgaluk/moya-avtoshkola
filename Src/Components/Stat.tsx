import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
export default function Stat({label,value,dark=false}:{label:string;value:string|number;dark?:boolean}) {
  return <View style={[s.box,dark&&s.darkBox]}><View style={[s.marker,{backgroundColor:dark?'#ef4444':'#dc2626'}]}/><Text numberOfLines={1} adjustsFontSizeToFit style={[s.value,dark&&{color:'#f8fafc'}]}>{value}</Text><Text style={[s.label,dark&&{color:'#9ca3af'}]}>{label}</Text></View>;
}
const s=StyleSheet.create({box:{backgroundColor:'#fff',padding:14,borderRadius:16,minWidth:'47%',flexGrow:1,borderWidth:1,borderColor:'#e5e7eb'},darkBox:{backgroundColor:'#1b1d22',borderColor:'#30343b'},marker:{height:3,width:22,borderRadius:3,marginBottom:11},value:{fontSize:22,fontWeight:'900',color:'#171923'},label:{fontSize:11,fontWeight:'700',color:'#687080',marginTop:5}});
