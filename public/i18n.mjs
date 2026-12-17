export const isEn=typeof document!=='undefined'&&(document.documentElement.lang==='en'||location.pathname==='/en'||location.pathname.startsWith('/en/'));
export const langPrefix=isEn?'/en/':'/';

export const enChapters=[
 'Farming & Settlement',
 'Roads & Sea Routes',
 'Voyages & Industry',
 'Energy & Logistics',
 'Global Transit',
 'Climate & Adaptation'
];

export const enPhases=[
 ['Neolithic Revolution','Neolithic Farming in the Fertile Crescent','Like Mesopotamia and the Nile Valley, humans first farm and settle where rivers and fertile plains meet.','Natural'],
 ['Ancient Civilizations','Mesopotamian & Nile Irrigation Canals','Canals bring river water to nearby farmlands, helping early civilizations grow rapidly.','Human'],
 ['Ancient River Floods','Yellow River & Nile Great Floods','Climate shifts cause major rivers to overflow; residents leave river-basin settlements this turn.','Natural'],
 ['Persian Royal Road','Ancient Overland Trade Routes','Central land routes open like the Royal Road and Silk Road, creating markets at key crossroads.','Human'],
 ['Mediterranean Voyages','Phoenician & Mediterranean Seamanship','Better sailing ships open sea routes, making coastal ports attractive places to live and work.','Human'],
 ['Ancient Great Famine','Arid-Zone Mega Drought','Rainfall drops sharply; dry inland deserts and hills suffer severe water shortages.','Natural'],
 ['Grand Canal Era','Opening of the Grand Canal','A grand canal links rivers to the southern coast, carrying grain and travelers by boat.','Human'],
 ['Medieval Farming Boom','Three-Field System & Iron Plows','New farming methods and iron plows let fertile plains support much larger populations.','Human'],
 ['Age of Exploration','New Sea Routes & Maritime Trade','Ocean trade expands, bringing jobs and commerce to eastern ports and coastal markets.','Human'],
 ['Little Ice Age Eruption','Huaynaputina Volcanic Eruption','Volcanic ash and sudden cooling hit mountains and northern hills, driving residents away.','Natural'],
 ['Industrial Revolution','Steam Engines & Early Factories','Steam engines and factories create jobs in mineral-rich highlands and along central transit routes; representative mines open at D2 and C5.','Human'],
 ['Railway Age','Liverpool–Manchester Steam Railway','The first intercity steam railway opens, drawing people and goods rapidly along central rail lines.','Human'],
 ['Rural Shift','Farm Machinery & Rural-to-Urban Migration','Threshers and farm machines replace manual labor, reducing farming jobs on plains off the main routes.','Human'],
 ['Age of Oil','Middle East Oil Fields & Automobiles','Major oil discoveries and automobiles bring new jobs to oil-rich deserts and the southeast coast.','Human'],
 ['Mega-Dam Era','Hoover Dam & Multipurpose Dams','Giant dams and reservoirs supply steady water around rivers; the E5 dam also supports adjacent land tiles.','Human'],
 ['Container Revolution','First Container Ship Voyages','Standardized container shipping concentrates logistics hubs and jobs at major seaports.','Human'],
 ['Jet Aviation Age','Jumbo Jets & International Airports','An airport opens on the G4 plain, improving transit and attracting settlement on nearby plains.','Human'],
 ['Rapid Urbanization','Megacities & Urban Migration','Like Seoul and Tokyo, schools, hospitals, and service jobs concentrate in central transit hubs.','Human'],
 ['Mega Coastal Disaster','Indian Ocean Tsunami & Super Typhoon','Massive storm surges and tsunamis strike the coast, sharply reducing coastal populations this turn.','Natural'],
 ['High-Speed Transit','KTX & Shinkansen High-Speed Rail','300 km/h high-speed trains link cities, gathering people and businesses around rail hubs.','Human'],
 ['Digital Shift','Post-Pandemic Remote Work','High-speed internet and remote work open new job opportunities in hills and rural towns off main routes.','Human'],
 ['Climate Crisis','Record Global Heatwaves & Drought','Extreme heat and drought intensify water shortages in southern low-latitude lands and deserts.','Natural'],
 ['Climate Adaptation','Seawater Desalination Plants','Desalination plants along the southern coast filter salt from seawater to supply fresh water.','Human'],
 ['Coasts Today','Global Warming & Sea-Level Rise','Melting glaciers and warming oceans flood low-lying ports like Tuvalu and Jakarta, pushing residents inland.','Natural']
];

