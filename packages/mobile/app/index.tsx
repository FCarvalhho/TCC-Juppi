import { Redirect } from 'expo-router';
import { useAuthSession } from '@/src/features/auth/session/AuthSessionProvider';
import { LoginScreen } from '@/src/features/auth/screens/LoginScreen';
import { authService } from '@/src/features/integration/services';
export default function LoginRoute(){const {account}=useAuthSession();if(account)return <Redirect href={account.role==='owner'?'/manager':'/(tabs)'}/>;return <LoginScreen service={authService}/>;}
