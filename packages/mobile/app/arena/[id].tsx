import {useLocalSearchParams} from 'expo-router';
import {ArenaDetailScreen} from '@/src/features/catalog/screens/ArenaDetailScreen';
export default function ArenaRoute(){const {id}=useLocalSearchParams<{id:string}>();return <ArenaDetailScreen id={id}/>;}
