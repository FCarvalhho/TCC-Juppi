import {useLocalSearchParams} from 'expo-router';
import {PaymentReturnScreen} from '../../src/features/booking/screens/PaymentReturnScreen';
export default function PaymentReturnRoute(){const {checkout}=useLocalSearchParams<{checkout?:string}>();return <PaymentReturnScreen checkout={typeof checkout==='string'?checkout:''}/>;}
