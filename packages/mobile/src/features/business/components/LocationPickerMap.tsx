import { useEffect, useRef, useState } from 'react';
import { Platform, Text, View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { useAppTheme } from '@/src/theme/AppThemeProvider';

export type LocationPoint = { latitude: number; longitude: number };

function mapHtml(choices: LocationPoint[], selected?: LocationPoint) {
  const points = JSON.stringify(choices.map(({ latitude, longitude }) => [latitude, longitude]));
  const initial = JSON.stringify(selected ? [selected.latitude, selected.longitude] : null);
  return `<!doctype html><html lang="pt-BR"><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no" />
    <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
    <style>html,body,#map{width:100%;height:100%;margin:0}body{font-family:sans-serif}.leaflet-container{background:#e7eff3}</style></head>
    <body><div id="map"></div><script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script><script>
    if (!window.L) { window.ReactNativeWebView.postMessage('map-error'); }
    else {
      const choices=${points}, initial=${initial};
      const map=L.map('map').setView(initial || choices[0] || [-15.78,-47.93],initial || choices.length ? 15 : 4);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap contributors'}).addTo(map);
      const markers=choices.map((point,index)=>L.circleMarker(point,{radius:9,color:'#0343a4',fillColor:'#84d7f7',fillOpacity:.95}).addTo(map).bindTooltip(String(index+1)));
      if (!initial && choices.length > 1) map.fitBounds(L.latLngBounds(choices),{padding:[30,30],maxZoom:16});
      let pin;
      function emit(point){window.ReactNativeWebView.postMessage(JSON.stringify({latitude:point.lat,longitude:point.lng}));}
      window.setSelectedPoint=function(lat,lng){if(!Number.isFinite(lat)||!Number.isFinite(lng))return;
        if(pin)pin.setLatLng([lat,lng]);else {pin=L.marker([lat,lng],{draggable:true}).addTo(map);pin.on('dragend',()=>emit(pin.getLatLng()));}
        map.setView([lat,lng],Math.max(map.getZoom(),15));};
      markers.forEach((marker,index)=>marker.on('click',event=>{L.DomEvent.stopPropagation(event);window.setSelectedPoint(...choices[index]);emit(marker.getLatLng());}));
      map.on('click',event=>{window.setSelectedPoint(event.latlng.lat,event.latlng.lng);emit(event.latlng);});
      if(initial)window.setSelectedPoint(...initial);
      setTimeout(()=>map.invalidateSize(),120);
    }
    </script></body></html>`;
}

export function LocationPickerMap({ choices, selected, onChoose }: {
  choices: LocationPoint[]; selected?: LocationPoint; onChoose: (point: LocationPoint) => void;
}) {
  const { colors } = useAppTheme();
  const webview = useRef<WebView>(null);
  const [error, setError] = useState(false);
  const pointsKey = choices.map(point => `${point.latitude}:${point.longitude}`).join('|');
  const latitude = selected?.latitude, longitude = selected?.longitude;
  useEffect(() => {
    if (latitude != null && longitude != null) webview.current?.injectJavaScript(`window.setSelectedPoint?.(${latitude},${longitude});true;`);
  }, [latitude, longitude]);
  function message(event: WebViewMessageEvent) {
    if (event.nativeEvent.data === 'map-error') { setError(true); return; }
    try {
      const point = JSON.parse(event.nativeEvent.data) as LocationPoint;
      if (Number.isFinite(point.latitude) && Number.isFinite(point.longitude)
        && Math.abs(point.latitude) <= 90 && Math.abs(point.longitude) <= 180) onChoose(point);
    } catch { /* Mensagens desconhecidas não alteram a localização. */ }
  }
  if (Platform.OS === 'web') return <Text style={{ color: colors.textMuted }}>Para marcar no mapa, abra este cadastro no aplicativo mobile.</Text>;
  return <View style={{ height: 290, borderWidth: 1, borderColor: colors.border, borderRadius: 15, overflow: 'hidden' }}>
    {error ? <Text style={{ color: colors.error, padding: 16 }}>Não foi possível abrir o mapa. Confira a conexão e tente pela busca de endereço ou CEP.</Text>
      : <WebView key={pointsKey} ref={webview} source={{ html: mapHtml(choices, selected), baseUrl: 'https://localhost/' }} originWhitelist={['*']}
        onMessage={message} onError={() => setError(true)} javaScriptEnabled />}
  </View>;
}
