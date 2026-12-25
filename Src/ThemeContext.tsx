import React, { createContext, useContext, useMemo } from 'react';
import { StyleSheet } from 'react-native';

type ThemeMode = 'dark' | 'light';
type ThemeValue = { theme: ThemeMode; accent: string };
const ThemeContext = createContext<ThemeValue>({ theme: 'dark', accent: '#facc15' });
export const ThemeProvider = ThemeContext.Provider;
export const useAppTheme = () => useContext(ThemeContext);

const DARK: Record<string,string> = {
 '#ffffff':'#1b1d22','#fff':'#1b1d22','#f8fafc':'#f8fafc','#f9fafb':'#1b2028',
 '#f4f5f7':'#101216','#f1f5f9':'#252b35','#e5e7eb':'#343943','#e2e8f0':'#343943',
 '#fee2e2':'#302a18','#fff1f2':'#302a18','#fff0ed':'#302a18','#ecfdf5':'#183326',
 '#f0fdf4':'#183326','#fef3c7':'#3a3218','#0f172a':'#f8fafc',
 '#1f2937':'#f8fafc','#171923':'#f8fafc','#334155':'#cbd5e1','#475569':'#a1a1aa',
 '#64748b':'#94a3b8','#687080':'#a1a1aa','#94a3b8':'#a1a1aa','#aab4c2':'#cbd5e1',
 '#dc2626':'#dc2626'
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
   // Consistent raised/3D treatment for reusable cards, buttons, chips and modal surfaces.
   if (typeof key === 'string' && /(title|label|name|text|caption|hint|desc|brand|value|subtitle|section)/i.test(key)) {
     out.flexShrink = 1;
     out.minWidth = 0;
   }
   // Raised surfaces must never be applied to text styles (e.g. buttonText,
   // cardTitle, rowLabel). React Native renders border/elevation on Text too,
   // which caused visible square frames around individual captions and labels.
   const isTextStyle = typeof key === 'string' && /(text|label|title|caption|hint|desc|name|value|subtitle|section|eyebrow|muted|small|large|heading|message|note|placeholder)/i.test(key);
   if (!isTextStyle && typeof key === 'string' && /(card|button|chip|hero|modal|tile|item|row|total|stat|person|option|add|save|primary|secondary)/i.test(key)) {
     out.elevation = Math.max(Number(out.elevation)||0, theme==='dark' ? 5 : 3);
     out.shadowColor = '#000000';
     out.shadowOpacity = theme==='dark' ? 0.28 : 0.14;
     out.shadowRadius = theme==='dark' ? 7 : 5;
     out.shadowOffset = { width: 0, height: theme==='dark' ? 4 : 3 };
     if (out.borderWidth === undefined) out.borderWidth = 1;
     if (out.borderColor === undefined) out.borderColor = theme==='dark' ? '#3b4049' : '#d7dce5';
   }
   return out;
 }
 return value;
}
export function useThemedStyles<T extends Record<string, any>>(base: T): T {
 const {theme,accent}=useAppTheme();
 return useMemo(()=>recolor(base,theme,accent),[base,theme,accent]) as T;
}
