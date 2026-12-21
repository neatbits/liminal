# Grafikkplan: dreamcore-teknikker i simulatoren

21\. des. 2026 · @Arne

## Formål og regler

Simulatoren skal få samme bildekvalitet som dreamcore (dan-k391.github.io/dreamcore) ved å implementere de samme teknikkene på nytt, ikke ved å kopiere kode. Simulatoren bruker Three.js. Seksjonen Three.js-oppsett kobler hver fase til motoren. Resten beskriver hva som skal bygges, hvilke parametre som gir looken, og hvordan vi vet at det virker.

**Clean-room-regler**

- Ingen kode, shadere, konstanter eller tekst kopieres fra dreamcore-repoet. Repoet har ingen lisensfil, så all kode der er forbeholdt opphavspersonen.
- Vi bygger på publiserte metoder (artikler, foredrag, offentlig dokumentasjon). Hver teknikk her har en kilde under Referanser.
- Tallene i denne planen er startverdier for justering, ikke fasit. De skal tunes mot våre egne scener.
- Den som implementerer, leser kildene, ikke dreamcore-koden.

**Omfang**

Bildekjede og tonekurve, direkte og indirekte lys, skygger, atmosfære, materialer, anti-aliasing, vann, himmel og ytelse. Spillmekanikk, lyd og nivådesign er utenfor.

## Kunstnerisk retning

Looken kommer like mye fra regler som fra shadere: lag de fysiske forholdene som gir et vakkert bilde, ikke bildets farger. Disse reglene gjelder alle scener og alle endringer.

1. **Varmt lys.** Lamper ligger på 2200–3000 K og er aldri rent hvite. Dagslys, månelys og lys gjennom vann får sine egne, ekte farger.
2. **Sterk kontrast mellom mørkt og lyst.** Ingen utvasket grådis, ingen løftede svarttoner. Det mørkeste i bildet skal være mørkt av en grunn.
3. **Ingen fargevask.** Et rom får aldri farge ved at lys eller grading tones over alt. Farge kommer fra lyskilder og fra flater lyset spretter av.
4. **Lyset følger armaturen.** En skål som peker opp, lyser opp veggen over og taket. En downlight lager en lysflekk på gulvet. Ingen harde lyskjegler fra lamper som ikke har en slik skjerm.
5. **Myke, fysiske skygger.** Skarpe der objektet møter flaten, mykere med avstand og med større lyskilde. Ingen trappetrinn i skyggekanter.
6. **Tonekurve med myk skulder.** Lys ruller av uten å klippe til flat hvit og uten fargeskift. Bloom bare der noe virkelig er lyst mot mørkt, og lite av det.
7. **Troverdig arkitektur.** Riktige veggtykkelser, spenn, trinn og fester. Det drømmeaktige ligger i stedet og tomheten, ikke i umulig konstruksjon.
8. **Kameraet først.** Hvor øyet står i forhold til motivet er ofte den største feilen. Fiks det før materialer og lys.
9. **Blind A/B før en endring beholdes.** En endring som gjør hele spillet annerledes, sammenlignes med det nåværende bildet sted for sted av en vurderer som bare ser bildene. Den beholdes bare hvis den vinner. «Fysisk riktig» er ikke automatisk bedre.

## Prioritert plan

Start med bildekjeden og tonekurven: de er billige, endrer hvert bilde, og bestemmer hvordan alle senere lysendringer ser ut. Innsats er relativ (S, M, L, XL) siden motoren ikke er avklart.

| Fase | Innhold | Bygger på | Innsats | Effekt |
| --- | --- | --- | --- | --- |
| 1 | HDR-bildekjede, tonekurve, grading, eksponering per sone | – | S | Svært stor |
| 2 | Varme lamper, falloff med kildestørrelse, myke skygger uten bias, solens to skyggekart | 1 | M | Stor |
| 3 | Delt materialshader: makrovariasjon, skitt, kantslitasje, mikrodetalj | 1 | M | Stor |
| 4 | Temporal GTAO med multi-bounce, tåke per sone, volumetriske solstråler | 1 | M | Stor |
| 5 | TAA, spekulær anti-aliasing, Toksvig-mips, moiré-demping | 1, 3 | M | Middels til stor |
| 6 | Indirekte lys: probe per sone, rutenett for omgivelseslys, box-projiserte refleksjoner | 2 | L | Stor |
| 7 | Prosedyrale teksturer bakt på GPU | 3 | L | Stor, når mye skal se troverdig ut |
| 8 | Vann: bølgesimulering, refleksjon, refraksjon, kaustikk | 1, 4 | XL | Stor der det er vann |
| 9 | Himmel: bakte volumetriske skyer | 1 | L | Stor utendørs |

Etter hver fase: ta de samme faste bildene før og etter, og kjør akseptkriteriene under Testing.

## Three.js-oppsett

