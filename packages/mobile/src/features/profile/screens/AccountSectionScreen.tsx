import { OperationsScreen } from '../../business/screens/OperationsScreen';
import { SecondaryScreen } from '@/src/components/SecondaryScreen';
import { MyBookingsScreen } from '@/src/features/booking/screens/MyBookingsScreen';
import type { BookingService } from '@/src/features/booking/types/booking';
import { EditProfileScreen } from './EditProfileScreen';
import { SettingsScreen } from './SettingsScreen';
export function AccountSectionScreen({section,bookings}:{section:string;bookings:BookingService}){
 if(section==='benefits')return <OperationsScreen initial={{kind:'beneficios',title:'Meus benefícios'}}/>;
 if(section==='profiles')return <OperationsScreen initial={{kind:'perfil',title:'Perfis e interesses'}}/>;
 if(section==='solutions')return <OperationsScreen initial={{kind:'reservas',title:'Reembolsos e remarcações'}}/>;
 if(section==='settings')return <SettingsScreen/>;
 if(section==='edit')return <EditProfileScreen/>;
 if(section==='purchases')return <MyBookingsScreen service={bookings} view="upcoming"/>;
 if(section==='history')return <MyBookingsScreen service={bookings} view="history"/>;
 if(section==='reviews')return <MyBookingsScreen service={bookings} view="reviews"/>;
 return <SecondaryScreen title="Opção indisponível" message="Este recurso não está disponível."/>;
}
