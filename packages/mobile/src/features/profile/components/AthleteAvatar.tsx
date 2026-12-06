import { useCallback,useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Image,Text } from 'react-native';
import { profileService } from '../api';
import { useAppTheme } from '@/src/theme/AppThemeProvider';
export function AthleteAvatar({email}:{email:string}){const [photo,setPhoto]=useState('');const {colors}=useAppTheme();useFocusEffect(useCallback(()=>{if(!email)return;let active=true;profileService.photo().then(src=>{if(active)setPhoto(src);}).catch(()=>{if(active)setPhoto('');});return()=>{active=false;};},[email]));return photo?<Image source={{uri:photo}} accessibilityLabel="Foto do atleta" style={{width:58,height:58,borderRadius:29}}/>:<Text style={{color:colors.primary,fontSize:25}}>●</Text>;}