Velg renderer før fase 1. Three.js har to post-prosesseringssystemer som ikke kan blandes: EffectComposer for WebGLRenderer, og en node-basert pipeline i TSL for WebGPURenderer. I r183 ble WebGPU-pipelinens klasse PostProcessing omdøpt til RenderPipeline. Lås Three.js-versjonen, siden WebGPU-API-et fortsatt endrer seg.

**Anbefaling:** Bruker simulatoren WebGLRenderer i dag, bygg fase 1–5 der. Det er samme oppsett som dreamcore er bevist på. Flytt til WebGPURenderer bare hvis dere uansett skal over, og gjør det før fase 3, siden materialsystemet skrives helt forskjellig i de to.

| Fase | WebGLRenderer | WebGPURenderer (TSL) |
| --- | --- | --- |
| 1 Bildekjede og tonekurve | EffectComposer med half-float-mål og egen ShaderPass for film. Ikke OutputPass, den tonemapper på nytt | RenderPipeline med pass(scene, camera) og en egen film-node skrevet med Fn |
| 1 Bloom | UnrealBloomPass | bloom()-noden |
| 2 Lys og skygger | SpotLight med skyggekart, material.shadowSide = BackSide, shadow.bias = 0. Egne lampeskygger i atlas krever patching av skyggeshaderne | Samme lys. Egne skyggeoppslag i TSL |
| 3 Delt materialshader | onBeforeCompile på MeshStandardMaterial / MeshPhysicalMaterial | MeshStandardNodeMaterial med colorNode, roughnessNode og normalNode |
| 4 AO | GTAOPass som utgangspunkt. Temporal akkumulering skrives selv | ao()-noden (GTAO) |
| 4 Tåke og solstråler | Egen ShaderPass som leser dybde og solens skyggekart | Egen node som leser dybden fra pass() |
| 5 TAA | Skrives selv med reprojeksjon. TAARenderPass akkumulerer bare mens kameraet står stille | traa()-noden. Krever hastighetsbuffer via MRT |
| 6 Indirekte lys | CubeCamera + PMREMGenerator. Box-projeksjon og omgivelsesrutenett (Data3DTexture) patches inn | Samme kilder. Patches inn som noder |
| 7 Prosedyrale teksturer | Tegn GLSL inn i WebGLRenderTarget, lag mips selv (Toksvig) | Samme i TSL, eller compute-shadere |
| 8–9 Vann og himmel | Egne ShaderMaterial og render-mål | Egne node-materialer og render-mål |

**Fase 1 steg for steg (WebGLRenderer)**

1. Sett renderer.toneMapping = NoToneMapping. All tonemapping skjer i film-passet.
2. Lag EffectComposer med et eget WebGLRenderTarget: type HalfFloatType og samples 4. Bare scenen trenger MSAA. Fullskjermsmålene trenger hverken MSAA eller dybdebuffer.
3. Kjede: RenderPass → UnrealBloomPass (terskel 0,85, lav styrke) → film-pass.
4. Film-passet er én ShaderPass som gjør eksponering, blandet ACES/AgX-kurve, S-kurve, metning og tint, vignett, svak fringing, filmkorn, triangulær dithering og til slutt lineær til sRGB. Three har ferdige ACESFilmic-, AgX- og Neutral-kurver som kan brukes som utgangspunkt for å sammenligne.
5. Lag et stemningsobjekt per sone (eksponering, tåke, bloom, metning, tint, kurve). Hver frame regnes vekter ut fra hvor spilleren står i forhold til åpninger, og uniformene blandes.
6. Kompiler alle passene ved lasting med renderer.compileAsync, så første frame ikke hakker.
7. Lag testscenene: grått kort under nøytralt lys, et svakt varmt rom, en himmelgradient, og en gang gjennom en dør. Kjør akseptkriteriene under Tonekurve.

**Fallgruver i Three.js**

- UnrealBloomPass klemmer blur-sampler til kantpikselen. Lyse ting kan blinke når de krysser skjermkanten. Patch blur-shaderen eller skriv egen bloom.
- Store uniform-arrays lastes opp på nytt ved hvert draw-kall. Legg armaturdata i en float DataTexture.
- onBeforeCompile-patcher brekker når Three endrer shader-chunks. Sjekk at ankerteksten finnes ved oppstart og kast en feil hvis ikke, så feilen ikke blir stille.
- Hold oversikt over teksturenheter per materiale (vanligvis 16). Skyggekart teller med.

## Bildekjeden

Alt tegnes og lyses i lineær HDR, og først det siste passet gjør bildet om til 8-bit. Rekkefølgen er like viktig som hvert enkelt pass.

*Diagram: Bildet bygges i HDR og tones til skjerm helt til slutt (bildekjeden · 8 pass fra skygger til skjerm)*

Rekkefølgen på passene, fra skygger til skjerm\
Skyggekart · 9 lamper i ett atlas · sol: to kart\
Scene i HDR · half-float, MSAA · dybde-prepass først\
Normal + dybde · til AO, tåke og TAA · bevegelige ting merkes\
Temporal GTAO · halv oppløsning · samlet over frames\
Atmosfære · multi-bounce AO · tåke per sone · solstråler i ¼ oppl.\
TAA · Halton-jitter · historikk i HDR · variansboks i YCoCg\
Bloom · terskel rundt 0,85 · lav styrke · null utenfor bildet\
Film · tonekurve + S-kurve · grading per sone · korn, vignett, dither\
8-bit til skjerm

