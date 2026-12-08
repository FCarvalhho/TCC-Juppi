import { useLocalSearchParams } from 'expo-router';
import { OperationsScreen } from '@/src/features/business/screens/OperationsScreen';
export default function ReviewsRoute(){const {id}=useLocalSearchParams<{id:string}>();return <OperationsScreen initial={{kind:'courtRatings',title:'Avaliações da quadra',id}}/>;}
