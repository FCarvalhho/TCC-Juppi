import { useLocalSearchParams } from 'expo-router';
import { AccountSectionScreen } from '@/src/features/profile/screens/AccountSectionScreen';
import { bookingService } from '@/src/features/integration/services';
export default function AccountRoute(){const {section}=useLocalSearchParams<{section:string}>();return <AccountSectionScreen section={section??''} bookings={bookingService}/>;}
