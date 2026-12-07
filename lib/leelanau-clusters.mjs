// Editorial planning catchments, not official trail boundaries or driving isochrones.
// Overlap is intentional: a nearby stop can belong to more than one day.
export const CLUSTERS = [
 {id:"suttons-bay",name:"Suttons Bay",theme:"Sparkling wine, cider & beer",tradeoff:"Best mixed-interest starting point on the east side; outlying vineyards and the village are not all walkable.",towns:["Suttons Bay","Traverse City"],include:[],anchor:"Suttons Bay"},
 {id:"lake-leelanau",name:"Lake Leelanau",theme:"Vineyards & the Narrows",tradeoff:"A central wine-focused base with several nearby estates; allow road time around the lake.",towns:["Lake Leelanau","Cedar"],include:["tandem-ciders","bardenhagen-berries"],anchor:"Lake Leelanau"},
 {id:"leland",name:"Leland",theme:"Fishtown & Lake Michigan",tradeoff:"Pair the harbor with nearby vineyards rather than expecting many downtown tasting rooms.",towns:["Leland","Cleveland Township"],include:["good-harbor","chateau-fontaine","laurentide-winery","french-valley"],anchor:"Leland"},
 {id:"northport",name:"Northport & Omena",theme:"Quiet northern farms & bays",tradeoff:"A rewarding longer drive from Traverse City; keep northern stops together and allow time for the lighthouse.",towns:["Northport","Omena"],include:["silver-leaf"],anchor:"Northport"},
 {id:"glen-arbor",name:"Glen Arbor & Empire",theme:"Dunes, beaches & village tasting",tradeoff:"Scenery first, fewer tasting rooms; do not compress a dunes visit into a full wine circuit.",towns:["Glen Arbor","Empire","Maple City"],include:["good-harbor-beach","good-harbor-bay-trail"],anchor:"Glen Arbor"},
];
export function clusterById(id){return CLUSTERS.find(c=>c.id===id)||null;}
export function inCluster(v,id){
 if(!id||id==="all")return true;
 const c=clusterById(id);
 return !!c && v.area==="leelanau" && (c.towns.includes(v.town)||c.include.includes(v.id));
}
export function clusterInventory(venues,id){
 const list=venues.filter(v=>v.area==="leelanau"&&inCluster(v,id));
 return {total:list.length,wine:list.filter(v=>v.beverages?.includes("wine")).length,cider:list.filter(v=>v.beverages?.includes("cider")).length,beer:list.filter(v=>v.beverages?.includes("beer")).length,spirits:list.filter(v=>v.beverages?.includes("spirits")).length};
}
