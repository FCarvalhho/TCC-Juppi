import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { sessionService } from '../auth/session/sessionService';
import { createLiveClient } from './client';
const host=Constants.expoConfig?.hostUri?.split(':')[0]??(Platform.OS==='android'?'10.0.2.2':'localhost');
const origin=process.env.EXPO_PUBLIC_BFF_URL??`http://${Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.hostname : host}:3333`;
export const api=createLiveClient({base:origin+(Platform.OS==='web'?'/api/v1/web':'/api/v1/mobile'),getToken:()=>Platform.OS==='web'?Promise.resolve(null):sessionService.getAccessToken(),saveToken:sessionService.saveAccessToken,clearToken:sessionService.clear});
export function publicCatalogPhotoUrl(path?: string | null): string | null {
  return path && /^\/api\/v1\/catalogo\/(arenas|quadras)\/[\da-f-]+\/foto(?:\?versao=\d+)?$/i.test(path)
    ? origin + (Platform.OS==='web'?'/api/v1/web':'/api/v1/mobile') + '/core' + path.slice('/api/v1'.length) : null;
}
