// Módy hry: názov, krátky opis a čo sa v nich deje (spoločné pre lobby, obrazovku hry aj mobil)
window.NAK_MODES=[
  {id:'nakaza',name:'Nakazený',ico:'☣',col:'#8fe02a',about:'Jeden hráč je nakazený a chytá ostatných.',
   pts:['Nakazený nakazí každého, koho sotí, a ten potom chytá s ním.','Zdraví zbierajú šprint, štít, ľad a bomby. Tri zásahy bombou nakazeného zničia.','Pozor na pasce: mäsožravé rastliny, vtáky, piesok, láva, tuk či sliz sa stále objavujú inde.','Zdraví vyhrajú, keď vydržia do konca času alebo zničia všetkých nakazených.']},
  {id:'lava',name:'Podlaha je láva',ico:'🌋',col:'#ff7a1a',about:'Podlaha sa mení na lávu a hladina stúpa.',
   pts:['Skáč po plošinách, stĺpoch a ruských kolesách stále vyššie.','Od druhej fázy sa dá zobrať boxerská rukavica a zhodiť ňou súperov. Vo fáze 4 sa všetko zrýchli a v piatej sa potopí všetko, na čo skočíš.','Vyhráva posledný, komu ostane život.']},
  {id:'ffa',name:'Strieľačka – každý proti každému',tab:'Strieľačka',ico:'🎯',col:'#ff4a6a',about:'Každý bojuje sám za seba.',
   pts:['Začínaš bez zbrane, zbrane s nábojmi ležia na mape. Zo zabitého vypadne jeho zbraň.','Zbieraj štíty a lekárničky a kry sa za bednami.','Vyhráva posledný nažive.']},
  {id:'tim',name:'Strieľačka – tímy',tab:'Tímová strieľačka',ico:'🛡',col:'#3a9aff',about:'Červení proti Modrým.',
   pts:['Tímy si vyberiete klepnutím na meno.','Vlastných spoluhráčov nezraníš, tak sa držte spolu.','Vyhráva tím, ktorému ostane aspoň jeden hráč.']},
];
