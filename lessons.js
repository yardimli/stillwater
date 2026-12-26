// Compositions use the same 320-unit coordinates as the sample analysis.
// Each cue pairs its instruction with a gesture or a detail location.
function landscapeLesson(scene,stage,draw,color){
 const sea=scene===1
 const steps=[],anchors=[]
 const random=randomSource(301+scene)
 function cue(phase,title,description,apply){
  const id=steps.length
  steps.push([title,description])
  if(stage!==phase)return
  function line(x,y,a,b,r,c,bend=0){
   draw(id,x,y,a,b,r,c,bend,phase)
  }
  function wash(top,bottom,c,d){
   for(let j=0;j<6;j++){
    const y=top+(bottom-top)*(j+.5)/6
    const pigment=c.map((v,k)=>Math.round(v+(d[k]-v)*j/5))
    line(j%2?320:0,y-3,j%2?0:320,y+3,(bottom-top)/7,pigment,random()*9-4)
   }
  }
  function cluster(x,y,w,h,n,c){
   const cloud=phase===0
   const lean=(random()-.5)*w*.8
   for(let i=0;i<n;i++){
    const offset=(i%2?1:-1)*i/n
    const a=x+offset*w,b=y-h*Math.sqrt(1-offset*offset)
    const tone=color(a,y).map((v,k)=>Math.round(.55*c[k]+.45*v))
    if(cloud){
     const reach=w*(.67+random()*.4),v=y+h*offset*.77
     const shift=(random()-.5)*w*.85
     draw(id,x-reach+shift,v+random()*9,x+reach+shift,v-random()*6,
      6+random()*3,tone,-h*(.08+random()*.49),phase,'mist')
    }else{
     if(i<n*.52){
      const level=y+h*(random()-.43)
      draw(id,x-w*(.6+random()*.45),level+7,x+w*.89,level-3,8,tone,
       -h*(.24+random()*.46),phase,'mist')
     }else{
      const top=a+lean,base=x+random()*w*.6-w*.3
      const tip=b+random()*h*.67
      draw(id,top,tip,base,y+h*(.47+random()*.4),5+random()*4,tone,
       -offset*w*.25,phase,'bough')
     }
    }
   }
  }
  apply(line,cluster,wash)
 }
 function detail(x,y,title,description){
  anchors.push({x,y,id:steps.length})
  steps.push([title,description])
 }
 if(sea){
  cue(0,'Cool sky','Cross the upper canvas with blue. Ease into lavender as you approach the horizon.',(line,dab,wash)=>{
   wash(0,196,[99,142,213],[203,203,245])
  })
  cue(0,'Open sea','Pull indigo horizontally below the horizon. Lighten the water as it comes toward you.',(line,dab,wash)=>{
   wash(191,320,[53,58,107],[105,123,184])
  })
  cue(0,'Wet sand','Sweep warm mauve in from the lower left. Let the beach widen toward the bottom.',line=>{
   for(let i=0;i<7;i++)line(0,237+12*i,46+i*32,248+i*12,12,[163,119,137],6)
   line(25,237,212,319,13,[174,133,150],13)
   line(43,250,136,296,7,[207,168,177],9)
  })
  cue(0,'Cloud banks','Roll soft cloud shapes in from either side. Leave blue above the future peak.',(line,dab)=>{
   dab(66,81,66,23,11,[202,211,244])
   dab(240,63,60,32,13,[208,203,241])
   dab(265,113,56,28,9,[171,167,218])
  })
  cue(1,'Mountain outline','Start with the high summit. Pull violet down the slopes, stepping out to the lower peaks.',line=>{
   const ridge=[[0,139],[47,121],[79,105],[95,111],[117,88],[127,90],[149,62],[160,59],[174,77],[182,106],[201,117],[222,150],[272,175]]
   for(let j=1;j<ridge.length;j++){
    const [x,y]=ridge[j-1],[a,b]=ridge[j]
    line(x,y,a,b,4,[73,78,155])
   }
   for(let x=7;x<253;x+=11){
    const k=ridge.findIndex(([a])=>a>=x)
    const [a,b]=ridge[k-1],[u,v]=ridge[k]
    const y=b+(v-b)*(x-a)/(u-a)
    line(x,y+6,x+10,167+random()*12,10,color(x,y+19),-4)
   }
  })
  cue(1,'Snow faces','Drag broken white strokes down the right faces. Leave strips of violet between them.',line=>{
   for(const [x,y,a,b] of [[155,61,169,112],[165,79,183,139],[146,77,128,106],[114,93,101,112],[183,114,210,152],[77,108,95,123],[139,120,161,142]]){
    line(x,y,a,b,3.4,[223,226,250],-3)
    line(x-6,y+7,a-9,b,1.8,[176,186,238],2)
   }
  })
  cue(1,'Mountain mist','Brush pale blue across the mountain foot. Keep the sea horizon level below it.',line=>{
   for(let i=0;i<4;i++)line(75+i*15,151+i*9,320,166+i*6,7,[162+i*7,176+i*5,225],3)
   line(92,193,320,193,3,[72,81,153])
  })
  cue(2,'Dark headland','Lay in a dark wedge from the left. Narrow its tip where it meets the sea.',line=>{
   for(let i=0;i<9;i++)line(0,151+i*11,139-i*9,193+i*3,10,color(31,154+i*8),3)
  })
  cue(2,'Curling wave','Lift a green roll out of the blue. Curve a thin light stroke along its crest.',line=>{
   for(const [x,y,w] of [[65,224,84],[207,227,118]]){
    line(x,y+10,x+w,y+7,11,[45,55,99],-8)
    for(let i=0;i<12;i++){
     const t=i/12,a=x+t*w,b=y-10*Math.sin(Math.PI*t)+random()*4
     line(a,b+9,a+9+random()*7,b-3,5,color(a,b),-2)
    }
    for(let i=0;i<8;i++){
     const t=i/8,a=x+t*w,b=y-9*Math.sin(Math.PI*t)-4
     line(a,b+random()*3,a+w/8,b-2+random()*4,1+random()*1.6,[221,235,234],-2)
    }
   }
  })
  cue(2,'Rock and spray','Plant the dark rock under the peak. Flick a fan of spray up from its right edge.',line=>{
   for(let j=0;j<6;j++)line(135+j*9,235,157+j*4,218+j*2,7,[49,42,72])
   for(let j=0;j<10;j++)line(194,233,161+random()*52,174+random()*35,3+random()*3,[210,220,249],-4)
  })
  cue(2,'Edge of the surf','Sweep foam around the beach in shallow curves. Echo the edge with a narrower ribbon.',line=>{
   for(let j=0;j<4;j++)line(43-j*4,242+j*9,225-j*20,282+j*12,3,color(101,264+j*9),9)
  })
  detail(153,95,'Summit ridges','Break the moonlit edge into short angled planes. Keep the deepest creases blue.')
  detail(260,45,'Cloud light','Touch pale lilac along the tops of the clouds on the right.')
  detail(66,115,'Lower peaks','Connect the smaller violet peaks with short snow streaks.')
  detail(248,228,'Wave face','Brighten the translucent green lip. Let the lower face fall into indigo.')
  detail(31,173,'Headland pines','Pick out the jagged tree line against the distant mountain.')
  detail(203,152,'Snow gullies','Carry the light down the right slope and soften it near the mist.')
  detail(62,269,'Sand reflections','Lay pink and cream streaks along the shallow water on the left.')
  detail(28,45,'Framing branches','Follow the dark twigs entering from the upper left. Leave gaps between them.')
  detail(177,218,'White spray','Set the brightest flecks above the dark central rock.')
  detail(287,143,'Far horizon','Separate the thin sea line from the cooler cloud shadows.')
  detail(100,194,'Rocky point','Narrow the dark land into the sea. Leave a small rim of reflected light.')
  detail(269,294,'Blue shallows','Pull the blue foam across the lower right in broken horizontal strokes.')
  detail(131,28,'Blue opening','Shape the sky above the peak with soft blue strokes.')
  detail(114,240,'Small breaker','Trace the short curl between the headland and the rock.')
  detail(156,300,'Retreating foam','Taper the foam into thin pale lines on the wet sand.')
  detail(212,79,'Cloud shadows','Tuck a violet shadow behind the summit so the snow stands out.')
 }else{
  cue(0,'Summer sky','Lay blue across the top, lightening it toward the middle of the canvas.',(line,dab,wash)=>{
   wash(0,161,[53,130,186],[178,214,231])
  })
  cue(0,'Distant valley','Pull a muted violet band under the sky. Let the bottom turn moss green.',(line,dab,wash)=>{
   wash(133,226,[113,105,146],[116,127,69])
  })
  cue(0,'River bed','Sweep turquoise across the lower third. Leave the center bright for reflected sky.',(line,dab,wash)=>{
   wash(212,320,[81,148,178],[107,179,192])
   line(141,214,145,320,24,[161,209,223],-3)
  })
  cue(0,'Rising clouds','Build a tall white cloud on the right. Step down to smaller puffs across the blue.',(line,dab)=>{
   dab(246,58,40,39,14,[250,250,243])
   dab(162,83,40,27,10,[236,246,252])
   dab(64,99,38,19,8,[225,233,237])
  })
  cue(1,'Woodland silhouettes','Group rounded tree crowns along the valley. Vary their height and leave air between them.',(line,dab)=>{
   for(const [x,y] of [[36,143],[90,128],[146,145],[218,123],[281,137]]){
    line(x,188,x+3,y,3,[64,56,63])
    dab(x,y,34,26,8,color(x,y))
   }
  })
  cue(1,'River lip','Sweep a narrow light band across the far bank. Keep the water level at the drop.',line=>{
   line(0,199,320,197,11,[136,135,78])
   line(48,209,222,207,5,[177,206,211])
  })
  cue(1,'Left ledge','Bring a dark shelf in from the left. Break the lower edge where it meets the pool.',line=>{
   for(let j=0;j<6;j++)line(0,219+j*11,97+random()*16,221+j*9,9,color(52,221+j*9),2)
   line(5,229,99,241,12,[54,47,48],-8)
   for(let j=0;j<8;j++)line(8+j*12,231+random()*14,14+j*11,254+random()*20,7,color(18+j*10,252),-3)
  })
  cue(1,'Right cliff','Drop dark rock strokes beside the open channel. Let the cliff reach farther forward on the right.',line=>{
   for(let j=0;j<12;j++)line(179+j*13,211-j,188+j*12,263+random()*17+j*2,11,color(190+j*11,244),3)
  })
  cue(2,'Waterfall','Roll blue water over the lip. Bend the strokes down and slightly right between the rocks.',line=>{
   for(let j=0;j<12;j++)line(91+j*7,211,113+j*7,269+random()*7,5.8,color(111+j*6,239),-5)
   for(let j=0;j<7;j++)line(94+j*11,212,119+j*10,265,1.6,[189,225,234],-6)
  })
  cue(2,'Spray and ripples','Tap pale spray at the foot of the falls. Turn the brush sideways for widening ripples.',(line,dab)=>{
   dab(152,271,37,7,8,[196,224,227])
   for(let j=0;j<9;j++){
    const y=270+j*6
    line(102-j*6+random()*20,y,174+j*3+random()*10,y-2,1+random()*3,color(136,y),random()*3)
   }
  })
  cue(2,'Framing leaves','Tap leafy masses into the corners. Keep an open path through the center of the pool.',(line,dab)=>{
   for(const [x,y] of [[12,39],[296,68],[275,236],[249,273],[299,288],[14,284]])dab(x,y,31,49,12,color(x,y))
  })
  detail(145,239,'Falling ribbons','Separate the blue curtain with narrow pale strands and darker seams.')
  detail(244,49,'High cloud','Round the brightest cloud against the blue opening.')
  detail(55,227,'Sunlit shelf','Pick out moss along the left ledge. Keep the rock below in shadow.')
  detail(212,131,'Tall woodland','Break the tallest crown into leaf groups with a shaded center.')
  detail(42,48,'Left boughs','Let irregular dark branches reach in from the upper left.')
  detail(225,239,'Cliff cracks','Draw cool vertical creases beneath the overhanging right bank.')
  detail(108,119,'Far trees','Separate the middle trees with hazy blue and small touches of green.')
  detail(147,291,'Foaming pool','Pull white flecks out from the spray into the ripples.')
  detail(294,104,'Right boughs','Build the dark frame around the light cloud. Preserve little openings.')
  detail(37,156,'Valley mist','Soften the left hillside with violet and muted green.')
  detail(287,277,'Near shrubs','Cluster yellow-green leaves over the dark corner of the cliff.')
  detail(142,40,'Sky opening','Work blue into the negative space around the smaller clouds.')
  detail(46,291,'Left waterline','Break the edge between the shaded rock and the bright moving water.')
  detail(150,182,'Far shoreline','Touch the narrow pool above the falls with light beneath the trees.')
  detail(286,190,'Overhanging leaves','Bring warm leaves over the cool rock. Leave shadow under each clump.')
  detail(211,304,'Lower ripples','Let the reflection spread sideways between the near banks.')
 }
 return {steps,anchors}
}