AO, tåke og solstråler legges på før TAA, så støyen deres glattes ut over tid. Bloom og tonekurve kommer etter TAA, så historikken holdes i HDR.

- Bare scenepasset bruker MSAA. Fullskjermpassene skriver samme verdi til alle sampler og trenger det ikke.
- Normal- og dybdepasset brukes av AO, tåke, solstråler og TAA. Det bærer også masken for ting som beveger seg selv.
- Tonekurve, grading, fringing, vignett, korn og dithering slås sammen til ett pass, så en full kopi av bildet spares.

## Tonekurve, grading og eksponering

Alt lys regnes lineært i HDR. Tonekurven og eksponeringen per sone er det enkelttiltaket som flytter looken mest.

**Tonekurve**

- Bruk en filmisk kurve med ACES-lignende tå i de mørke partiene og AgX-lignende logaritmisk skulder i høylysene. Bland dem etter luminans, cirka fra 8 % til 35 % av full skala.
- Hvorfor blandingen: en ren AgX-kurve knuser de svake kanalene i svake, varme rom, så de blir oransjerøde. ACES-tåen holder fargen der.
- Alternativ for soner med sterke farger: en fargebevarende kurve. Kurven brukes på luminansen, og fargen skaleres med den. Bare når en kanal går over 1, trekkes fargen mot sin egen gråtone. Da beholder en farget vegg kontrast og metning.
- Legg en mild S-kurve oppå (bland rundt 40 % mot en smoothstep-kurve). Det gir dypere mørke og renere høylys.

**Bloom**

- Terskel på luminans før tonekurven, rundt 0,85. Lav styrke, bred radius.
- Blur-sampler utenfor bildet skal bidra med null, ikke med kantpikselen. Ellers blinker lyse ting når de krysser skjermkanten.

**Filmfinish (i samme pass som tonekurven)**

- Vignett, svak kromatisk fringing mot kantene, og filmkorn rundt 3–4 % amplitude.
- Kornet lages med en hash uten sinus. En fract(sin(…))-hash ved store pikselkoordinater gir et synlig gittermønster på noen GPU-er.
- Triangulær dithering før 8-bits utdata, så himmelgradienter ikke får bånd.

**Stemning per sone**

- Hver sone har eksponering (i stopp), tåke, bloomstyrke, metning, tint og tonekurve.
- Verdiene blandes etter hvor spilleren står. Nær en åpning øker nabosonens andel gradvis til halvparten i selve åpningen. Det føles som at øynene tilpasser seg, og ingenting «popper» i en dør.
- Tint og metning holdes små. Reglene om fargevask gjelder.

**Akseptkriterier**

- En grå flate under nøytralt lys forblir nøytral grå.
- Et svakt, varmt rom beholder fargetonen sin og blir ikke oransjerødt.
- Ingen synlige bånd i himmel eller i myke gradienter.
- Ingen hopp i lysstyrke når du går gjennom en dør.

## Direkte lys og skygger

Et lite, fast antall skyggekastende lys som følger spilleren, gir rike lys overalt uten at kostnaden vokser med verdenen.

**Delt lampepool**

- Et fast antall skyggekastende spotlys (dreamcore bruker ni) deles av alle armaturer i nivået.
- Hver frame rangeres armaturene etter hvor viktige de er der spilleren er, og der spilleren snart vil være (et punkt litt foran i bevegelsesretningen). Rom bak en dør som er i ferd med å åpnes, teller som om døren alt var åpen.
- Et lys som skal flyttes, tones ut (cirka 1 s), flyttes og tones inn igjen. Ingen synlige hopp.
- Flere armaturer koster da nesten ingenting. Verdenen kan vokse uten flere lys.

**Armaturer med form**

- Hver armatur har posisjon (punkt eller linje), farge, styrke og en lobe: retning, kjeglevinkel, hvor bratt lyset faller mot kanten, og en andel som lyser i alle retninger.
- Eksempler: en skål som peker opp sender nesten alt oppover og bare litt gjennom skålen. En trinnlampe lyser ned og ut, ingenting over horisonten. En lykt lyser rundt seg.
- Opptil rundt 40 armaturer per sone, med data i en float-tekstur i stedet for uniform-arrays. Store uniform-arrays lastes opp på nytt for hvert draw kall i mange motorer.
- Hver armatur har en rekkevidde: der lyset faller under en terskel (relativt til sonens eksponering), tones den ut og hoppes over. Ingen synlig kant.
- Små bakte skyggekart per armatur (oktaedriske avstandskart på rundt 128 texler) for de som ikke har et delt skyggelys.

**Falloff med kildestørrelse**

