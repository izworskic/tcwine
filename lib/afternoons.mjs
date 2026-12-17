const school = {
  title:"The schoolhouse and the ridge", region:"Old Mission", ids:["peninsula-cellars","chateau-grand-traverse"],
  names:["Peninsula Cellars","Chateau Grand Traverse"],
  story:"Taste Riesling in the old schoolhouse, then follow Center Road to the estate. Leave the trip to the lighthouse for a longer day.",
  notes:["Look for Gewürztraminer in the schoolhouse.","Compare the Rieslings from the ridge."],
};
const bay = {
  title:"Two sides of Old Mission", region:"Old Mission", ids:["mari-vineyards","chateau-chantal"],
  names:["Mari Vineyards","Chateau Chantal"],
  story:"Look for Italian reds at Mari and a long view across the bay at Chantal. The reward for the extra drive is the stretch of ridge between them.",
  notes:["Ask about the Nebbiolo.","Take a few minutes for the view."],
};
const brys = {
  title:"The vineyard road", region:"Old Mission", ids:["brys-estate","bonobo"],
  names:["Brys Estate","Bonobo Winery"],
  story:"At Brys the rows run down toward East Bay. At Bonobo, where we started our October trip, the pleasure is staying put for the view.",
  notes:["Look for Sauvignon Blanc.","Ask what’s sparkling today."],
};
const bubbles = {
  title:"Bubbles south of town", region:"Suttons Bay", ids:["black-star-farms-suttons-bay","mawby"],
  names:["Black Star Farms","MAWBY"],
  story:"An estate tasting and a sparkling house share a short stretch south of Suttons Bay. We booked MAWBY ahead for an October Saturday and brought bottles home.",
  notes:["Use the Suttons Bay tasting room.","Check reservations for sparkling wine."],
};
const narrows = {
  title:"A bend in the Narrows", region:"Lake Leelanau", ids:["amoritas-vineyards","boathouse-vineyards"],
  names:["Amoritas","Boathouse Vineyards"],
  story:"Try the whites at Amoritas, then give the reds a turn by the Narrows. Both rooms are in the village where we stayed for our October weekend.",
  notes:["A stop for cool-climate whites.","Look for Cabernet Franc by the water."],
};
const vines = {
  title:"Among the vineyard rows", region:"Lake Leelanau", ids:["blustone","45-north"],
  names:["Blustone Vineyards","45 North"],
  story:"Take the back roads east of Lake Leelanau. These neighbors let you compare two takes on dry whites without driving all the way to Northport.",
  notes:["Compare a dry white with a red.","Ask about a sparkling pour."],
};
const omena = {
  title:"The road to Omena Bay", region:"Northport & Omena", ids:["dune-bird","leelanau-wine-cellars"],
  names:["Dune Bird Winery","Leelanau Wine Cellars"],
  story:"Stay north. Put the Pinot Gris at Dune Bird alongside the wines at the water’s edge in Omena. Check the second room before heading out.",
  notes:["Look for Pinot Gris.","Allow time to see Omena Bay."],
};
export const editions = {
  tc:{base:"Traverse City",pairs:[school,bubbles,bay,narrows,brys,vines],lead:"Follow Center Road up Old Mission or spend the afternoon in one Leelanau village.",guide:["/old-mission-vs-leelanau-wineries","Which peninsula?"],photo:["old-mission.jpg","Old Mission Peninsula vineyard above Grand Traverse Bay","Old_Mission_Peninsula.jpg","stanthejeep","CC BY-SA 2.5","https://creativecommons.org/licenses/by-sa/2.5/"]},
  lee:{base:"Suttons Bay",pairs:[bubbles,narrows,vines,omena],lead:"Start with sparkling wine south of Suttons Bay or follow the Narrows into Lake Leelanau.",guide:["/leelanau-wine-weekend","Our October weekend"],photo:["leelanau-vineyard.jpg","Rows of vines on the Leelanau Peninsula","Leelanau_vineyard.jpg","Iulus Ascanius","Public domain"]},
  old:{base:"Traverse City",pairs:[bay,school,brys],lead:"Take the ridge road between the arms of Grand Traverse Bay. Keep the afternoon on this peninsula.",guide:["/traverse-city-wineries-with-food#food-v7-title","Plan around lunch"],photo:["chantal.jpg","Chateau Chantal and Grand Traverse Bay","ChateauChantal.JPG","Chateau Chantal","Attribution"]},
};
export const basePath="";
