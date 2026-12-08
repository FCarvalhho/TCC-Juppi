import {useLocalSearchParams} from 'expo-router';
import {OperationsScreen} from '@/src/features/business/screens/OperationsScreen';
export default function ArenaReviewsRoute(){const {id}=useLocalSearchParams<{id:string}>();return <OperationsScreen initial={{kind:'ratings',title:'Avaliações da arena',id}}/>;}