- Bruk 1 / (d² + r²) med r rundt 0,2 m i stedet for 1 / d². En vegg rett ved lampeglasset blir lys og lesbar, ikke en utbrent flekk.
- Farge per armaturtype fra en fast tabell (svartlegemefarger ved 2600–2850 K for et øye tilpasset rundt 4000 K). Samme type har alltid samme farge.

**Skygger for lamper**

- Hver lampe får fem skyggevisninger i kube-stil (forover og fire halve sidevisninger) i én felles atlas-tekstur. Én teksturenhet for alle lampene.
- Oppløsning rundt 768 texler per 90 grader, med et vaktbånd på noen texler ved hver søm så filteret aldri leser nabocellen. Ett bredt kart på 166 grader ga synlige tagger.
- Filtrering: 16 bilineære sammenligninger over et område på 8 × 8 texler, vektet som en boks. Boksvekter fjerner trappetrinn bedre enn Gaussvekter.
- Statiske kasteres dybde caches. Bare bevegelige ting (dører, baller) tegnes på nytt, og bare i det området de dekker.

**Skygger for solen**

- To kart: et nærkart med cirka 4 mm per texel rundt føttene, tonet over i et grovere kart for resten.
- Filter: 6 × 6 rå oppslag vektet som en boks på 5 texler. Kanten blir ren og fortsatt skarp.
- Alt utenfor skyggekartets område regnes som i skygge. Da blir alle innendørsrom mørke for solen gratis, og kartet trenger bare dekke det rommet solen skinner inn i.

**Ingen depth bias**

- Skyggekasterne tegner baksidene sine (front-face culling i skyggepasset). En opplyst flate ligger da en veggtykkelse foran sin egen skygge og trenger ingen bias.
- Bias lar lys snike seg forbi enden av en vegg og inn i hjørnet som en lys stripe. Normal-offset holdes lite (rundt 5 mm).
- Krav: geometri som kaster skygge, må være lukket og ha tykkelse.

**Akseptkriterier**

- En oppoverrettet vegglampe lyser veggen over seg minst tre ganger så sterkt som veggen under.
- Ingen lysstriper i hjørner eller ved foten av vegger.
- Ingen trappetrinn i skyggekanter på 3 m avstand.
- Ingen synlige hopp når lys flyttes mellom armaturer.

## Indirekte lys, AO og refleksjoner

Det meste av et troverdig interiør er lyst opp av lys som spretter. Det må likevel ikke fylle rommet jevnt, for da blir bildet grått og lampene mister nærvær.

**Probe per sone**

- Hver sone har en kubekart-probe (half-float) tatt fra et punkt midt i sonen ved lasting, filtrert for diffust og blankt lys (PMREM eller tilsvarende).
- Refleksjonene box-projiseres på sonens boks, så de ligger riktig i rommet i stedet for å flyte uendelig langt unna.
- Proben tas først etter at himmel og lys er ferdige. Ellers får skyggepartier feil farge.

**Rutenett for omgivelseslys**

- Et rutenett med celler på 0,5 m innendørs (1 m utendørs). Hver celle lagrer lyset som kommer inn fra seks retninger.
- Det modulerer probens diffuse lys: hjørner, under bord og i nisjer blir mørkere, og flater tar farge fra nære vegger. Refleksjonene påvirkes ikke.
- Bakes ved lasting i bakgrunnstråder (Web Workers, jobbsystem eller tilsvarende) og er deterministisk: samme rutenett hver gang.
- Full variant (valgfri per sone): lys fra lamper, armaturer, selvlysende flater, sol og himmel gjennom åpninger, sprettet rundt 8 ganger, i full farge. Lys som går gjennom en vannflate dempes kraftig, så et basseng ikke farger hele rommet.
- Advarsel fra dreamcore: full, fysisk riktig retur tapte en blind A/B. Bildet ble disig og lampene mistet nærvær. Gjør det per sone, og bare der det vinner.

**Ambient occlusion**

- GTAO i halv oppløsning med få sampler, og et mønster som roterer hver frame (interleaved gradient noise pluss en R2-sekvens).
- Resultatet akkumuleres over frames: forrige frames AO reprojiseres med dybde og begge frames kameraer, og tas bare der dybden stemmer. Bevegelige ting får da ikke spor.
- Multi-bounce farget AO (Jimenez 2016): AO-en løftes og farges etter flatens albedo. Lyse flater mister mindre lys, mørke sprekker forblir mørke.
- AO skal helst bare dempe indirekte lys, ikke direkte lys.

**Akseptkriterier**

- Hjørner og overganger mellom vegg og gulv er gradvis mørkere, uten svarte bånd.
- Baksiden av en søyle er svak, ikke svart.
- Ingen grå dis mellom lamper. Mørke rom er fortsatt mørke.
- Ingen AO-spor bak dører som beveger seg.

## Atmosfære: tåke og solstråler

Tåke og solstråler legges på i ett fullskjermspass etter scenen, mens bildet fortsatt er HDR, og før TAA.

**Tåke per sone**

