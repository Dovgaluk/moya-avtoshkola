import React, { createContext, useContext, useMemo } from 'react';
import { StyleSheet } from 'react-native';

type ThemeMode = 'dark' | 'light';
type ThemeValue = { theme: ThemeMode; accent: string };
const ThemeContext = createContext<ThemeValue>({ theme: 'dark', accent: '#facc15' });
export const ThemeProvider = ThemeContext.Provider;
export const useAppTheme = () => useContext(ThemeContext);

const DARK: Record<string,string> = {
 '#ffffff':'#14243b','#fff':'#14243b','#f8fafc':'#f4f7fc','#f9fafb':'#14243b',
 '#f4f5f7':'#081426','#f1f5f9':'#1b2d47','#e5e7eb':'#344760','#e2e8f0':'#344760',
 '#fee2e2':'#332b32','#fff1f2':'#332b32','#fff0ed':'#332b32','#ecfdf5':'#153b35',
 '#f0fdf4':'#153b35','#fef3c7':'#3b3419','#0f172a':'#f4f7fc',
 '#1f2937':'#f4f7fc','#171923':'#f4f7fc','#334155':'#cbd7e8','#475569':'#a9b8cc',
 '#64748b':'#93a7c2','#687080':'#a9b8cc','#94a3b8':'#a9b8cc','#aab4c2':'#cbd7e8',
 '#dc2626':'#dc2626','#101216':'#081426','#101114':'#081426','#1b1d22':'#14243b',
 '#1b2028':'#14243b','#24262c':'#1b2d47','#252b35':'#1b2d47','#292f39':'#243a58',
 '#30343b':'#344760','#303640':'#243a58','#343943':'#344760','#343b46':'#344760',
 '#3b4049':'#405572','#424b59':'#405572','#46505e':'#405572'
};
const LIGHT: Record<string,string> = {
 '#101114':'#f4f5f7','#101216':'#f4f5f7','#1b1d22':'#ffffff','#1b2028':'#ffffff',
 '#24262c':'#ffffff','#252b35':'#ffffff','#292f39':'#f1f5f9','#30343b':'#e5e7eb',
 '#303640':'#e5e7eb','#343943':'#e5e7eb','#343b46':'#e5e7eb','#3b4049':'#e5e7eb',
 '#424b59':'#cbd5e1','#46505e':'#cbd5e1','#f8fafc':'#172033','#e5e7eb':'#334155',
 '#e2e8f0':'#475569','#cbd5e1':'#475569','#a1a1aa':'#64748b','#aab4c2':'#64748b',
 '#94a3b8':'#64748b','#64748b':'#64748b','#475569':'#475569','#334155':'#334155',
 '#1f2937':'#1f2937','#171717':'#171717'
};
function luminance(hex:string):number { const h=hex.replace('#',''); if(h.length!==6)return 128; const rgb=[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)); return (rgb[0]*299+rgb[1]*587+rgb[2]*114)/1000; }
function recolor(value: any, theme: ThemeMode, accent: string, key=''): any {
 if (typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value)) {
   const lower=value.toLowerCase();
   if(key==='color' || key==='textShadowColor') {
     const lum=luminance(lower);
     if(theme==='dark' && lum<125)return '#e2e8f0';
     if(theme==='light' && lum>210)return '#1f2937';
     return value;
   }
   if (lower === '#facc15' || lower === '#dc2626') return accent;
   const mapped=(theme === 'dark' ? DARK : LIGHT)[lower];
   if(mapped)return mapped;
   const lum=luminance(lower);
   if(theme==='dark' && key==='backgroundColor' && lum>225)return '#1b1d22';
   if(theme==='dark' && key==='borderColor' && lum>225)return '#343943';
   if(theme==='light' && key==='backgroundColor' && lum<45)return '#f1f5f9';
   if(theme==='light' && key==='borderColor' && lum<45)return '#e2e8f0';
   return value;
 }
 if (Array.isArray(value)) return value.map(v=>recolor(v,theme,accent,key));
 if (value && typeof value === 'object') {
   const out: any = {};
   Object.keys(value).forEach(k=>{out[k]=recolor(value[k],theme,accent,k)});
   return out;
 }
 return value;
}
export function useThemedStyles<T extends Record<string, any>>(base: T): T {
 const {theme,accent}=useAppTheme();
 return useMemo(()=>recolor(base,theme,accent),[base,theme,accent]) as T;
}
