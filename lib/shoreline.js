import L from "leaflet";
import coast from "@/data/wine-lakes.json";
import origins from "@/data/origins.json";

// Clipped, generalized Natural Earth lake outlines. This layer sits behind
// road tiles, even when the provider returns only part of the current view.
export function addShoreline(map, layers, warning) {
  const pane="localShoreline";
  const el=map.createPane(pane);
  el.style.zIndex="150";
  el.style.pointerEvents="none";
  L.geoJSON(coast,{pane,interactive:false,style:{color:"#82aaaf",weight:1.2,fillColor:"#b7d8de",fillOpacity:1}}).addTo(map);
  const labels=L.layerGroup();
  const placeNames=()=>{
    if(!map.hasLayer(labels))return;
    labels.clearLayers();
    const avoid=[];
    map.eachLayer(layer=>{
      if(layer.options?.interactive && layer.getLatLng){
        const {x,y}=map.latLngToContainerPoint(layer.getLatLng());
        avoid.push({x,y,w:13,h:14});
      }
    });
    const {x:width,y:height}=map.getSize();
    for (const [name,p] of Object.entries(origins)) {
      const pt=map.latLngToContainerPoint(p),w=3.6*name.length+3;
      const offsets=[[0,21],[0,-20],[-w-14,0],[w+14,0],[-w,-22],[w,22],[-w,22],[w,-22]];
      for(const [dx,dy] of offsets){
        const x=pt.x+dx,y=pt.y+dy;
        if(x<w+4||x>width-w-4||y<22||y>height-22)continue;
        if(avoid.some(a=>Math.abs(a.x-x)<a.w+w && Math.abs(a.y-y)<a.h+10))continue;
        L.marker([p.lat,p.lng],{
          pane,keyboard:false,interactive:false,
          icon:L.divIcon({className:"town-caption",html:name,iconSize:[116,18],iconAnchor:[58-dx,9-dy]}),
        }).addTo(labels);
        avoid.push({x,y,w,h:11});
        break;
      }
    }
  };
  map.on("moveend",placeNames);
  const update=()=>{
    const tiles=Array.from(map.getContainer().querySelectorAll(".leaflet-tile"));
    const missing=tiles.some(i=>i.complete && !i.naturalWidth);
    if(warning)warning.hidden=!missing;
    if(missing && !map.hasLayer(labels)){labels.addTo(map);placeNames();}
    if(!missing && map.hasLayer(labels))map.removeLayer(labels);
  };
  for(const layer of layers){
    layer.on("tileerror load",update);
  }
}