- Eksponentiell avstandståke: farge og tetthet per sone, avstanden begrenset til rundt 60 m.
- I en døråpning beregnes bildet under hver sones tåke for seg og blandes etter sonens andel. Bland i et rom som ligner øyets (for eksempel opphøyd i 0,7 og tilbake). Ellers lyser de første prosentene av et lyst rom opp hele den mørke åpningen.
- Tett, mørk tåke skal løftes som et slør, aldri bli grå.

**Volumetriske solstråler**

- Raymarch fra kameraet til overflaten i kvart oppløsning: 32 steg, maks 60 m. Hvert steg slår opp i solens skyggekart.
- Startpunktet jitteres per piksel og per frame (interleaved gradient noise). TAA glatter ut støyen.
- Styrke = andel opplyste steg × lengde × (en liten grunnverdi + et foroverspredningsledd mot solen, for eksempel cos^6 av vinkelen).
- Valgfritt: støv i lange, myke striper langs solretningen (støy i et plan vinkelrett på solen), aldri som klumper.
- Oppskalering: bilateral over 3 × 3 kvart-texler, vektet med forskjell i dybde og en teltvekt som går til null ved 1,5 texler. En Gaussvekt kuttet der gir trappetrinn.
- Strålene legges til med en varm farge (rundt 1, 0,93, 0,8), og bare i soner som har dem.

**Akseptkriterier**

- Ingen blokkmønster eller trappetrinn langs kanter på strålene.
- Ingen stråler foran himmelen de kommer fra.
- Tåken er jevn gjennom en døråpning.

## Materialsystem

To ting gjør at flatene ikke ser data-genererte ut: én felles materialshader som legger på skitt, slitasje og variasjon i alle skalaer, og teksturer der relieffet er modellert i ekte millimeter.

**Delt materialshader (fase 3)**

Alle standardmaterialer bruker én shader med disse leddene, styrt per materiale:

- **Mikrodetalj:** en felles normal- og roughness-tekstur som gjentas hver 10. cm på alle materialer.
- **Makrovariasjon:** et støyfelt i verdensrom, samplet i flere skalaer fra noen meter ned til centimeter, endrer albedo og glans svakt. Gjentatte fliser og vegger ser ikke like ut.
- **Skitt og håndtering:** de lave delene av det samme feltet mørkner albedo og omgivelseslys litt (rundt 18 %).
- **Smuss fra geometrien:** mørkere der vegg møter gulv (høyde over gulv), støv på oversider (normal opp).
- **Kantslitasje:** litt lysere på avrundede, konvekse kanter.
- **Bryt gjentakelsen:** for isotrope teksturer, roter eller forskyv oppslagene per flis i et grovt rutenett.
- **Sheen** for tekstiler (lys i streifvinkel) og **back** for tynne flater som blader.
- **UV i meter:** geometrien box-projiseres, eller teksturen samples triplanart i verdensrom. Skala blir lik over hele nivået.

**Prosedyrale teksturer bakt på GPU (fase 7)**

- Hvert tekstursett er en funksjon som for et punkt i \[0,1)² skriver lineær albedo, høyde i millimeter, roughness, metalness og hvor mye materialets farge skal tone texelen.
- Settet dekker et fast antall meter og må være sømløst: alle støyperioder går opp i settets størrelse.
- Ved lasting bakes funksjonen til to teksturer: albedo (sRGB, mørknet i forsenkninger ut fra høyden) og normal + roughness + metalness (lineær). Bare sett som faktisk brukes, bakes.
- Normalene beregnes fra høyden i riktig skala med en 5 × 5 derivert av en Gauss, ikke en 3 × 3 Sobel. En fuge eller et trinn på én texel gir da en myk normal, ikke en topp som aliaser.
- Bygg et lite bibliotek av byggeklosser: verdi-, gradient- og cellestøy, fBm, fliser og murverk med forskjøvet forband, fuger med avrundet skulder, farge, glans og helning per flis, variasjon i tre skalaer samtidig, årer, sprekker, riper, groper, avslag på hjørner og flekker med tidevannskant.
- Typisk størrelse er 1024 texler. En texel finere enn kameraet kan løse opp, koster minne og viser ingenting.
- Organiser i familier (keramikk og stein, puss og mineral, mark, tekstil, metall, plast og glass, tre, lys). Materialer som deler sett, er i samme familie.

**Teksturbudsjett**

- Sett en hard grense for teksturenheter per materiale og hold de delte skyggekartene alltid bundet. Dreamcore holder seg innenfor 16: tre skyggekart, og 13 til materialet.

**Akseptkriterier**

- Ingen to naboflis er like. En lang vegg viser ingen synlig gjentakelse på 10 m.
- Fuger og relieff kaster riktig lys i streifvinkel, uten doble linjer.
- Et materiale holder på armlengdes avstand og på tvers av rommet.

## Anti-aliasing og stabilitet

Et rolig bilde som ikke flimrer, er en stor del av det som oppleves som AAA. Det krever fire ting som virker sammen.

**TAA**

