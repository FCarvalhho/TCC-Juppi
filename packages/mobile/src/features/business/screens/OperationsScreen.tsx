import { FocusManagedModal } from '@/src/components/FocusManagedModal';
import {RescheduleForm} from '../../booking/components/RescheduleForm';
import {useRouter} from 'expo-router';
import {useAuthSession} from '../../auth/session/AuthSessionProvider';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { AppPage } from '@/src/components/AppPage';
import { PrimaryButton } from '@/src/components/PrimaryButton';
import { useAppTheme } from '@/src/theme/AppThemeProvider';
import { ContractForm } from '../../live/ContractForm';
import { useWorkspace, type Page, type Row } from '../../live/useWorkspace';
import { detailEntries, heading, links } from '../../live/view';
import { CatalogPhotoControl } from '../components/CatalogPhotoControl';

export function OperationsScreen({initial,initialBooking,initialEdit}:{initial:Page;initialBooking?:{quadraId:string;esporteId?:number};initialEdit?:{kind:'arena'|'court';id:string}}) {
  const router=useRouter();
  const {forgetSession}=useAuthSession();
  const w=useWorkspace(initial,forgetSession);
  const bookingOpened=useRef(false);
  const editOpened=useRef(false);
  useEffect(()=>{
    if(!initialEdit||editOpened.current||!w.ready||w.busy||!w.owner)return;
    const row=w.rows.find(item=>String(item.id)===initialEdit.id);
    if(!row)return;
    const action=w.actions(row).find(item=>item.id===(initialEdit.kind==='arena'?'atualizarArena':'atualizarQuadra'));
    if(action){editOpened.current=true;w.chooseAction(action);}
  },[w,initialEdit]);
  useEffect(()=>{if(!initialBooking||!w.ready||!w.owner||w.busy||bookingOpened.current)return;bookingOpened.current=true;w.chooseAction({id:'registrar',label:'Agendar reserva presencial',schema:'RegistroPresencialRequest',params:{arena:initial.id!},initial:{modoInicio:'AGENDADO',quantidadeHoras:1,quadraId:initialBooking.quadraId,...(initialBooking.esporteId?{esporteId:initialBooking.esporteId}:{})}});},[w,initial,initialBooking]);
  const {colors}=useAppTheme();
  const [dirty,setDirty]=useState(false);
  const [modalitySearch,setModalitySearch]=useState('');
  function closeForm(){
    if(w.busy)return;const close=()=>{setDirty(false);w.setAction(null);};
    if(!dirty){close();return;}
    if(Platform.OS==='web'){if(window.confirm('Descartar as alterações não salvas?'))close();return;}
    Alert.alert('Descartar alterações?','Os dados não salvos serão perdidos.',[{text:'Continuar editando',style:'cancel'},{text:'Descartar',style:'destructive',onPress:close}]);
  }
  const [trail,setTrail]=useState<Page[]>([]);
  const card={backgroundColor:colors.surface,borderColor:colors.border,borderWidth:1,borderRadius:18,padding:18,gap:14,marginBottom:16} as const;
  const go=(page:Page)=>{setTrail([...trail,w.page]);w.navigate(page);};
  return <AppPage title={w.page.title} subtitle="Cuide dos detalhes e acompanhe cada etapa.">
    {!!trail.length && <PrimaryButton secondary label="Voltar à lista anterior" disabled={w.busy} onPress={()=>{w.navigate(trail.at(-1)!);setTrail(trail.slice(0,-1));}}/>}
    <View style={{gap:10,marginBottom:18}}>{w.topActions().filter(a=>a.id!=='buscar').map(a=><PrimaryButton key={a.id} label={a.label} disabled={w.busy} onPress={()=>w.chooseAction(a)}/>)}<PrimaryButton secondary label="Atualizar" disabled={w.busy} onPress={w.refresh}/></View>
    {w.page.kind==='arenaModalities'&&<View style={{gap:10,marginBottom:18}}><TextInput accessibilityLabel="Buscar modalidade pelo nome" placeholder="Buscar modalidade pelo nome" placeholderTextColor={colors.textMuted} maxLength={50} value={modalitySearch} onChangeText={setModalitySearch} onSubmitEditing={()=>w.navigate({...w.page,query:{nome:modalitySearch.trim(),pagina:0}})} style={{color:colors.text,backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:12,minHeight:50,paddingHorizontal:14}}/><PrimaryButton secondary label="Buscar modalidade" disabled={w.busy} onPress={()=>w.navigate({...w.page,query:{nome:modalitySearch.trim(),pagina:0}})}/></View>}
    {!!w.error&&!w.action&&<Text accessibilityRole="alert" style={{color:colors.error,marginBottom:16}}>{w.error}</Text>}
    {!!w.notice&&<Text accessibilityRole="alert" style={{color:colors.success,marginBottom:16}}>{w.notice}</Text>}
    {w.busy&&!w.action&&<ActivityIndicator color={colors.primary}/>}
    {w.result&&<View style={card}><Text style={{color:colors.text,fontWeight:'800',fontSize:18}}>Detalhes da solicitação</Text><OperationDetails row={w.result}/>{Boolean((w.result.reserva as Row|undefined)?.id)&&<PrimaryButton label="Acompanhar reserva remarcada" onPress={()=>router.push({pathname:'/booking/confirmation/[id]',params:{id:String((w.result!.reserva as Row).id)}})}/>}</View>}
    {w.rows.map((row,index)=><View key={String(row.id??row.usuarioId??index)} style={card}><Text style={{color:colors.text,fontWeight:'800',fontSize:20}}>{heading(row)}</Text><OperationDetails row={row}/>{w.owner&&(w.page.kind==='arenas'||w.page.kind==='quadras')&&!!row.id&&<CatalogPhotoControl kind={w.page.kind==='arenas'?'arena':'court'} id={String(row.id)} hasPhoto={!!row.fotoUrl} onChange={w.refresh} />}{w.page.kind==='publicCourts'&&<PrimaryButton label="Ver quadra e reservar" onPress={()=>router.push({pathname:'/venue/[id]',params:{id:String(row.id)}})}/>}
      {links(w.page,row).map(page=><PrimaryButton secondary key={page.kind} label={page.kind==='quadras'?'Quadras e horários':page.kind==='arenaModalities'?'Modalidades da arena':page.kind==='publicCourts'?'Conhecer as quadras':page.kind==='arenaBookings'?'Reservas e recebimentos':'Avaliações'} disabled={w.busy} onPress={()=>go(page)}/>)}
      {w.actions(row).filter(a=>a.id!=='removerFoto').map(a=><PrimaryButton secondary key={a.id} label={a.label} disabled={w.busy} onPress={()=>w.chooseAction(a)}/>)}
    </View>)}
    {w.ready&&!w.busy&&!w.rows.length&&<Text style={{color:colors.textMuted,marginVertical:18}}>Nenhum registro nesta página. Use as ações acima para começar.</Text>}
    {['beneficios','catalog','reservas','arenaBookings','arenaModalities','ratings','courtRatings'].includes(w.page.kind)&&<View style={{gap:10}}><Text style={{color:colors.text}}>Página {Number(w.page.query?.pagina??0)+1}</Text><PrimaryButton secondary label="Anterior" disabled={w.busy||!Number(w.page.query?.pagina??0)} onPress={()=>w.navigate({...w.page,query:{...w.page.query,pagina:Number(w.page.query?.pagina??0)-1}})}/><PrimaryButton secondary label="Próxima" disabled={w.busy||w.hasNext!==true} onPress={()=>w.navigate({...w.page,query:{...w.page.query,pagina:Number(w.page.query?.pagina??0)+1}})}/></View>}
    {w.hasNext===null&&<Text accessibilityRole="alert" style={{color:colors.textMuted}}>Não foi possível conferir a próxima página. Use Atualizar para tentar novamente.</Text>}
    <FocusManagedModal visible={!!w.action} animationType="slide" onRequestClose={closeForm}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:24,paddingTop:55,paddingBottom:50,backgroundColor:colors.background,flexGrow:1}}>
        {w.action&&<><Text accessibilityRole="header" style={{color:colors.text,fontWeight:'800',fontSize:24,marginBottom:16}}>{w.action.label}</Text>
          {!!w.action.message&&<Text style={{color:colors.textMuted,marginBottom:16}}>{w.action.message}</Text>}
          {w.action.destructive&&<Text style={{color:colors.error,marginBottom:16}}>Confira os dados antes de confirmar. Esta ação altera o registro selecionado.</Text>}
          {!!w.error&&<Text accessibilityRole="alert" style={{color:colors.error,marginBottom:16}}>{w.error}</Text>}
          {w.action.id==='remarcar'?<RescheduleForm onDirtyChange={setDirty} reservationId={w.action.params?.reserva??''} busy={w.busy} onSubmit={value=>void w.submit(value)}/>:<ContractForm key={w.action.id+JSON.stringify(w.action.initial)} schema={w.schemaFor(w.action)} initial={w.action.initial} fields={w.fields} courtUnits={w.courtUnits} options={{esporteId:w.sports,esporteIds:w.sports,quadraId:w.courts,beneficioId:w.benefits,diaDaSemana:['Domingo','Segunda-feira','Terça-feira','Quarta-feira','Quinta-feira','Sexta-feira','Sábado'].map((label,value)=>({label,value}))}} busy={w.busy} onDirtyChange={setDirty} submitLabel={w.action.id==='definirHorarios'?'Concluir e fechar':w.action.destructive?'Confirmar ação':w.action.label} onSubmit={value=>void w.submit(value)}/>}
          <View style={{marginTop:16}}><PrimaryButton secondary label="Voltar sem salvar" disabled={w.busy} onPress={closeForm}/></View>
        </>}
      </ScrollView>
    </FocusManagedModal>
  </AppPage>;
}

export function OperationDetails({row}:{row:Row}) {
  const {colors}=useAppTheme();
  return <View style={{gap:10}}>{detailEntries(row).map(([label,value])=><View key={label} style={{gap:3}}><Text style={{color:colors.textMuted,fontSize:12}}>{label}</Text><Text style={{color:colors.text,fontSize:15}}>{value}</Text></View>)}
    {Object.entries(row).filter(([key,value])=>!key.endsWith('Ids')&&value&&typeof value==='object').map(([key,value])=><View key={key} style={{gap:10}}>{(Array.isArray(value)?value:[value]).map((item,index)=>item&&typeof item==='object'?<OperationDetails key={index} row={item as Row}/>:null)}</View>)}
  </View>;
}
