import { OperationsScreen } from '@/src/features/business/screens/OperationsScreen';
import { useLocalSearchParams } from 'expo-router';
export default function OperationsRoute(){
  const { arena, name, edit, court } = useLocalSearchParams<{ arena?: string; name?: string; edit?: 'arena'|'court'; court?: string }>();
  return <OperationsScreen initial={arena&&edit!=='arena'?{kind:'quadras',title:`Quadras · ${name??'Minha arena'}`,id:arena,arenaId:arena}:{kind:'arenas',title:'Arenas e operação'}}
    initialEdit={edit==='arena'&&arena?{kind:'arena',id:arena}:edit==='court'&&court?{kind:'court',id:court}:undefined}/>;
}