- Forskyv kameraets projeksjon med et subpikselsteg fra en Halton(2, 3)-sekvens (16 steg) for hele framen: scene, AO, refleksjoner og himmel bruker samme projeksjon.
- Bland framen inn i en historikk etter atmosfærepasset (fortsatt HDR) og før bloom og tonekurve.
- Hent historikken der punktet var forrige frame (dybde og begge frames kameraer), filtrert med Catmull-Rom. Bilineær filtrering gjør bildet mykt.
- Hold historikken innenfor en variansboks i YCoCg av en tonemappet verdi over 3 × 3 naboer. Der historikkens dybde stemmer (samme flate, i ro), gjøres boksen bredere, så tynne linjer blir stående i stedet for å flimre.
- Har motoren ingen bevegelsesvektorer: marker det som beveger seg selv (dører, baller, vann, svaiende gress) i en maske. Der er boksen smal og den nye framen veier rundt 3/4. Da får de ikke spor.
- Nullstill ved teleport, oppløsnings- eller kvalitetsendring og hopp på over rundt 2 m mellom frames. Rebaser ved overgang gjennom en portal.
- Mens TAA er på, kan teksturoppslag få en litt negativ mip-bias, siden jitteren samler sampler.

**Spekulær anti-aliasing**

- Geometrisk (Kaplanyan 2016 / Tokuyoshi 2019): utvid GGX alpha² med pikselens spredning i geometrisk normal, 0,5 × (|dN/dx|² + |dN/dy|²) med varians rundt 0,25, begrenset til 1. Avrundede kanter smalere enn en piksel får da et bredere, svakere høylys i stedet for å gnistre.
- Toksvig-mips for normal- og roughness-kartet: lag mip-nivåene selv. Normal og metalness er snittet av de fire under, og roughness økes med variansen i de fire normalene. Fuger og ujevne blanke flater gir da bredere høylys på avstand i stedet for flimmer.

**Moiré og rutenett**

- Hvert materiale oppgir sitt fineste mønster i meter. Når pikselens fotavtrykk nærmer seg det, biases oppslaget mot en grovere mip, så mønsteret tones til sitt snitt.
- Fliser og fuger oppgir rutenettets avstand. Fra rundt 5 piksler per celle ned til 3 tones rutenettet til sin jevne tone. Et rutenett vist med 2–3 piksler per celle danner et grovere, krypende mønster.

**Modelleringsregel**

- Ikke modeller opplyste flater som er bare et par millimeter dype (en kant under en list, en dørs underkant). De tegnes som stiplete lyse linjer på avstand. La deler gå inn i naboen.

**Akseptkriterier**

- Tynne lyse kanter er jevne linjer, ikke stiplet.
- Flisgulv kryper ikke når kameraet beveger seg.
- Ingen spor bak dører, baller eller bølger. Vurder i bevegelse, ikke på stillbilder.

## Vann

Vannet er ett felles system som aldri tunes per scene: bygg rommet, materialene og lyset godt, og la vannets utseende følge av det.

**Overflate**

- Hvert basseng har en bølgeligning simulert på GPU-en i et høydefelt. Spillerens bein og landinger forstyrrer den, og flytende ting reagerer på den.
- Krusninger fra vind skal ha bred spredning i bølgelengde. Noen få sinusbølger av lik lengde lagt sammen gir et eggekartong-mønster.
- Vind i kast gjør at feil kommer og går. Se på vannet i flere øyeblikk før det godkjennes.

**Refleksjon og refraksjon**

- Lag to bilder per frame med et kamera som har bredere synsfelt enn skjermen: rommet speilet i vannflaten, og alt under vannflaten med dybde. Det bredere feltet trengs fordi bøyde stråler ved skjermkanten lander utenfor skjermen.
- Oppløsning: omtrent én texel per skjermpiksel, så speilbildet er like skarpt som det direkte bildet. Tegn bare den delen vannet på skjermen kan sample (scissor).
- Alle bassenger på samme høyde kan dele ett speil- og undervannsbilde.
- Refleksjon og refraksjon beregnes ved den simulerte normalen. Fresnel bestemmer blandingen.

**Strålefanging under vann**

- Den brutte strålen (Snells lov) marsjeres gjennom et høydekart av bassenget: gulvhøyder og vegger samplet hver 5. cm. Trinn, søyler og pilarer blir med, uavhengig av hvor kameraet står.
- Fargen der strålen treffer, tas fra undervannsbildet når punktet er synlig der, ellers fra et dypere bilde, og ellers fra en plantegning av bunnen sett ovenfra, laget én gang.
- Ikke trace mot undervannsbildets dybde alene. Det gir striper langs bassengkanter.

**Lys i vannet**

- Absorpsjon per meter og tilbakespredning (backscatter), begrenset til bb / (a + bb) i dypt vann.
- Kaustikk fra den simulerte overflaten på bunn og vegger.
- Der vannet er tynt mot et trinn eller en vegg, tones det ut, så strandlinjen blir myk.
- Lys som passerer vannflaten oppover, dempes kraftig i bakingen av indirekte lys, så et basseng ikke farger rommet.

**Akseptkriterier**

