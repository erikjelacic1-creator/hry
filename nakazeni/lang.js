// Jazyky hry (spoločné pre lobby, obrazovku hry aj mobil).
// T('slovenský text',{n:5}) vráti preklad do zvoleného jazyka; slovenský text je zároveň kľúč.
// Nový text: pridaj riadok do TXT v poradí en|de|es|fr|zh|ja|da|no. Nový jazyk: pridaj ho do LIST, vlajku do FLAG a stĺpec do TXT.
(function(){
const LIST=[['sk','Slovenčina'],['en','English'],['de','Deutsch'],['es','Español'],['fr','Français'],['zh','中文'],['ja','日本語'],['da','Dansk'],['no','Norsk']];
const COLS=['en','de','es','fr','zh','ja','da','no'];
const TXT={
// ---- lobby ----
// WormSlash
'Dážďovky, ktoré za sebou kreslia stopu. Kto narazí, vypadáva. 1 až 15 hráčov a boti.':'Worms that leave a trail behind them. Crash and you are out. 1 to 15 players plus bots.|Würmer, die eine Spur hinter sich ziehen. Wer aufprallt, scheidet aus. 1 bis 15 Spieler und Bots.|Gusanos que dejan un rastro. Si chocas, quedas fuera. De 1 a 15 jugadores y bots.|Des vers qui laissent une trace derrière eux. Qui percute est éliminé. 1 à 15 joueurs et des bots.|身后留下轨迹的蚯蚓。撞上就出局。1 到 15 名玩家,可加机器人。|後ろに跡を残すミミズ。ぶつかったら脱落。1〜15人とボット。|Regnorme, der trækker et spor efter sig. Støder du ind i noget, er du ude. 1 til 15 spillere og bots.|Meitemarker som etterlater et spor. Krasjer du, er du ute. 1 til 15 spillere og boter.',
'Klasika':'Classic|Klassisch|Clásico|Classique|经典|クラシック|Klassisk|Klassisk',
'Každý za seba, kolo vyhráva posledná dážďovka.':'Every worm for itself, the last one left wins the round.|Jeder für sich, der letzte Wurm gewinnt die Runde.|Cada uno por su cuenta, el último gusano gana la ronda.|Chacun pour soi, le dernier ver en vie gagne la manche.|各自为战,最后存活的蚯蚓赢得本轮。|全員がライバル。最後に残ったミミズがラウンドの勝者。|Hver for sig, den sidste regnorm vinder runden.|Hver for seg, den siste meitemarken vinner runden.',
'Dážďovka stále lezie dopredu, ty len zatáčaš vľavo a vpravo.':'Your worm keeps crawling forward, you only steer left and right.|Dein Wurm kriecht immer weiter, du lenkst nur nach links und rechts.|Tu gusano siempre avanza, tú solo giras a izquierda y derecha.|Ton ver avance tout seul, tu tournes seulement à gauche et à droite.|蚯蚓一直向前爬,你只需左右转向。|ミミズは前に進み続け、あなたは左右に曲がるだけ。|Din regnorm kravler hele tiden fremad, du styrer kun til venstre og højre.|Meitemarken kryper hele tiden fremover, du styrer bare til venstre og høyre.',
'Nenaraz do okraja ani do žiadnej stopy, ani do svojej.':'Don’t hit the edge or any trail, not even your own.|Pralle nicht gegen den Rand oder eine Spur, auch nicht deine eigene.|No choques con el borde ni con ningún rastro, ni siquiera el tuyo.|Ne touche ni le bord ni aucune trace, même pas la tienne.|不要撞到边缘或任何轨迹,包括你自己的。|端にも、どの跡にも、自分の跡にもぶつからないで。|Undgå kanten og alle spor, også dit eget.|Ikke treff kanten eller noe spor, heller ikke ditt eget.',
'Krúžky so schopnosťami: biele pomáhajú tebe, oranžové škodia ostatným, fialové sú špeciálne.':'Power-up badges: white ones help you, orange ones hurt the others, purple ones are special.|Power-up-Abzeichen: weiße helfen dir, orangefarbene schaden den anderen, lila sind besonders.|Insignias de poder: las blancas te ayudan, las naranjas perjudican a los demás, las moradas son especiales.|Badges bonus : les blancs t’aident, les orange gênent les autres, les violets sont spéciaux.|能力徽章:白色帮你,橙色妨碍别人,紫色是特殊效果。|能力バッジ:白は自分を助け、オレンジは他の人を邪魔し、紫は特殊。|Evnemærker: hvide hjælper dig, orange skader de andre, lilla er specielle.|Evnemerker: hvite hjelper deg, oransje skader de andre, lilla er spesielle.',
'Body za kolo: 1. miesto 3, 2. miesto 2, 3. miesto 1. Botov pridáš na veľkej obrazovke.':'Points per round: 1st place 3, 2nd place 2, 3rd place 1. Add bots on the big screen.|Punkte pro Runde: 1. Platz 3, 2. Platz 2, 3. Platz 1. Bots fügst du am großen Bildschirm hinzu.|Puntos por ronda: 1.º 3, 2.º 2, 3.º 1. Añade bots en la pantalla grande.|Points par manche : 1er 3, 2e 2, 3e 1. Ajoute des bots sur le grand écran.|每轮得分:第 1 名 3 分,第 2 名 2 分,第 3 名 1 分。在大屏幕上添加机器人。|ラウンドのポイント:1位3、2位2、3位1。ボットは大画面で追加。|Point pr. runde: 1. plads 3, 2. plads 2, 3. plads 1. Tilføj bots på den store skærm.|Poeng per runde: 1. plass 3, 2. plass 2, 3. plass 1. Legg til boter på storskjermen.',
'Hry – párty lobby':'Games – party lobby|Spiele – Party-Lobby|Juegos – sala de fiesta|Jeux – salon de fête|游戏 – 派对大厅|ゲーム – パーティーロビー|Spil – festlobby|Spill – festlobby',
'⛶ Celá obrazovka':'⛶ Full screen|⛶ Vollbild|⛶ Pantalla completa|⛶ Plein écran|⛶ 全屏|⛶ 全画面|⛶ Fuld skærm|⛶ Fullskjerm',
'Celá obrazovka':'Full screen|Vollbild|Pantalla completa|Plein écran|全屏|全画面|Fuld skærm|Fullskjerm',
'Pripoj sa mobilom':'Join with your phone|Mit dem Handy beitreten|Únete con el móvil|Rejoins avec ton mobile|用手机加入|スマホで参加|Deltag med mobilen|Bli med på mobilen',
'QR kód pre pripojenie mobilu':'QR code to join with a phone|QR-Code zum Beitreten mit dem Handy|Código QR para unirse con el móvil|QR code pour rejoindre avec un mobile|手机加入二维码|スマホ参加用QRコード|QR-kode til at deltage med mobilen|QR-kode for å bli med på mobilen',
'Kód':'Code|Code|Código|Code|房间码|コード|Kode|Kode',
'Pripravujem miestnosť…':'Preparing the room…|Raum wird vorbereitet…|Preparando la sala…|Préparation du salon…|正在准备房间…|ルームを準備中…|Gør rummet klar…|Gjør klar rommet…',
'Miestnosť je otvorená':'The room is open|Der Raum ist offen|La sala está abierta|Le salon est ouvert|房间已开放|ルームが開きました|Rummet er åbent|Rommet er åpent',
'Pripájam sa…':'Connecting…|Verbinde…|Conectando…|Connexion…|正在连接…|接続中…|Forbinder…|Kobler til…',
'Pripájam…':'Connecting…|Verbinde…|Conectando…|Connexion…|正在连接…|接続中…|Forbinder…|Kobler til…',
'Hráči':'Players|Spieler|Jugadores|Joueurs|玩家|プレイヤー|Spillere|Spillere',
'Hráč':'Player|Spieler|Jugador|Joueur|玩家|プレイヤー|Spiller|Spiller',
'Zatiaľ nikto. Naskenujte QR kód fotoaparátom v mobile.':'Nobody yet. Scan the QR code with your phone camera.|Noch niemand da. Scannt den QR-Code mit der Handykamera.|Aún no hay nadie. Escanead el código QR con la cámara del móvil.|Personne pour l’instant. Scannez le QR code avec l’appareil photo du mobile.|还没有人。请用手机相机扫描二维码。|まだ誰もいません。スマホのカメラでQRコードを読み取ってください。|Ingen endnu. Scan QR-koden med mobilens kamera.|Ingen ennå. Skann QR-koden med mobilkameraet.',
'‹ Späť na hry':'‹ Back to games|‹ Zurück zu den Spielen|‹ Volver a los juegos|‹ Retour aux jeux|‹ 返回游戏列表|‹ ゲーム一覧へ|‹ Tilbage til spil|‹ Tilbake til spill',
'Vyber hru':'Choose a game|Spiel wählen|Elige un juego|Choisis un jeu|选择游戏|ゲームを選ぶ|Vælg et spil|Velg et spill',
'{g}: vyber mód':'{g}: choose a mode|{g}: Modus wählen|{g}: elige un modo|{g} : choisis un mode|{g}:选择模式|{g}:モードを選ぶ|{g}: vælg en tilstand|{g}: velg en modus',
'Vyber mód':'Choose a mode|Modus wählen|Elige un modo|Choisis un mode|选择模式|モードを選ぶ|Vælg en tilstand|Velg en modus',
'Hry':'Games|Spiele|Juegos|Jeux|游戏|ゲーム|Spil|Spill',
'‹ Hry':'‹ Games|‹ Spiele|‹ Juegos|‹ Jeux|‹ 游戏|‹ ゲーム|‹ Spil|‹ Spill',
'Módy':'Modes|Modi|Modos|Modes|模式|モード|Tilstande|Moduser',
'▶ HRAŤ':'▶ PLAY|▶ SPIELEN|▶ JUGAR|▶ JOUER|▶ 开始|▶ プレイ|▶ SPIL|▶ SPILL',
'Pripojenie':'Connection|Verbindung|Conexión|Connexion|连接|接続|Forbindelse|Tilkobling',
'Pripoj sa do hry':'Join the game|Dem Spiel beitreten|Únete al juego|Rejoins la partie|加入游戏|ゲームに参加|Deltag i spillet|Bli med i spillet',
'Zadaj meno, ktoré uvidia ostatní.':'Enter the name others will see.|Gib den Namen ein, den die anderen sehen.|Escribe el nombre que verán los demás.|Entre le nom que les autres verront.|输入其他人会看到的名字。|みんなに表示される名前を入力してください。|Skriv det navn, de andre skal se.|Skriv navnet de andre skal se.',
'Tvoje meno':'Your name|Dein Name|Tu nombre|Ton nom|你的名字|あなたの名前|Dit navn|Navnet ditt',
'Kód miestnosti':'Room code|Raumcode|Código de sala|Code du salon|房间码|ルームコード|Rumkode|Romkode',
'Pripojiť sa':'Join|Beitreten|Unirse|Rejoindre|加入|参加する|Deltag|Bli med',
'Zelenina proti nákaze, láve aj sebe navzájom. 2 až 8 hráčov, chýbajúcich doplnia boti.':'Veggies against infection, lava and each other. 2 to 8 players, bots fill the empty spots.|Gemüse gegen Seuche, Lava und sich gegenseitig. 2 bis 8 Spieler, Bots füllen die freien Plätze.|Verduras contra la infección, la lava y entre sí. De 2 a 8 jugadores; los bots completan los huecos.|Des légumes contre l’infection, la lave et entre eux. De 2 à 8 joueurs, les bots complètent les places libres.|蔬菜们对抗感染、岩浆和彼此。2 至 8 名玩家,空位由机器人补齐。|野菜たちが感染、溶岩、そしてお互いと戦う。2〜8人用、足りない分はボットが参加。|Grøntsager mod smitte, lava og hinanden. 2 til 8 spillere, bots fylder de tomme pladser.|Grønnsaker mot smitte, lava og hverandre. 2 til 8 spillere, boter fyller de ledige plassene.',
'Pripravujeme':'Coming soon|Demnächst|Próximamente|Bientôt disponible|即将推出|近日公開|Kommer snart|Kommer snart',
'Zber bodov':'Point Rush|Punktejagd|Caza de puntos|Chasse aux points|抢分大战|ポイント集め|Pointjagt|Poengjakt',
'{g} ešte nie je hotová':'{g} is not ready yet|{g} ist noch nicht fertig|{g} aún no está listo|{g} n’est pas encore prêt|{g} 尚未完成|{g} はまだ準備中です|{g} er ikke klar endnu|{g} er ikke klart ennå',
'Mobily sa prepnú samy':'Phones will switch automatically|Die Handys wechseln automatisch|Los móviles cambiarán solos|Les mobiles basculent tout seuls|手机会自动切换|スマホは自動で切り替わります|Mobilerne skifter selv|Mobilene bytter av seg selv',
'Spúšťam hru…':'Starting the game…|Spiel startet…|Iniciando el juego…|Lancement du jeu…|正在启动游戏…|ゲームを起動中…|Starter spillet…|Starter spillet…',
'Spojenie vypadlo, pripájam znova…':'Connection lost, reconnecting…|Verbindung verloren, verbinde neu…|Conexión perdida, reconectando…|Connexion perdue, reconnexion…|连接中断,正在重连…|接続が切れました。再接続中…|Forbindelsen røg, forbinder igen…|Mistet tilkoblingen, kobler til igjen…',
'Hľadám miestnosť {c}…':'Looking for room {c}…|Suche Raum {c}…|Buscando la sala {c}…|Recherche du salon {c}…|正在查找房间 {c}…|ルーム {c} を探しています…|Leder efter rum {c}…|Leter etter rom {c}…',
'Pripojené':'Connected|Verbunden|Conectado|Connecté|已连接|接続しました|Forbundet|Tilkoblet',
'Jazyk':'Language|Sprache|Idioma|Langue|语言|言語|Sprog|Språk',
'Vyber si jazyk':'Choose your language|Wähle deine Sprache|Elige tu idioma|Choisis ta langue|选择语言|言語を選択|Vælg dit sprog|Velg språk',
// ---- módy ----
'Nakazený':'Infected|Infiziert|Infectado|Infecté|感染|感染|Smittet|Smittet',
'Jeden hráč je nakazený a chytá ostatných.':'One player is infected and chases the others.|Ein Spieler ist infiziert und jagt die anderen.|Un jugador está infectado y persigue a los demás.|Un joueur est infecté et poursuit les autres.|一名玩家被感染,去追捕其他人。|1人が感染し、ほかの全員を追いかける。|Én spiller er smittet og jager de andre.|Én spiller er smittet og jager de andre.',
'Nakazený nakazí každého, koho sotí, a ten potom chytá s ním.':'The infected player infects everyone they push, and those join the chase.|Wen der Infizierte schubst, der steckt sich an und jagt mit.|El infectado contagia a quien empuja, y ese también se pone a perseguir.|L’infecté contamine tous ceux qu’il pousse, qui chassent ensuite avec lui.|感染者推到谁,谁就被感染并一起追捕。|感染者に押された人は感染し、一緒に追いかける側になる。|Den smittede smitter alle, der bliver skubbet, og de jager så med.|Den smittede smitter alle som blir dyttet, og de blir med på jakten.',
'Zdraví zbierajú šprint, štít, ľad a bomby. Tri zásahy bombou nakazeného zničia.':'Healthy players collect sprint, shield, ice and bombs. Three bomb hits destroy an infected player.|Gesunde sammeln Sprint, Schild, Eis und Bomben. Drei Bombentreffer zerstören einen Infizierten.|Los sanos recogen esprint, escudo, hielo y bombas. Tres impactos de bomba destruyen a un infectado.|Les joueurs sains ramassent sprint, bouclier, glace et bombes. Trois bombes détruisent un infecté.|健康玩家收集冲刺、护盾、冰冻和炸弹。炸弹命中三次即可消灭感染者。|健康な人はダッシュ、シールド、氷、爆弾を集める。爆弾を3回当てると感染者を倒せる。|De raske samler sprint, skjold, is og bomber. Tre bombetræf ødelægger en smittet.|De friske samler sprint, skjold, is og bomber. Tre bombetreff ødelegger en smittet.',
'Zdraví vyhrajú, keď vydržia do konca času alebo zničia všetkých nakazených.':'Healthy players win if they last until time runs out or destroy all the infected.|Die Gesunden gewinnen, wenn sie bis zum Ende durchhalten oder alle Infizierten zerstören.|Los sanos ganan si aguantan hasta el final o destruyen a todos los infectados.|Les joueurs sains gagnent s’ils tiennent jusqu’à la fin ou détruisent tous les infectés.|健康玩家坚持到时间结束或消灭所有感染者即获胜。|時間切れまで生き残るか、感染者を全員倒せば健康チームの勝ち。|De raske vinder, hvis de holder tiden ud eller ødelægger alle smittede.|De friske vinner hvis de holder ut tiden eller ødelegger alle smittede.',
'Pozor na pasce: mäsožravé rastliny, vtáky, piesok, láva, tuk či sliz sa stále objavujú inde.':'Watch out for traps: carnivorous plants, birds, sand, lava, grease and slime keep popping up in new places.|Achtung, Fallen: Fleischfressende Pflanzen, Vögel, Sand, Lava, Fett und Schleim tauchen immer woanders auf.|Cuidado con las trampas: plantas carnívoras, pájaros, arena, lava, grasa y baba aparecen siempre en otro sitio.|Attention aux pièges : plantes carnivores, oiseaux, sable, lave, graisse et slime surgissent toujours ailleurs.|小心陷阱:食人花、飞鸟、流沙、岩浆、油污和黏液会不断在别处出现。|わなに注意:食虫植物、鳥、砂、溶岩、油、スライムが次々と別の場所に現れる。|Pas på fælderne: kødædende planter, fugle, sand, lava, fedt og slim dukker hele tiden op nye steder.|Pass på fellene: kjøttetende planter, fugler, sand, lava, fett og slim dukker stadig opp nye steder.',
'Podlaha je láva':'The Floor Is Lava|Der Boden ist Lava|El suelo es lava|Le sol est de la lave|地板是岩浆|床は溶岩|Gulvet er lava|Gulvet er lava',
'Podlaha sa mení na lávu a hladina stúpa.':'The floor turns to lava and the level keeps rising.|Der Boden wird zu Lava und der Pegel steigt.|El suelo se convierte en lava y el nivel sube.|Le sol se change en lave et le niveau monte.|地板变成岩浆,液面不断上升。|床が溶岩に変わり、どんどん上がってくる。|Gulvet bliver til lava, og niveauet stiger.|Gulvet blir til lava, og nivået stiger.',
'Skáč po plošinách, stĺpoch a ruských kolesách stále vyššie.':'Jump higher and higher across platforms, pillars and Ferris wheels.|Springe über Plattformen, Säulen und Riesenräder immer höher.|Salta cada vez más alto por plataformas, pilares y norias.|Saute toujours plus haut sur les plateformes, piliers et grandes roues.|在平台、柱子和摩天轮之间越跳越高。|足場、柱、観覧車を飛び移り、どんどん上へ。|Hop højere og højere via platforme, søjler og pariserhjul.|Hopp høyere og høyere via plattformer, søyler og pariserhjul.',
'Od druhej fázy sa dá zobrať boxerská rukavica a zhodiť ňou súperov. Vo fáze 4 sa všetko zrýchli a v piatej sa potopí všetko, na čo skočíš.':'From phase 2 you can grab a boxing glove and knock rivals off. In phase 4 everything speeds up, and in phase 5 whatever you land on sinks.|Ab Phase 2 kannst du einen Boxhandschuh nehmen und Gegner hinunterstoßen. In Phase 4 wird alles schneller, in Phase 5 versinkt alles, worauf du landest.|Desde la fase 2 puedes coger un guante de boxeo y tirar a tus rivales. En la fase 4 todo se acelera y en la 5 se hunde todo lo que pisas.|Dès la phase 2, prends un gant de boxe pour faire tomber tes rivaux. En phase 4 tout accélère, et en phase 5 tout ce que tu touches coule.|第 2 阶段起可拾取拳击手套,把对手打下去。第 4 阶段一切加速,第 5 阶段你踩到的都会下沉。|フェーズ2からはボクシンググローブで相手を落とせる。フェーズ4で全体が加速し、フェーズ5では乗った足場がすぐ沈む。|Fra fase 2 kan du tage en boksehandske og slå rivalerne ned. I fase 4 går alt hurtigere, og i fase 5 synker alt, du lander på.|Fra fase 2 kan du ta en boksehanske og slå ned rivalene. I fase 4 går alt fortere, og i fase 5 synker alt du lander på.',
'Vyhráva posledný, komu ostane život.':'The last player with a life left wins.|Wer als Letzter noch ein Leben hat, gewinnt.|Gana el último que conserve una vida.|Le dernier à qui il reste une vie gagne.|最后还有生命的玩家获胜。|最後までライフが残った人の勝ち。|Den sidste med et liv tilbage vinder.|Den siste med et liv igjen vinner.',
'Strieľačka – každý proti každému':'Shooter – free for all|Shooter – jeder gegen jeden|Disparos – todos contra todos|Tir – chacun pour soi|射击 – 各自为战|シューター – 全員が敵|Skydespil – alle mod alle|Skytespill – alle mot alle',
'Strieľačka':'Shooter|Shooter|Disparos|Tir|射击|シューター|Skydespil|Skytespill',
'Každý bojuje sám za seba.':'Everyone fights for themselves.|Jeder kämpft für sich.|Cada uno lucha por su cuenta.|Chacun se bat pour soi.|每个人都为自己而战。|全員が自分のために戦う。|Alle kæmper for sig selv.|Alle kjemper for seg selv.',
'Začínaš bez zbrane, zbrane s nábojmi ležia na mape. Zo zabitého vypadne jeho zbraň.':'You start unarmed; loaded weapons lie around the map. Eliminated players drop their weapon.|Du startest unbewaffnet, geladene Waffen liegen auf der Karte. Wer ausgeschaltet wird, lässt seine Waffe fallen.|Empiezas sin arma; hay armas cargadas por el mapa. Los eliminados sueltan la suya.|Tu commences sans arme ; des armes chargées sont sur la carte. Un joueur éliminé lâche la sienne.|开局没有武器,装好弹药的武器散落在地图上。被击倒的玩家会掉落武器。|最初は武器なし。弾入りの武器がマップに落ちている。倒された人は武器を落とす。|Du starter uden våben; ladte våben ligger på banen. Den, der bliver slået ud, taber sit våben.|Du starter uten våpen; ladde våpen ligger på banen. Den som blir slått ut, mister våpenet sitt.',
'Zbieraj štíty a lekárničky a kry sa za bednami.':'Collect shields and medkits and take cover behind crates.|Sammle Schilde und Verbandskästen und geh hinter Kisten in Deckung.|Recoge escudos y botiquines y cúbrete tras las cajas.|Ramasse boucliers et trousses de soin et abrite-toi derrière les caisses.|收集护盾和急救包,躲在箱子后面。|シールドと救急箱を集め、木箱の陰に隠れよう。|Saml skjolde og førstehjælpskasser, og søg dækning bag kasserne.|Samle skjold og førstehjelpsskrin, og søk dekning bak kassene.',
'Vyhráva posledný nažive.':'The last one alive wins.|Der letzte Überlebende gewinnt.|Gana el último que quede vivo.|Le dernier en vie gagne.|最后的幸存者获胜。|最後まで生き残った人の勝ち。|Den sidste i live vinder.|Den siste i live vinner.',
'Strieľačka – tímy':'Shooter – teams|Shooter – Teams|Disparos – equipos|Tir – équipes|射击 – 组队|シューター – チーム|Skydespil – hold|Skytespill – lag',
'Tímová strieľačka':'Team shooter|Team-Shooter|Disparos en equipo|Tir en équipe|组队射击|チームシューター|Holdskydning|Lagskyting',
'Červení proti Modrým.':'Red against Blue.|Rot gegen Blau.|Rojos contra azules.|Rouges contre bleus.|红队对蓝队。|赤チーム対青チーム。|Rød mod blå.|Rød mot blå.',
'Tímy si vyberiete klepnutím na meno.':'Pick teams by tapping a name.|Tippt auf einen Namen, um die Teams zu wählen.|Elegid equipos tocando un nombre.|Choisissez les équipes en touchant un nom.|点击名字即可选队。|名前をタップしてチームを選ぶ。|Vælg hold ved at trykke på et navn.|Velg lag ved å trykke på et navn.',
'Vlastných spoluhráčov nezraníš, tak sa držte spolu.':'You can’t hurt teammates, so stick together.|Mitspieler kannst du nicht verletzen, also bleibt zusammen.|No puedes herir a tus compañeros, así que id juntos.|Tu ne peux pas blesser tes coéquipiers, alors restez groupés.|不会误伤队友,所以一起行动吧。|味方にはダメージが入らないので、まとまって動こう。|Du kan ikke skade dine holdkammerater, så hold sammen.|Du kan ikke skade lagkameratene, så hold sammen.',
'Vyhráva tím, ktorému ostane aspoň jeden hráč.':'The team with at least one player left wins.|Das Team, das noch mindestens einen Spieler hat, gewinnt.|Gana el equipo al que le quede al menos un jugador.|L’équipe à qui il reste au moins un joueur gagne.|最后仍有队员存活的队伍获胜。|最後に1人でも残っているチームの勝ち。|Holdet med mindst én spiller tilbage vinder.|Laget med minst én spiller igjen vinner.',
// ---- mapy, postavičky, zbrane, schopnosti ----
'Kuchyňa':'Kitchen|Küche|Cocina|Cuisine|厨房|キッチン|Køkken|Kjøkken',
'Laboratórium':'Laboratory|Labor|Laboratorio|Laboratoire|实验室|研究所|Laboratorium|Laboratorium',
'Lávová dielňa':'Lava Workshop|Lavawerkstatt|Taller de lava|Atelier de lave|岩浆工坊|溶岩工房|Lavaværksted|Lavaverksted',
'Skleník':'Greenhouse|Gewächshaus|Invernadero|Serre|温室|温室|Drivhus|Drivhus',
'Strecha':'Rooftop|Dach|Azotea|Toit|屋顶|屋上|Tag|Tak',
'Stavenisko':'Construction Site|Baustelle|Obra|Chantier|建筑工地|工事現場|Byggeplads|Byggeplass',
'Banán':'Banana|Banane|Plátano|Banane|香蕉|バナナ|Banan|Banan',
'Mrkva':'Carrot|Karotte|Zanahoria|Carotte|胡萝卜|ニンジン|Gulerod|Gulrot',
'Špargľa':'Asparagus|Spargel|Espárrago|Asperge|芦笋|アスパラガス|Asparges|Asparges',
'Baklažán':'Eggplant|Aubergine|Berenjena|Aubergine|茄子|ナス|Aubergine|Aubergine',
'Fazuľa':'Bean|Bohne|Judía|Haricot|豆子|インゲン|Bønne|Bønne',
'Uhorka':'Cucumber|Gurke|Pepino|Concombre|黄瓜|キュウリ|Agurk|Agurk',
'Pór':'Leek|Lauch|Puerro|Poireau|韭葱|ネギ|Porre|Purre',
'Petržlen':'Parsley root|Petersilienwurzel|Perejil|Persil|欧芹根|パセリ|Persillerod|Persillerot',
'Nôž':'Knife|Messer|Cuchillo|Couteau|刀|ナイフ|Kniv|Kniv',
'Pištoľ':'Pistol|Pistole|Pistola|Pistolet|手枪|ピストル|Pistol|Pistol',
'Samopal':'SMG|MP|Subfusil|Mitraillette|冲锋枪|サブマシンガン|Maskinpistol|Maskinpistol',
'Puška':'Rifle|Gewehr|Fusil|Fusil|步枪|ライフル|Riffel|Rifle',
'Brokovnica':'Shotgun|Schrotflinte|Escopeta|Fusil à pompe|霰弹枪|ショットガン|Haglgevær|Hagle',
'Ostreľovačka':'Sniper|Scharfschütze|Francotirador|Sniper|狙击枪|スナイパー|Snigskytte|Snikskytter',
'Bazuka':'Bazooka|Bazooka|Bazuca|Bazooka|火箭筒|バズーカ|Bazooka|Bazooka',
'Plazma':'Plasma|Plasma|Plasma|Plasma|等离子枪|プラズマ|Plasma|Plasma',
'Granátomet':'Grenade launcher|Granatwerfer|Lanzagranadas|Lance-grenades|榴弹发射器|グレネード砲|Granatkaster|Granatkaster',
'Pulzné delo':'Pulse cannon|Pulskanone|Cañón de pulsos|Canon à impulsion|脉冲炮|パルス砲|Pulskanon|Pulskanon',
'Laser':'Laser|Laser|Láser|Laser|激光炮|レーザー|Laser|Laser',
'Granáty':'Grenades|Granaten|Granadas|Grenades|手榴弹|手榴弾|Granater|Granater',
'Rukavica':'Glove|Handschuh|Guante|Gant|拳套|グローブ|Handske|Hanske',
'5 s lúč':'5 s beam|5 s Strahl|Rayo 5 s|Rayon 5 s|光束 5 秒|5秒照射|5 s stråle|5 s stråle',
'ŠPRINT':'SPRINT|SPRINT|ESPRINT|SPRINT|冲刺|ダッシュ|SPRINT|SPRINT',
'ŠTÍT':'SHIELD|SCHILD|ESCUDO|BOUCLIER|护盾|シールド|SKJOLD|SKJOLD',
'DVOJITÝ SKOK':'DOUBLE JUMP|DOPPELSPRUNG|DOBLE SALTO|DOUBLE SAUT|二段跳|2段ジャンプ|DOBBELTHOP|DOBBELTHOPP',
'ĽAD':'ICE|EIS|HIELO|GLACE|冰冻|氷|IS|IS',
'BOMBA':'BOMB|BOMBE|BOMBA|BOMBE|炸弹|爆弾|BOMBE|BOMBE',
'INFEKČNÝ PULZ':'INFECTION PULSE|INFEKTIONSPULS|PULSO INFECCIOSO|PULSE INFECTIEUX|感染脉冲|感染パルス|SMITTEPULS|SMITTEPULS',
'DYMOVÁ CLONA':'SMOKE SCREEN|RAUCHWAND|CORTINA DE HUMO|ÉCRAN DE FUMÉE|烟幕|煙幕|RØGSLØR|RØYKTEPPE',
'PRITIAHNUTIE':'PULL|HERANZIEHEN|ATRACCIÓN|ATTRACTION|拉拽|引き寄せ|TRÆK|TREKK',
// ---- obrazovka hry ----
'Načítavam mapu…':'Loading map…|Karte wird geladen…|Cargando mapa…|Chargement de la carte…|正在加载地图…|マップを読み込み中…|Indlæser bane…|Laster inn bane…',
'Zvuk':'Sound|Ton|Sonido|Son|声音|サウンド|Lyd|Lyd',
'Vypnúť zvuk':'Turn sound off|Ton ausschalten|Silenciar|Couper le son|关闭声音|音を消す|Slå lyden fra|Slå av lyden',
'Zapnúť zvuk':'Turn sound on|Ton einschalten|Activar el sonido|Activer le son|打开声音|音を出す|Slå lyden til|Slå på lyden',
'PAUZA':'PAUSED|PAUSE|PAUSA|PAUSE|暂停|一時停止|PAUSE|PAUSE',
'Pauza':'Pause|Pause|Pausa|Pause|暂停|一時停止|Pause|Pause',
'▶ Pokračovať':'▶ Resume|▶ Weiter|▶ Continuar|▶ Reprendre|▶ 继续|▶ 再開|▶ Fortsæt|▶ Fortsett',
'Nastavenia hry':'Game settings|Spieleinstellungen|Ajustes del juego|Réglages du jeu|游戏设置|ゲーム設定|Spilindstillinger|Spillinnstillinger',
'Ukončiť a ísť do lobby':'Quit to lobby|Beenden und zur Lobby|Salir a la sala|Quitter vers le salon|退出到大厅|終了してロビーへ|Afslut til lobbyen|Avslutt til lobbyen',
'MIESTNOSŤ':'ROOM|RAUM|SALA|SALON|房间|ルーム|RUM|ROM',
'PRIPOJ SA HROU':'JOIN THE GAME|SPIEL BEITRETEN|ÚNETE AL JUEGO|REJOINS LA PARTIE|加入游戏|ゲームに参加|DELTAG I SPILLET|BLI MED I SPILLET',
'PRIPOJENÍ HRÁČI':'CONNECTED PLAYERS|VERBUNDENE SPIELER|JUGADORES CONECTADOS|JOUEURS CONNECTÉS|已连接的玩家|参加中のプレイヤー|TILSLUTTEDE SPILLERE|TILKOBLEDE SPILLERE',
'TÍMY – KLEPNI NA HRÁČA A PRESUŇ HO':'TEAMS – TAP A PLAYER TO MOVE THEM|TEAMS – ZUM VERSCHIEBEN SPIELER ANTIPPEN|EQUIPOS – TOCA A UN JUGADOR PARA MOVERLO|ÉQUIPES – TOUCHE UN JOUEUR POUR LE DÉPLACER|队伍 – 点击玩家换队|チーム – プレイヤーをタップして移動|HOLD – TRYK PÅ EN SPILLER FOR AT FLYTTE|LAG – TRYKK PÅ EN SPILLER FOR Å FLYTTE',
'Predošlá mapa':'Previous map|Vorherige Karte|Mapa anterior|Carte précédente|上一张地图|前のマップ|Forrige bane|Forrige bane',
'Ďalšia mapa':'Next map|Nächste Karte|Mapa siguiente|Carte suivante|下一张地图|次のマップ|Næste bane|Neste bane',
'Čas':'Time|Zeit|Tiempo|Durée|时间|時間|Tid|Tid',
'Životy':'Lives|Leben|Vidas|Vies|生命|ライフ|Liv|Liv',
'Cieľ':'Goal|Ziel|Meta|Objectif|目标|目標|Mål|Mål',
'Boti':'Bots|Bots|Bots|Bots|机器人|ボット|Bots|Boter',
'Úroveň botov':'Bot level|Bot-Stärke|Nivel de bots|Niveau des bots|机器人难度|ボットの強さ|Bot-niveau|Botnivå',
'Striedať mapy':'Rotate maps|Karten wechseln|Alternar mapas|Alterner les cartes|轮换地图|マップを交代|Skift bane|Bytt bane',
'Menej minút':'Fewer minutes|Weniger Minuten|Menos minutos|Moins de minutes|减少分钟|時間を減らす|Færre minutter|Færre minutter',
'Viac minút':'More minutes|Mehr Minuten|Más minutos|Plus de minutes|增加分钟|時間を増やす|Flere minutter|Flere minutter',
'Menej životov':'Fewer lives|Weniger Leben|Menos vidas|Moins de vies|减少生命|ライフを減らす|Færre liv|Færre liv',
'Viac životov':'More lives|Mehr Leben|Más vidas|Plus de vies|增加生命|ライフを増やす|Flere liv|Flere liv',
'Menej bodov':'Fewer points|Weniger Punkte|Menos puntos|Moins de points|减少分数|ポイントを減らす|Færre point|Færre poeng',
'Viac bodov':'More points|Mehr Punkte|Más puntos|Plus de points|增加分数|ポイントを増やす|Flere point|Flere poeng',
'Menej botov':'Fewer bots|Weniger Bots|Menos bots|Moins de bots|减少机器人|ボットを減らす|Færre bots|Færre boter',
'Viac botov':'More bots|Mehr Bots|Más bots|Plus de bots|增加机器人|ボットを増やす|Flere bots|Flere boter',
'Na počítači:':'On a computer:|Am Computer:|En el ordenador:|Sur ordinateur :|电脑操作:|パソコン:|På computer:|På datamaskin:',
'beh,':'run,|laufen,|correr,|courir,|移动,|移動、|løb,|løp,',
'Medzerník':'Space|Leertaste|Espacio|Espace|空格|スペース|Mellemrum|Mellomrom',
'skok,':'jump,|springen,|saltar,|sauter,|跳跃,|ジャンプ、|hop,|hopp,',
'schopnosť / streľba,':'ability / shoot,|Fähigkeit / schießen,|habilidad / disparar,|capacité / tirer,|技能 / 射击,|アビリティ / 射撃、|evne / skyd,|evne / skyt,',
'sotiť,':'push,|schubsen,|empujar,|pousser,|推,|押す、|skub,|dytt,',
'úder,':'punch,|schlagen,|golpear,|frapper,|出拳,|パンチ、|slag,|slag,',
'štart,':'start,|Start,|empezar,|démarrer,|开始,|スタート、|start,|start,',
'pauza,':'pause,|Pause,|pausa,|pause,|暂停,|一時停止、|pause,|pause,',
'lobby':'lobby|Lobby|sala|salon|大厅|ロビー|lobby|lobby',
'▶ SPUSTIŤ HRU':'▶ START GAME|▶ SPIEL STARTEN|▶ EMPEZAR|▶ LANCER LE JEU|▶ 开始游戏|▶ ゲーム開始|▶ START SPIL|▶ START SPILL',
'{n} bodov':'{n} points|{n} Punkte|{n} puntos|{n} points|{n} 分|{n} pt|{n} point|{n} poeng',
'1 kolo':'1 round|1 Runde|1 ronda|1 manche|1 回合|1 ラウンド|1 runde|1 runde',
'Áno':'Yes|Ja|Sí|Oui|是|はい|Ja|Ja',
'Nie':'No|Nein|No|Non|否|いいえ|Nej|Nei',
'{n} min':'{n} min|{n} min|{n} min|{n} min|{n} 分钟|{n} 分|{n} min|{n} min',
'Náročná':'Hard|Schwer|Difícil|Difficile|困难|むずかしい|Svær|Vanskelig',
'Stredná':'Medium|Mittel|Media|Moyenne|中等|ふつう|Mellem|Middels',
'bot · náročný':'bot · hard|Bot · schwer|bot · difícil|bot · difficile|机器人 · 困难|ボット · 強い|bot · svær|bot · vanskelig',
'bot · stredný':'bot · medium|Bot · mittel|bot · medio|bot · moyen|机器人 · 中等|ボット · ふつう|bot · mellem|bot · middels',
'bot':'bot|Bot|bot|bot|机器人|ボット|bot|bot',
'klávesnica':'keyboard|Tastatur|teclado|clavier|键盘|キーボード|tastatur|tastatur',
'Počítač':'Computer|Computer|Ordenador|Ordinateur|电脑|パソコン|Computer|Datamaskin',
'Naskenuj QR kód mobilom alebo pridaj botov':'Scan the QR code with your phone or add bots|Scanne den QR-Code mit dem Handy oder füge Bots hinzu|Escanea el código QR con el móvil o añade bots|Scanne le QR code avec ton mobile ou ajoute des bots|用手机扫描二维码或添加机器人|スマホでQRコードを読み取るか、ボットを追加|Scan QR-koden med mobilen, eller tilføj bots|Skann QR-koden med mobilen eller legg til boter',
'Pripojenie OK':'Connection OK|Verbindung OK|Conexión OK|Connexion OK|连接正常|接続OK|Forbindelse OK|Tilkobling OK',
'priame {a} · servery {b}':'direct {a} · servers {b}|direkt {a} · Server {b}|directa {a} · servidores {b}|directe {a} · serveurs {b}|直连 {a} · 服务器 {b}|直接 {a} · サーバー {b}|direkte {a} · servere {b}|direkte {a} · servere {b}',
'Treba aspoň 2 hráčov':'At least 2 players needed|Mindestens 2 Spieler nötig|Se necesitan al menos 2 jugadores|Il faut au moins 2 joueurs|至少需要 2 名玩家|2人以上必要です|Der skal mindst 2 spillere til|Det trengs minst 2 spillere',
'Pridaj botov alebo sa pripoj mobilom':'Add bots or join with a phone|Füge Bots hinzu oder tritt mit dem Handy bei|Añade bots o únete con el móvil|Ajoute des bots ou rejoins avec un mobile|添加机器人或用手机加入|ボットを追加するかスマホで参加|Tilføj bots, eller deltag med mobilen|Legg til boter eller bli med på mobilen',
'Treba hráčov v oboch tímoch':'Both teams need players|Beide Teams brauchen Spieler|Ambos equipos necesitan jugadores|Il faut des joueurs dans les deux équipes|两队都需要有玩家|両チームにプレイヤーが必要です|Begge hold skal have spillere|Begge lag må ha spillere',
'Klepni na hráča a presuň ho do druhého tímu':'Tap a player to move them to the other team|Tippe auf einen Spieler, um ihn ins andere Team zu verschieben|Toca a un jugador para cambiarlo de equipo|Touche un joueur pour le changer d’équipe|点击玩家将其换到另一队|プレイヤーをタップして相手チームへ移動|Tryk på en spiller for at flytte til det andet hold|Trykk på en spiller for å flytte til det andre laget',
'ŠTART!':'GO!|LOS!|¡YA!|PARTEZ !|开始!|スタート!|KØR!|KJØR!',
'{n} je NAKAZENÝ!':'{n} is INFECTED!|{n} ist INFIZIERT!|¡{n} está INFECTADO!|{n} est INFECTÉ !|{n} 被感染了!|{n} が感染した!|{n} er SMITTET!|{n} er SMITTET!',
'Utekajte pred ním':'Run away!|Lauft weg!|¡Corred!|Fuyez !|快跑!|逃げろ!|Løb væk!|Løp unna!',
'NAKAZENÍ VYHRALI!':'THE INFECTED WIN!|DIE INFIZIERTEN GEWINNEN!|¡GANAN LOS INFECTADOS!|LES INFECTÉS GAGNENT !|感染者获胜!|感染者の勝ち!|DE SMITTEDE VANDT!|DE SMITTEDE VANT!',
'Chytili všetkých':'They caught everyone|Sie haben alle erwischt|Han atrapado a todos|Ils ont attrapé tout le monde|抓住了所有人|全員をつかまえた|De fangede alle|De fanget alle',
'ZDRAVÍ VYHRALI!':'THE HEALTHY WIN!|DIE GESUNDEN GEWINNEN!|¡GANAN LOS SANOS!|LES SAINS GAGNENT !|健康者获胜!|健康チームの勝ち!|DE RASKE VANDT!|DE FRISKE VANT!',
'Zničili všetkých nakazených':'All the infected were destroyed|Alle Infizierten wurden zerstört|Han destruido a todos los infectados|Tous les infectés ont été détruits|消灭了所有感染者|感染者を全員倒した|Alle smittede blev ødelagt|Alle smittede ble ødelagt',
'Prežili: {l}':'Survivors: {l}|Überlebende: {l}|Supervivientes: {l}|Survivants : {l}|幸存者:{l}|生存者:{l}|Overlevende: {l}|Overlevende: {l}',
'Remíza':'Draw|Unentschieden|Empate|Égalité|平局|引き分け|Uafgjort|Uavgjort',
'{n} vyhráva!':'{n} wins!|{n} gewinnt!|¡{n} gana!|{n} gagne !|{n} 获胜!|{n} の勝ち!|{n} vinder!|{n} vinner!',
'{n} vyhráva celý zápas!':'{n} wins the match!|{n} gewinnt das ganze Match!|¡{n} gana la partida!|{n} remporte la partie !|{n} 赢得整场比赛!|{n} が試合に勝利!|{n} vinder hele kampen!|{n} vinner hele kampen!',
'Červení vyhrali!':'Red team wins!|Rot gewinnt!|¡Ganan los rojos!|Les rouges gagnent !|红队获胜!|赤チームの勝ち!|Rød vandt!|Rød vant!',
'Modrí vyhrali!':'Blue team wins!|Blau gewinnt!|¡Ganan los azules!|Les bleus gagnent !|蓝队获胜!|青チームの勝ち!|Blå vandt!|Blå vant!',
'Červení vyhrali celý zápas!':'Red team wins the match!|Rot gewinnt das ganze Match!|¡Los rojos ganan la partida!|Les rouges remportent la partie !|红队赢得整场比赛!|赤チームが試合に勝利!|Rød vandt hele kampen!|Rød vant hele kampen!',
'Modrí vyhrali celý zápas!':'Blue team wins the match!|Blau gewinnt das ganze Match!|¡Los azules ganan la partida!|Les bleus remportent la partie !|蓝队赢得整场比赛!|青チームが試合に勝利!|Blå vandt hele kampen!|Blå vant hele kampen!',
'Červení':'Red|Rot|Rojos|Rouges|红队|赤チーム|Rød|Rød',
'Modrí':'Blue|Blau|Azules|Bleus|蓝队|青チーム|Blå|Blå',
'ČERVENÍ':'RED|ROT|ROJOS|ROUGES|红队|赤チーム|RØD|RØD',
'MODRÍ':'BLUE|BLAU|AZULES|BLEUS|蓝队|青チーム|BLÅ|BLÅ',
'Posledný nažive':'Last one alive|Letzter Überlebender|El último en pie|Dernier en vie|最后的幸存者|最後の生き残り|Sidste i live|Siste i live',
'Posledný nad lávou':'Last one above the lava|Letzter über der Lava|El último sobre la lava|Dernier au-dessus de la lave|岩浆之上的最后一人|溶岩の上の最後の1人|Sidste over lavaen|Siste over lavaen',
'FÁZA {n}':'PHASE {n}|PHASE {n}|FASE {n}|PHASE {n}|阶段 {n}|フェーズ {n}|FASE {n}|FASE {n}',
'Fáza {n}':'Phase {n}|Phase {n}|Fase {n}|Phase {n}|阶段 {n}|フェーズ {n}|Fase {n}|Fase {n}',
'Nákaza o {n}':'Infection in {n}|Infektion in {n}|Infección en {n}|Infection dans {n}|{n} 秒后感染|感染まで {n}|Smitte om {n}|Smitte om {n}',
'Štart o {n}':'Start in {n}|Start in {n}|Empieza en {n}|Départ dans {n}|{n} 秒后开始|開始まで {n}|Start om {n}|Start om {n}',
'KONIEC HRY':'GAME OVER|SPIELENDE|FIN DEL JUEGO|FIN DE PARTIE|游戏结束|ゲーム終了|SPILLET ER SLUT|SPILLET ER OVER',
'KOLO {n}':'ROUND {n}|RUNDE {n}|RONDA {n}|MANCHE {n}|第 {n} 回合|ラウンド {n}|RUNDE {n}|RUNDE {n}',
'Zabití':'Kills|Kills|Bajas|Kills|击杀|キル|Kills|Drap',
'Kolo':'Round|Runde|Ronda|Manche|本回合|今回|Runde|Runde',
'Body':'Points|Punkte|Puntos|Points|总分|合計|Point|Poeng',
'Späť do menu o {n}':'Back to menu in {n}|Zurück zum Menü in {n}|Al menú en {n}|Retour au menu dans {n}|{n} 秒后返回菜单|メニューに戻るまで {n}|Tilbage til menuen om {n}|Tilbake til menyen om {n}',
'Hrá sa do {g} bodov · ďalšie kolo o {n}':'First to {g} points · next round in {n}|Bis {g} Punkte · nächste Runde in {n}|Hasta {g} puntos · siguiente ronda en {n}|Jusqu’à {g} points · manche suivante dans {n}|先到 {g} 分获胜 · {n} 秒后下一回合|{g} ポイント先取 · 次のラウンドまで {n}|Først til {g} point · næste runde om {n}|Først til {g} poeng · neste runde om {n}',
'Späť do lobby…':'Back to the lobby…|Zurück zur Lobby…|Volviendo a la sala…|Retour au salon…|正在返回大厅…|ロビーに戻ります…|Tilbage til lobbyen…|Tilbake til lobbyen…',
// ---- mobil v hre ----
'ČAKÁM':'WAITING|WARTE|ESPERANDO|EN ATTENTE|等待中|待機中|VENTER|VENTER',
'Ovládač je pripojený':'Controller connected|Controller verbunden|Mando conectado|Manette connectée|手柄已连接|コントローラー接続中|Controller tilsluttet|Kontroller tilkoblet',
'Skok':'Jump|Springen|Saltar|Sauter|跳跃|ジャンプ|Hop|Hopp',
'Schopnosť':'Ability|Fähigkeit|Habilidad|Capacité|技能|アビリティ|Evne|Evne',
'Sotiť':'Push|Schubsen|Empujar|Pousser|推|押す|Skub|Dytt',
'SOTIŤ':'PUSH|SCHUBS|EMPUJA|POUSSE|推|押す|SKUB|DYTT',
'Úder':'Punch|Schlag|Golpe|Coup|出拳|パンチ|Slag|Slag',
'ÚDER':'PUNCH|SCHLAG|GOLPE|FRAPPE|出拳|パンチ|SLÅ|SLÅ',
'HOĎ':'THROW|WIRF|LANZA|LANCE|投掷|投げる|KAST|KAST',
'STRIEĽAJ':'SHOOT|SCHIESS|DISPARA|TIRE|射击|撃つ|SKYD|SKYT',
'VYSTREĽ':'FIRE|FEUER|DISPARA|TIRE|发射|発射|SKYD|SKYT',
'BEZ ZBRANE':'UNARMED|KEINE WAFFE|SIN ARMA|SANS ARME|无武器|武器なし|INTET VÅBEN|UTEN VÅPEN',
'nájdi zbraň':'find a weapon|finde eine Waffe|busca un arma|trouve une arme|找把武器|武器を探そう|find et våben|finn et våpen',
'ZBER KOCKY':'GRAB CUBES|HOL WÜRFEL|COGE CUBOS|PRENDS UN CUBE|收集方块|キューブを取ろう|SAML KUBER|SAMLE KUBER',
'Meno a postavička':'Name and character|Name und Figur|Nombre y personaje|Nom et personnage|名字和角色|名前とキャラ|Navn og figur|Navn og figur',
'⚙ Meno a postavička':'⚙ Name and character|⚙ Name und Figur|⚙ Nombre y personaje|⚙ Nom et personnage|⚙ 名字和角色|⚙ 名前とキャラ|⚙ Navn og figur|⚙ Navn og figur',
'PRIPOJENIE DO HRY':'JOIN THE GAME|SPIEL BEITRETEN|ÚNETE AL JUEGO|REJOINS LA PARTIE|加入游戏|ゲームに参加|DELTAG I SPILLET|BLI MED I SPILLET',
'Vyber postavičku':'Choose a character|Wähle eine Figur|Elige un personaje|Choisis un personnage|选择角色|キャラを選ぶ|Vælg en figur|Velg en figur',
'Mód':'Mode|Modus|Modo|Mode|模式|モード|Tilstand|Modus',
'Mapa':'Map|Karte|Mapa|Carte|地图|マップ|Bane|Bane',
'Dĺžka hry':'Game length|Spieldauer|Duración|Durée|游戏时长|ゲーム時間|Spillets længde|Spillets lengde',
'Hrá sa do':'Play to|Gespielt bis|Se juega a|Jusqu’à|目标分数|勝利ポイント|Der spilles til|Det spilles til',
'Striedať mapy po každom kole':'Change map after every round|Karte nach jeder Runde wechseln|Cambiar de mapa en cada ronda|Changer de carte à chaque manche|每回合更换地图|ラウンドごとにマップを変える|Skift bane efter hver runde|Bytt bane etter hver runde',
'Obtiažnosť':'Difficulty|Schwierigkeit|Dificultad|Difficulté|难度|難易度|Sværhedsgrad|Vanskelighetsgrad',
'▶ ŠTART':'▶ START|▶ START|▶ EMPEZAR|▶ DÉMARRER|▶ 开始|▶ スタート|▶ START|▶ START',
'LOBBY':'LOBBY|LOBBY|SALA|SALON|大厅|ロビー|LOBBY|LOBBY',
'📱 PRIPOJIŤ SA':'📱 JOIN|📱 BEITRETEN|📱 UNIRSE|📱 REJOINDRE|📱 加入|📱 参加する|📱 DELTAG|📱 BLI MED',
'Klepni na tím, v ktorom chceš hrať':'Tap the team you want to play in|Tippe auf das Team, in dem du spielen willst|Toca el equipo en el que quieres jugar|Touche l’équipe dans laquelle tu veux jouer|点击你想加入的队伍|入りたいチームをタップ|Tryk på det hold, du vil spille på|Trykk på laget du vil spille på',
'V každom tíme musí byť aspoň jeden hráč':'Each team needs at least one player|Jedes Team braucht mindestens einen Spieler|Cada equipo necesita al menos un jugador|Chaque équipe a besoin d’au moins un joueur|每队至少需要一名玩家|各チームに1人以上必要です|Hvert hold skal have mindst én spiller|Hvert lag må ha minst én spiller',
'Pripojené k obrazovke':'Connected to the screen|Mit dem Bildschirm verbunden|Conectado a la pantalla|Connecté à l’écran|已连接到大屏幕|画面に接続しました|Forbundet til skærmen|Koblet til skjermen',
'Hľadám obrazovku {c}…':'Looking for screen {c}…|Suche Bildschirm {c}…|Buscando la pantalla {c}…|Recherche de l’écran {c}…|正在查找屏幕 {c}…|画面 {c} を探しています…|Leder efter skærm {c}…|Leter etter skjerm {c}…',
'SPOJENIE…':'CONNECTING…|VERBINDE…|CONECTANDO…|CONNEXION…|连接中…|接続中…|FORBINDER…|KOBLER TIL…',
'TY SPÚŠŤAŠ HRU':'YOU START THE GAME|DU STARTEST DAS SPIEL|TÚ INICIAS EL JUEGO|TU LANCES LE JEU|由你开始游戏|あなたがゲームを開始|DU STARTER SPILLET|DU STARTER SPILLET',
'ČAKÁ SA NA ŠTART':'WAITING FOR START|WARTEN AUF DEN START|ESPERANDO EL INICIO|EN ATTENTE DU DÉPART|等待开始|開始待ち|VENTER PÅ START|VENTER PÅ START',
'{n} b.':'{n} pts|{n} P.|{n} pts|{n} pts|{n} 分|{n} pt|{n} p.|{n} p.',
'zabití {n}':'kills {n}|Kills {n}|bajas {n}|kills {n}|击杀 {n}|キル {n}|kills {n}|drap {n}',
'VYPADOL – SLEDUJ':'OUT – WATCH|RAUS – SCHAU ZU|ELIMINADO – MIRA|ÉLIMINÉ – REGARDE|出局 – 观战|脱落 – 観戦中|UDE – SE MED|UTE – SE PÅ',
'NAKAZENÝ – CHYŤ ICH!':'INFECTED – CATCH THEM!|INFIZIERT – FANG SIE!|INFECTADO – ¡ATRÁPALOS!|INFECTÉ – ATTRAPE-LES !|已感染 – 抓住他们!|感染 – つかまえろ!|SMITTET – FANG DEM!|SMITTET – FANG DEM!',
'UTEKAJ!':'RUN!|LAUF!|¡CORRE!|COURS !|快跑!|逃げろ!|LØB!|LØP!',
'ZDRAVÝ – UTEKAJ':'HEALTHY – RUN|GESUND – LAUF|SANO – CORRE|SAIN – COURS|健康 – 快跑|健康 – 逃げろ|RASK – LØB|FRISK – LØP',
'zamrznutý {n} s':'frozen {n} s|eingefroren {n} s|congelado {n} s|gelé {n} s|冰冻 {n} 秒|凍結 {n} 秒|frossen {n} s|frossen {n} s',
'v pasci':'trapped|in der Falle|atrapado|piégé|被困|わなの中|fanget|fanget',
'spomalený':'slowed|verlangsamt|ralentizado|ralenti|减速|減速中|bremset|bremset',
'štít {n} s':'shield {n} s|Schild {n} s|escudo {n} s|bouclier {n} s|护盾 {n} 秒|シールド {n} 秒|skjold {n} s|skjold {n} s',
'dvojitý skok {n} s':'double jump {n} s|Doppelsprung {n} s|doble salto {n} s|double saut {n} s|二段跳 {n} 秒|2段ジャンプ {n} 秒|dobbelthop {n} s|dobbelthopp {n} s',
'šprint {n} s':'sprint {n} s|Sprint {n} s|esprint {n} s|sprint {n} s|冲刺 {n} 秒|ダッシュ {n} 秒|sprint {n} s|sprint {n} s',
};
const add=o=>{for(const k in o)TXT[k]=o[k].split('|')};add(TXT);

// vlajky ako obrázky, lebo Windows vlajkové emoji nezobrazuje
const R=(x,y,w,h,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'"/>';
const star=(cx,cy,r,a=0)=>{let d='';for(let i=0;i<10;i++){const q=(a-90+i*36)*Math.PI/180,k=i%2?r*0.382:r;d+=(i?'L':'M')+(cx+Math.cos(q)*k).toFixed(2)+' '+(cy+Math.sin(q)*k).toFixed(2)}return '<path fill="#ffde00" d="'+d+'z"/>'};
const FLAG={
sk:R(0,0,36,8,'#fff')+R(0,8,36,8,'#0b4ea2')+R(0,16,36,8,'#ee1c25')+'<path d="M5 6h12v7.5c0 3.6-3.2 5.5-6 7-2.800-1.500-6-3.400-6-7z" fill="#ee1c25" stroke="#fff" stroke-width="1.200"/><path d="M6.300 17c1-1.500 2.500-1.500 3-.3.700-1.500 2.700-1.500 3.400 0 .5-1.200 2-1.200 3 .3-1.200 1.500-3 2.500-4.700 3.300-1.700-.8-3.500-1.800-4.700-3.300z" fill="#0b4ea2"/><path d="M10.300 7.500h1.400v2h2v1.300h-2v1.200h2.700v1.300h-2.700v3.200h-1.400v-3.200H7.600V12h2.700v-1.200h-2V9.500h2z" fill="#fff"/>',
en:R(0,0,36,24,'#012169')+'<path d="M0 0 36 24M36 0 0 24" stroke="#fff" stroke-width="4.800"/><path d="M0 0 36 24M36 0 0 24" stroke="#c8102e" stroke-width="1.800"/><path d="M18 0v24M0 12h36" stroke="#fff" stroke-width="8"/><path d="M18 0v24M0 12h36" stroke="#c8102e" stroke-width="4.600"/>',
de:R(0,0,36,8,'#111')+R(0,8,36,8,'#dd0000')+R(0,16,36,8,'#ffce00'),
es:R(0,0,36,24,'#aa151b')+R(0,6,36,12,'#f1bf00')+'<path d="M8 9h6v4.500a3 3 0 0 1-6 0z" fill="#aa151b"/>'+R(9,7.6,4,1.2,'#aa151b'),
fr:R(0,0,12,24,'#0055a4')+R(12,0,12,24,'#fff')+R(24,0,12,24,'#ef4135'),
zh:R(0,0,36,24,'#de2910')+star(7,7,4)+star(13.5,3,1.4,20)+star(16,6,1.4,-10)+star(16,9.6,1.4,10)+star(13.5,12.4,1.4,-20),
ja:R(0,0,36,24,'#fff')+'<circle cx="18" cy="12" r="7.200" fill="#bc002d"/>',
da:R(0,0,36,24,'#c8102e')+R(11,0,4,24,'#fff')+R(0,10,36,4,'#fff'),
no:R(0,0,36,24,'#ba0c2f')+R(10,0,6,24,'#fff')+R(0,9,36,6,'#fff')+R(11.6,0,2.8,24,'#00205b')+R(0,10.6,36,2.8,'#00205b'),
};
const flag=l=>'<svg class="lgf" viewBox="0 0 36 24" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'+FLAG[l]+'</svg>';

const has=l=>LIST.some(x=>x[0]===l),ls=(o,k,v)=>{try{return v===undefined?o().getItem(k):o().setItem(k,v)}catch(e){return null}};
const L=()=>localStorage,S=()=>sessionStorage,KEY='hry-lang';
// vlastný výber > jazyk obrazovky z QR kódu > angličtina (Erik chce angličtinu ako predvolenú, jazyk prehliadača sa neberie)
const ql=new URLSearchParams(location.search).get('l');if(has(ql))ls(S,KEY,ql);
const pick=()=>{const a=ls(L,KEY),b=ls(S,KEY);return has(a)?a:has(b)?b:'en'};
let cur=pick();const subs=[],nodes=[];
function T(k,v){
  let s=k;if(cur!=='sk'){const r=TXT[k];if(r)s=r[COLS.indexOf(cur)]||r[0];else if(typeof k==='string')Lang.missing.add(k)}
  return v?String(s).replace(/\{(\w+)\}/g,(m,n)=>n in v?v[n]:m):s}
// texty napísané priamo v HTML: zapamätá si ich a pri zmene jazyka prepíše
function scan(){
  const old=new Set(nodes.map(n=>n[2]));
  const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;
  while(n=w.nextNode()){const n0=n,s=n.data,k=s.trim();if(k&&TXT[k]&&!/^(SCRIPT|STYLE)$/.test(n.parentNode.tagName)&&!n.parentNode.closest('.lgw'))if(!old.has(n0))nodes.push([k,q=>{n0.data=s.replace(k,()=>q)},n0])}
  for(const a of ['placeholder','aria-label','title'])for(const e of document.querySelectorAll('['+a+']')){const k=e.getAttribute(a);if(TXT[k])nodes.push([k,q=>e.setAttribute(a,q)])}
  const te=document.querySelector('title'),k=te&&(te.dataset.k||te.textContent);if(TXT[k]){nodes.push([k,q=>{document.title=q}])}
  paint()}
function paint(){document.documentElement.dataset.lang=cur;document.documentElement.lang=cur==='zh'?'zh-Hans':cur==='no'?'nb':cur;for(const [k,f] of nodes)f(T(k))}
function apply(l){if(!has(l)||l===cur)return;cur=l;paint();for(const f of subs)f(l)}
function set(l){if(!has(l))return;ls(L,KEY,l);apply(l)}
// jazyk zmenený v inom okne (lobby ↔ hra v ráme)
addEventListener('storage',e=>{if(e.key===KEY)apply(pick())});

// ---------- výber jazyka ----------
const css=document.createElement('style');css.textContent='.lgf{display:block;width:1.8em;height:1.2em;border-radius:.2em;box-shadow:0 0 0 1px rgba(255,255,255,.35);flex:none}'+
'.lgw{position:relative;z-index:8}.lgw>button,.lgp button,.lgs button{font:600 1em Rubik,system-ui,sans-serif;color:#f2f6ff;cursor:pointer;border:0}'+
'.lgw>button{display:flex;align-items:center;gap:.6em;min-height:44px;padding:0 1em;border-radius:.9em;background:#1b2744;box-shadow:inset 0 0 0 2px #ffc21a}'+
'.lgp{position:absolute;right:0;top:calc(100% + .6em);display:none;width:23em;max-width:92vw;padding:1em;border-radius:1.2em;background:#101a31;box-shadow:0 0 0 2px #ffc21a,0 1.2em 3em rgba(0,0,0,.7)}.lgp.on{display:block}'+
'.lgp b{display:block;font:400 1.15em "Russo One",Rubik,system-ui,sans-serif;margin:0 0 .7em;color:#fff}.lgp div{display:grid;grid-template-columns:1fr 1fr;gap:.5em}'+
'.lgp button{display:flex;align-items:center;gap:.7em;min-height:44px;padding:0 .8em;border-radius:.8em;background:#1b2744;text-align:left}.lgp button:hover{background:#26365e}.lgp .sel,.lgs .sel{box-shadow:0 0 0 3px #ffc21a}'+
'.lgw button:focus-visible,.lgs button:focus-visible{outline:3px solid #fff;outline-offset:2px}'+
'.lgs{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}.lgs button{min-height:0!important;width:44px;height:32px;padding:0!important;border-radius:7px;overflow:hidden;background:none}.lgs .lgf{width:100%;height:100%;border-radius:7px}@media (max-height:500px){.lgs{gap:6px;flex-wrap:nowrap}.lgs button{width:35px;height:26px}}';
document.head.append(css);
// tlačidlo s vlajkou a malé okno; open = okno je hneď otvorené, kým si človek jazyk nevyberie
function menu(host,open){
  const w=document.createElement('div');w.className='lgw';const b=document.createElement('button'),p=document.createElement('div');b.type='button';p.className='lgp';w.append(b,p);host.append(w);
  const show=on=>{p.classList.toggle('on',on);b.setAttribute('aria-expanded',on)};
  const draw=()=>{b.innerHTML=flag(cur)+'<span>'+LIST.find(x=>x[0]===cur)[1]+'</span>';b.setAttribute('aria-label',T('Jazyk'));
    p.innerHTML='<b>'+T('Vyber si jazyk')+'</b><div>'+LIST.map(x=>'<button type="button" lang="'+x[0]+'" data-l="'+x[0]+'" class="'+(x[0]===cur?'sel':'')+'">'+flag(x[0])+'<span>'+x[1]+'</span></button>').join('')+'</div>'};
  b.onclick=()=>{show(!p.classList.contains('on'));b.blur()};
  p.addEventListener('click',e=>{const q=e.target.closest('[data-l]');if(q){show(false);set(q.dataset.l)}});
  document.addEventListener('pointerdown',e=>{if(!w.contains(e.target))show(false)});
  // šípky a Enter v okne jazykov nesmú zároveň ovládať lobby alebo hru
  w.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')show(false)});
  subs.push(draw);draw();show(!!open&&!has(ls(L,KEY)))}
// rad vlajok (mobil)
function strip(host){const d=document.createElement('div');d.className='lgs';d.setAttribute('role','group');host.append(d);
  const draw=()=>{d.setAttribute('aria-label',T('Jazyk'));d.innerHTML=LIST.map(x=>'<button type="button" data-l="'+x[0]+'" aria-label="'+x[1]+'" title="'+x[1]+'" class="'+(x[0]===cur?'sel':'')+'">'+flag(x[0])+'</button>').join('')};
  d.addEventListener('click',e=>{const q=e.target.closest('[data-l]');if(q)set(q.dataset.l)});subs.push(draw);draw()}
const Lang=window.Lang={T,add,set,scan,menu,strip,LIST,TXT,get cur(){return cur},on:f=>subs.push(f),missing:new Set()};
window.T=T;
})();
