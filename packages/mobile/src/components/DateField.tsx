import {useState} from 'react';
import {TextInput} from 'react-native';
import {useAppTheme} from '../theme/AppThemeProvider';
import {formatBirthDate,birthDateToISO} from '../lib/dateInput';
export function DateField({value,onChange,disabled,label}:{value:string;onChange:(value:string)=>void;disabled:boolean;label:string}){
 const {colors}=useAppTheme();
 const [display,setDisplay]=useState(()=>/^\d{4}-\d{2}-\d{2}$/.test(value)?value.split('-').reverse().join('/'):value);
 return <TextInput accessibilityLabel={label+' (DD/MM/AAAA)'} value={display} editable={!disabled} maxLength={10} keyboardType="number-pad" placeholder="DD/MM/AAAA" placeholderTextColor={colors.textMuted} onChangeText={text=>{const next=formatBirthDate(text);setDisplay(next);onChange(birthDateToISO(next));}} style={{minHeight:48,borderWidth:1,borderColor:colors.border,borderRadius:12,padding:12,color:colors.text,backgroundColor:colors.surfaceMuted}}/>;
}