- Ingen striper langs bassengkanter. Trinn og søyler under vann ser riktige ut fra langt unna.
- Speilbildet er like skarpt som det direkte bildet.
- Myk strandlinje, ingen hard kant.

## Himmel og skyer

Skyene raymarches én gang ved lasting inn i et panorama, og koster deretter bare ett teksturoppslag per piksel.

**Bakte volumetriske skyer**

- Et panorama i half-float med mips (dreamcore: 4096 × 1024, rundt 43 MB): asimut bortover, elevasjon 0–90 grader oppover, premultiplisert farge og dekning.
- Skylaget starter rundt 1,5 km med hauger opptil rundt 3 km. Høyden styres av et dekningsfelt i tre størrelser: store hauger, flere middels, små langt unna, og brede, klare mellomrom.
- Dekningen synker og høyden øker, så bare de tette kjernene når høyt (avrundede topper) og alle hauger starter på samme høyde (flat bunn).
- Toppene spises av lagdelt støy og et celleledd, som gir blomkålkanter.
- Hvert steg lyses med en kort marsj mot solen (lyse sider, grå bunner), en foroverspredningsfase (sølvkanter nær solen), og himmellys etter høyde. Deretter dis etter avstand.
- Ingen haug står i solens linje, så solskiven er fri.
- Startpunktet jitteres per texel med interleaved gradient noise, og 3 × 3-snittet brukes. Ellers vises jitteren som et vevd mønster når man zoomer.
- Bak i strimler, én kort GPU-jobb hver, og kompiler shaderen ved lasting. Ellers fryser spillet første gang et rom med himmel vises.
- Skyene driver ved at panoramaet roteres sakte rundt loddlinjen.

**Himmel og fjernt vann**

- Én himmelfunksjon (gradient fra horisont til senit, sol- eller måneskive med glød, stjerner, skypanorama) brukes både til himmelen og til speilingen i stille, fjernt vann, så de møtes uten søm.
- Himmelen skriver ingen dybde og tegnes sist av de ugjennomsiktige flatene. Da forkaster dybdetesten innendørspiksler før himmel og skyer beregnes.
- Dagslys sett fra et mørkt rom kan få egen forsterkning og bleknes mot en ren, lys blåtone, som øyet ser det.

**Akseptkriterier**

- Ingen søm der panoramaet går rundt, og ingen mørk linje ved horisonten.
- Skyene har lyse sider, grå bunner og sølvkanter mot solen.
- Ingen frys første gang himmelen vises.

## Ytelse og budsjetter

Regelen er å aldri bytte bort synlig kvalitet for fart, men å finne sløsing. Dreamcore holder seg på rundt 2–9 ms GPU per frame i 1920 × 1080 med alt dette på.

**Tegn mindre**

- **Dybde-prepass av rommets skall:** én draw med bare posisjoner for de store, ugjennomsiktige flatene i rommet spilleren står i (flater over rundt 65 mm). Hver piksel skygges da bare én gang. Ga 25–40 % raskere tegning i de tyngste rommene. Bruk nøyaktig samme triangler og en liten polygon-offset, så dybden stemmer med fargepasset.
- **Okklusjon mot vegger:** bare ekte, ugjennomsiktige veggspenn kaster en skjulekjegle. Kollisjonsformer er ofte større (vinduer, nisjer) og ville skjult ting man ser.
- **Rom gjennom portaler:** det som ses gjennom en åpning, tegnes inn i de samme bufferne med stencil og scissor til åpningens rektangel, rekursivt med en dybdegrense. AO, tåke, bloom og grading behandler da begge sider som ett bilde.
- **Del opp store materialer:** cull områder av et stort meshs trianglestrøm uten å lage flere mesher eller bytte materiale.

**Smarte formater**

- Half-float for HDR-mål. Bare scenepasset multisamples. Fullskjermpassene trenger hverken MSAA eller dybdebuffer.
- Én MSAA-resolve per frame, ikke én per pass.
- AO og solstråler i halv og kvart oppløsning, oppskalert med dybdebevisste filtre.
- Data i teksturer fremfor store uniform-arrays.

**Ingen hakking**

- Kompiler alle shaderprogrammer ved lasting, parallelt (asynkront der API-et har det), også varianter for spesialpass som normal/dybde.
- Tunge bakinger (omgivelseslys, terreng) i bakgrunnstråder.
- La GPU-buffere for rom langt unna gå «kalde» og last dem inn igjen på forespørsel. Behold dataene i minnet.

**Kvalitetsnivåer**

| Nivå | Renderskala | MSAA | AO-oppløsning |
| --- | --- | --- | --- |
| Lav | 0,6 | 2× | 0,5 |
| Middels | 0,85 | 2× | 0,5 |
| Høy | 1,0 | 4× | 1,0 |

## Testing og akseptkriterier

En endring som ikke er sett på, er ikke ferdig. Det som kan måles, måles av et skript. Det som må vurderes, vurderes på bilder.

**Verktøy å bygge først**

