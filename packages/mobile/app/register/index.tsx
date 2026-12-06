import { RegistrationChoiceScreen } from '@/src/features/registration/screens/RegistrationChoiceScreen';
import { registrationService } from '@/src/features/integration/services';
export default function RegisterRoute(){return <RegistrationChoiceScreen service={registrationService}/>;}