export const enExtraEvents=[
 [['Pottery & Seed Storage','Clay pots let communities store grain and seeds, boosting settlement along rivers and plains.']],
 [['Bronze Plows & Expanded Farmland','Metal tools expand farmland across the plains so more people can settle there.']],
 [['Hillside Flood Refuges','Seeking safety from floods, new shelters spring up on hills close to fresh water.']],
 [['Caravan Rest Stops & Waystations','Waystations and inns open at trade hubs for merchants traveling the overland routes.']],
 [['Coastal Fisheries & Fish Markets','Bustling fish markets along the coast help seaside villages grow quickly.'],
  ['Alexandria-Style Harbor Warehouses','Warehouses and lighthouses expand the carrying capacity of coastal port towns.']],
 [['Qanats & Shared Wells','Underground water channels and community wells help inland areas near rivers survive drought.']],
 [['Canal Wharf Markets','Merchants gather at river landings where grain barges load and unload along the canal.']],
 [['Roman-Style Paved Roads','Stone and brick paving speeds up travel and trade along the main overland routes.']],
 [['Lisbon & Venice-Style Port Customs','Customs houses and shops flourish at eastern ports that become maritime trade centers.']],
 [['Plains Relief Granaries','Emergency grain storehouses open on the plains away from volcanic ash and frost.']],
 [['Coal Mine & Factory Smoke','Heavy smoke and dust from early mines drive some residents out of mineral hills.'],
  ['Water-Powered Textile Mills','Waterwheels and textile workshops rise along flowing rivers, adding living space.']],
 [['Station Inns & Shops','Inns and shops cluster around steam railway stations, attracting new residents.']],
 [['Refrigerated Railcars & Cold Storage','Cold-storage warehouses on plains along the railway keep farm produce fresh longer.']],
 [['Paved Asphalt Highways','Asphalt from oil refining paves major roads, speeding up motor transport.']],
 [['Dam Reservoir Relocation','Completing mega-dams floods lower river valleys, forcing southern river residents to relocate.']],
 [['Port Logistics Complexes','Large logistics parks behind container terminals expand space for coastal settlements.'],
  ['Oil Tanker Spill','A major oil spill off the southeast oil coast damages local fisheries and jobs.']],
 [['Airport Expressways & Shuttles','The airport access road links G4 through F4 and F3 to the existing road network, improving travel.']],
 [['Metro New Towns & Suburbs','Large apartment districts and new towns grow on irrigated plains around major hubs.']],
 [['Low-Lying Pier Flooding','Giant waves flood low-lying docks, cutting port jobs and coastal housing.'],
  ['Inland Evacuation Shelters','Emergency housing opens in well-watered inland areas for displaced coastal families.']],
 [['Regional Expressway Network','Logistics and commercial districts expand rapidly around highway interchanges.']],
 [['Solar Renewable Energy Parks','Large solar farms open across sunny hills and deserts, creating new capacity and growth.']],
 [['Frequent High-Tide Flooding','Rising seas repeatedly flood low-lying port workplaces during high tides.']],
 [['Dutch-Style Super Seawalls','Higher coastal ports build massive seawalls and floodgates to block storm waves.']],
 [['Saltwater Intrusion in Groundwater','Seawater seeps into low-lying coastal groundwater, cutting drinking water and jobs.'],
  ['Inland Climate Relocation Towns','New towns rise in inland areas with water and transit to welcome coastal migrants.']]
];

export const enTerrain={
 M:'Mountains',
 F:'Plains',
 H:'Hills',
 R:'River Basin',
 C:'Coast',
 D:'Desert'
};

export const enRoadLabels={
 dirt:'Dirt Road',
 brick:'Stone Road',
 asphalt:'Asphalt Road',
 highway:'Highway'
};

export const enClimate={
 '서늘함':'Cool',
 '건조함':'Arid',
 '따뜻함':'Warm',
 '온화함':'Mild'
};

export const enResource={
 '석유':'Oil',
 '광물·수산물':'Minerals & Seafood',
 '광물':'Minerals',
 '수산물':'Seafood',
 '모래·암석':'Sand & Stone',
 '농경지':'Farmland',
 '목재':'Timber'
};

export const enSettlementTitle={
 '석유 항구':'Oil Port',
 '석유 산업 마을':'Oil Town',
 '물류 항구 도시':'Container Port City',
 '물류 항구 마을':'Container Port Town',
 '항구 도시':'Port City',
 '항구 마을':'Port Town',
 '현대 도시':'Modern City',
 '현대 소도시':'Modern Town',
 '산업 도시':'Industrial City',
 '산업 마을':'Industrial Town',
 '현대 산지 마을':'Modern Mountain Village',
 '현대 농촌':'Modern Rural Village',
 '근대 산지 마을':'Early Modern Highland Village',
 '기계화 농촌':'Mechanized Farm Village',
 '산지 마을':'Mountain Village',
 '기와집 농경 중심지':'Tiled-Roof Farming Center',
 '기와집 농촌':'Tiled-Roof Farm Village',
 '농경 중심지':'Farming Center',
 '농경 마을':'Farming Village',
 '초기 정착지':'Early Settlement'
};

export const enLandmarks={
 22:'Upper Blue River',
 23:'Riverbend Plains',
 31:'Mid Blue River',
 40:'Lower Blue River',
 25:'East Harbor',
 28:'West Cove',
 43:'Sunlit Desert',
 42:'Sand Dunes',
 4:'White Peak'
};

export function trTerrainName(cell,koTerrainName){
 if(!isEn)return koTerrainName(cell);
 return cell.kind===cell.landform
  ?enTerrain[cell.kind]
  :enTerrain[cell.landform]+' · '+enTerrain[cell.kind];
}

export function trDetails(d){
 if(!isEn||!d)return d;
 return {
  ...d,
  climate:enClimate[d.climate]||d.climate,
  resource:enResource[d.resource]||d.resource
 };
}

export function trSettlement(s){
 if(!isEn||!s)return s;
 return {...s,title:enSettlementTitle[s.title]||s.title};
}

export function trRoad(road){
 if(!isEn||!road)return road;
 return {...road,label:enRoadLabels[road.id]||road.label};
}

export function trTurnEvents(turn,events){
 if(!isEn)return events;
 const [,title,description,category]=enPhases[turn];
 const extras=enExtraEvents[turn]||[];
 return events.map((ev,idx)=>{
  if(idx===0)return {...ev,title,description,category};
  if(ev.en)return {...ev,title:ev.en[0],description:ev.en[1]};
  const ex=extras[idx-1];
  return ex?{...ev,title:ex[0],description:ex[1]}:ev;
 });
}