- [ ] **Faste kamerastillinger:** en fil med posisjon, retning og sone for 20–50 visninger, og et skript som tar alle bildene i én kjøring med fast tid og fast tilfeldig frø.
- [ ] **Bildesammenligning:** gjennomsnittlig pikselforskjell per visning før og etter, med side-ved-side-bilder bare for de største forskjellene.
- [ ] **Kontaktark:** alle visningene på én side med navn, for raske helhetsvurderinger.
- [ ] **GPU-tid per visning:** median av rundt 60–80 frames i fast oppløsning.
- [ ] **Hopp til punkt:** en tast som kopierer posisjon og retning, så en feil kan gjenskapes nøyaktig.
- [ ] **Bevegelsestest:** korte serier med påfølgende frames for å måle flimmer og spor. Stillbilder avslører ikke TAA-feil.
- [ ] **Lyslab:** et testrom der hver armaturtype fotograferes og lyset måles (for eksempel forholdet mellom vegg over og vegg under en lampe).

**Fremgangsmåte**

1. Ta «før»-bildene.
2. Gjør endringen og kjør akseptkriteriene for den fasen.
3. Ta «etter»-bildene og sammenlign.
4. For endringer som påvirker hele looken: blind A/B. Vurdereren får bare reglene under Kunstnerisk retning og bildene, ikke koden eller begrunnelsen.
5. Behold endringen bare hvis den vinner. Hvis ikke, noter hvorfor.

**Når et bilde vurderes**

- Kan jeg peke på kilden til hvert lyst område, og passer formen til kilden?
- Beholder materialene egen farge og tekstur i lys og skygge?
- Er det mørkeste i bildet mørkt av en grunn?
- Leses arkitekturen (flater, kurver, dybde) av lyset alene?

## Referanser

Dette er kildene implementasjonen skal bygge på. Dreamcore er bare brukt som inspirasjon for hvilke teknikker som gir looken.

| Teknikk | Kilde | Brukes i |
| --- | --- | --- |
| GTAO og multi-bounce AO | [Jimenez mfl., Practical Realtime Strategies for Accurate Indirect Occlusion](https://research.activision.com/publications/archives/practical-real-time-strategies-for-accurate-indirect-occlusion) | AO |
| GTAO, åpen implementasjon (MIT) | [XeGTAO (Intel)](https://github.com/GameTechDev/XeGTAO) | AO |
| TAA | [Karis, High-Quality Temporal Supersampling (SIGGRAPH 2014)](https://advances.realtimerendering.com/s2014/index.html) | Anti-aliasing |
| Variansklipping i TAA | [Salvi, An Excursion in Temporal Supersampling (GDC 2016)](https://developer.download.nvidia.com/gameworks/events/GDC2016/msalvi_temporal_supersampling.pdf) | Anti-aliasing |
| Geometrisk spekulær AA | [Kaplanyan, Stable Specular Highlights (GDC 2016)](https://developer.download.nvidia.com/gameworks/events/GDC2016/akaplanyan_specular_aa.pdf) | Anti-aliasing |
| Geometrisk spekulær AA, videreført | [Tokuyoshi og Kaplanyan, Stable Geometric Specular Antialiasing (JCGT 2021)](https://www.jcgt.org/published/0010/02/02/paper-lowres.pdf) | Anti-aliasing |
| Toksvig-mips | [Toksvig, Mipmapping Normal Maps](https://developer.download.nvidia.com/whitepapers/2006/Mipmapping_Normal_Maps.pdf) | Materialer |
| Box-projiserte refleksjoner | [Lagarde, Image-based Lighting approaches and parallax-corrected cubemap](https://seblagarde.wordpress.com/2012/09/29/image-based-lighting-approaches-and-parallax-corrected-cubemap/) | Indirekte lys |
| AgX-tonekurve | [darktable: AgX](https://docs.darktable.org/usermanual/development/en/module-reference/processing-modules/agx/) | Tonekurve |
| Volumetriske skyer | [Schneider og Vos, The Real-time Volumetric Cloudscapes of Horizon Zero Dawn](https://www.advances.realtimerendering.com/s2015/The%20Real-time%20Volumetric%20Cloudscapes%20of%20Horizon%20-%20Zero%20Dawn%20-%20ARTR.pdf) | Himmel |
| Høydefelt-vann og kaustikk | [Wallace, Rendering Realtime Caustics in WebGL](https://medium.com/@evanwallace/rendering-realtime-caustics-in-webgl-2a99a29a0b2c) | Vann |
| Inspirasjon (ingen kode gjenbrukes) | [dreamcore](https://dan-k391.github.io/dreamcore/) | Hele planen |

ACES-tilpasningen, Halton-sekvensen, R2-sekvensen og interleaved gradient noise er kjente, publiserte metoder som ikke er slått opp her. Finn originalkildene før de implementeres.

Three.js-kilder: [Post-Processing with WebGPURenderer](https://threejs.org/manual/en/webgpu-postprocessing) (manualen) og [Migration Guide](https://github.com/mrdoob/three.js/wiki/Migration-Guide) for endringer mellom versjoner.
