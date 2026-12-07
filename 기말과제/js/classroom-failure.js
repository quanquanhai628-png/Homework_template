const props=[
  {id:'lectern-book',x:.314,y:.547,angle:-18,points:[[410,575],[418,546],[441,539],[466,542],[482,546],[501,540],[530,543],[552,573]]},
  {id:'yellow-daisies',x:.407,y:.623,angle:23,points:[[561,653],[561,634],[571,622],[575,607],[584,595],[590,581],[606,582],[617,590],[627,577],[643,585],[649,596],[665,599],[677,615],[688,620],[690,638],[673,643],[674,658],[662,675],[644,683],[607,682],[589,672],[582,655]]},
  {id:'globe',x:.823,y:.26,angle:16,points:[[1251,198],[1267,194],[1279,205],[1302,216],[1316,236],[1322,266],[1317,290],[1292,316],[1293,324],[1300,328],[1297,336],[1234,338],[1225,330],[1233,321],[1246,317],[1230,297],[1220,270],[1222,239],[1234,217]]},
  {id:'armillary',x:.896,y:.266,angle:-26,points:[[1368,206],[1384,208],[1387,225],[1417,234],[1430,250],[1438,273],[1436,293],[1418,309],[1402,311],[1405,324],[1419,330],[1419,338],[1354,338],[1353,329],[1370,322],[1371,312],[1350,307],[1336,289],[1335,270],[1341,249],[1356,233],[1368,226]]},
  {id:'sailboat',x:.836,y:.379,angle:20,points:[[1242,402],[1270,399],[1281,354],[1291,340],[1294,396],[1319,365],[1328,400],[1337,404],[1320,422],[1305,432],[1271,432],[1254,422]]},
  {id:'desk-lamp',x:.848,y:.593,angle:-14,points:[[1250,666],[1253,648],[1265,636],[1266,580],[1275,552],[1293,540],[1318,542],[1335,556],[1362,565],[1376,596],[1377,605],[1365,610],[1355,608],[1346,614],[1335,613],[1328,608],[1318,613],[1308,608],[1296,609],[1284,598],[1288,578],[1294,562],[1283,569],[1277,589],[1277,634],[1295,642],[1300,655],[1293,668]]},
  {id:'desk-book',x:.895,y:.632,angle:12,points:[[1312,659],[1326,637],[1348,630],[1371,634],[1380,635],[1404,629],[1423,634],[1439,661],[1381,668]]},
  {id:'desk-stack',x:.701,y:.608,angle:-22,points:[[1025,645],[1025,624],[1045,619],[1045,597],[1084,587],[1125,597],[1122,625],[1129,636],[1120,650],[1072,651]]}
];
export function failurePlan(attempt){
  const step=Math.max(1,Math.min(3,Math.trunc(attempt)||1));
  return{step,crouch:step>=2,drops:step===1?props.slice(0,2):step===3?props:[]};
}
export function createClassroomFailure(host){
  const stage=host.querySelector?.('.room-stage');
  if(typeof stage?.append!=='function')return{play(){},reset(){}};
  const layer=document.createElement('div');layer.className='failure-room-layer';layer.hidden=true;layer.setAttribute('aria-hidden','true');
  const clean=document.createElement('img');clean.src='./assets/classroom-empty-props-v23.png';clean.alt='';layer.append(clean);
  const nodes=new Map();
  for(const prop of props){
    const node=document.createElement('span');node.className='failure-prop';node.dataset.prop=prop.id;
    node.style.transformOrigin=`${prop.x*100}% ${prop.y*100}%`;
    node.style.setProperty('--drop-angle',prop.angle+'deg');
    const cutout=document.createElement('i');cutout.style.clipPath='polygon('+prop.points.map(([x,y])=>(x/1536*100).toFixed(3)+'% '+(y/1024*100).toFixed(3)+'%').join(',')+')';node.append(cutout);nodes.set(prop.id,node);layer.append(node);
  }
  stage.append(layer);
  const owner=stage.querySelector('.player');
  function reset(){layer.hidden=true;delete stage.dataset.failureStep;owner?.classList.remove('is-crouching');for(const node of nodes.values()){node.classList.remove('is-falling');node.style.removeProperty('--drop-delay');}}
  function play(attempt){
    reset();const plan=failurePlan(attempt);stage.dataset.failureStep=String(plan.step);owner?.classList.toggle('is-crouching',plan.crouch);
    if(!plan.drops.length)return;
    layer.hidden=false;void layer.offsetWidth;
    plan.drops.forEach((prop,i)=>{const node=nodes.get(prop.id);node.style.setProperty('--drop-distance',Math.max(0,(.85-prop.y)*stage.clientHeight)+'px');node.style.setProperty('--drop-delay',(i*(plan.step===3?.24:.12))+'s');node.classList.add('is-falling');});
  }
  return{play,reset};
}
