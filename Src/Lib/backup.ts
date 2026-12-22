import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import JSZip from 'jszip';
import * as DocumentPicker from 'expo-document-picker';
import { AppData } from '../types';

const photoFields:[string,string][]=[['students','photoUri'],['instructors','photoUri'],['methodists','photoUri'],['vehicles','photoUri'],['messages','imageUri']];
export async function createBackup(data:AppData,share=true,prefix='moya-avtoshkola-backup-'){
  const zip=new JSZip();
  const copy=JSON.parse(JSON.stringify(data)) as AppData;
  const photos:Record<string,string>={};
  for(const [collection,field] of photoFields){
    const items=(copy as any)[collection]||[];
    for(let i=0;i<items.length;i++){
      const uri=items[i]?.[field];
      if(typeof uri==='string'&&uri.startsWith('file://')){
        try{const b64=await FileSystem.readAsStringAsync(uri,{encoding:FileSystem.EncodingType.Base64});const key=`photos/${collection}_${i}.bin`;zip.file(key,b64,{base64:true});photos[`${collection}:${i}:${field}`]=key;}
        catch(e){console.warn('Не удалось включить фото в резервную копию',e);}
      }
    }
  }
  const schoolLogo=copy.school?.logoUri;
  if(typeof schoolLogo==='string'&&schoolLogo.startsWith('file://')){
    try{const b64=await FileSystem.readAsStringAsync(schoolLogo,{encoding:FileSystem.EncodingType.Base64});const key='photos/school_logo.bin';zip.file(key,b64,{base64:true});photos['school:logoUri']=key;}
    catch(e){console.warn('Не удалось включить логотип в резервную копию',e);}
  }
  zip.file('data.json',JSON.stringify(copy,null,2));
  zip.file('photos.json',JSON.stringify(photos,null,2));
  zip.file('README.txt','Резервная копия приложения «Моя автошкола». Содержит данные и доступные локальные фотографии.');
  const b64=await zip.generateAsync({type:'base64',compression:'DEFLATE'});
  const stamp=new Date().toISOString().replace(/[:.]/g,'-');
  const uri=(FileSystem.documentDirectory||FileSystem.cacheDirectory||'')+`${prefix}${stamp}.zip`;
  await FileSystem.writeAsStringAsync(uri,b64,{encoding:FileSystem.EncodingType.Base64});
  if(share&&await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri,{mimeType:'application/zip',dialogTitle:'Сохранить резервную копию'});
  return uri;
}
export async function createAutomaticBackup(data:AppData){
  const uri=await createBackup(data,false,'moya-avtoshkola-auto-backup-');
  const directory=FileSystem.documentDirectory||FileSystem.cacheDirectory;
  if(!directory)return uri;
  try{
    const files=await FileSystem.readDirectoryAsync(directory);
    const backups=files.filter(name=>name.startsWith('moya-avtoshkola-auto-backup-')&&name.endsWith('.zip')).sort().reverse();
    for(const name of backups.slice(7))await FileSystem.deleteAsync(directory+name,{idempotent:true});
  }catch(error){console.warn('Не удалось очистить старые автоматические копии',error);}
  return uri;
}

export async function pickAndReadBackup():Promise<AppData|null>{
  const picked=await DocumentPicker.getDocumentAsync({type:['application/zip','application/x-zip-compressed'],copyToCacheDirectory:true});
  if(picked.canceled||!picked.assets?.[0]?.uri)return null;
  const b64=await FileSystem.readAsStringAsync(picked.assets[0].uri,{encoding:FileSystem.EncodingType.Base64});
  const zip=await JSZip.loadAsync(b64,{base64:true});
  const dataFile=zip.file('data.json');if(!dataFile)throw new Error('В архиве отсутствует data.json');
  const data=JSON.parse(await dataFile.async('string')) as AppData;
  if(!Array.isArray(data.students)||!Array.isArray(data.payments))throw new Error('Неверный формат резервной копии');
  const mapFile=zip.file('photos.json');
  if(mapFile){const map=JSON.parse(await mapFile.async('string')) as Record<string,string>;
    for(const [key,path] of Object.entries(map)){
      const file=zip.file(path);if(!file)continue;
      const photo=await file.async('base64');
      if(key==='school:logoUri'){
        const out=(FileSystem.cacheDirectory||FileSystem.documentDirectory||'')+`restored_school_logo_${Date.now()}.jpg`;
        await FileSystem.writeAsStringAsync(out,photo,{encoding:FileSystem.EncodingType.Base64});
        data.school={...(data.school||{}),logoUri:out};
        continue;
      }
      const [collection,indexText,field]=key.split(':');const item=(data as any)[collection]?.[Number(indexText)];if(!item)continue;
      const out=(FileSystem.cacheDirectory||FileSystem.documentDirectory||'')+`restored_${collection}_${indexText}_${Date.now()}.jpg`;
      await FileSystem.writeAsStringAsync(out,photo,{encoding:FileSystem.EncodingType.Base64});item[field]=out;
    }
  }
  return data;
}
