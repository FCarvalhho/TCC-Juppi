import { createLiveClient } from './client';
export const api=createLiveClient({base:'/api/v1/web',getToken:async()=>null,saveToken:async()=>{},clearToken:async()=>{}});
export function publicCatalogPhotoUrl(path?: string | null): string | null {
  return path && /^\/api\/v1\/catalogo\/(arenas|quadras)\/[\da-f-]+\/foto(?:\?versao=\d+)?$/i.test(path)
    ? '/api/v1/web/core' + path.slice('/api/v1'.length) : null;
}
