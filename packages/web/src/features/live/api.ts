import { createLiveClient } from './client';
export const api=createLiveClient({base:'/api/v1/web',getToken:async()=>null,saveToken:async()=>{},clearToken:async()=>{}});
