// Keep pixel comparisons, brush rehearsal and WebGL readbacks off the UI thread.
importScripts('lessons.js','planner.js','media.js','brush-model.js','pigment.js','photo.js','objects.js')
const report=status=>postMessage({status})
onmessage=async({data:{image,scene,atlas,assets}})=>{
 try{
  if(atlas){
   const pages=atlas.pages.map(data=>{
    const ctx=sheet(data.width,data.height,true)
    ctx.putImageData(data,0,0)
    return ctx.canvas
   })
   for(const {tile} of atlas.tips)tile.page=pages[tile.page]
   paintMedia=createPaintMedia(atlas.tips)
  }
  let prediction
  if(scene===3){
   report('Separating objects from the background')
   try{
    if(!self.ort)importScripts('vendor/ort.js')
    if(assets)self.sceneAssets=assets
    if(!self.sceneAssets)self.importScripts('vendor/scene.js')
    prediction=await classify(image)
   }catch(e){
    console.warn('Object segmentation unavailable:',e)
    report('Using color regions instead')
   }
  }
  report('Mapping colors and edges')
  const result=analyze(image,scene,report,prediction)
  report('Grouping colors and planning palette visits')
  loadPaint(result)
  const transfers=[]
  if(scene===3)recoverPhoto(result,report)
  else{
   report('Preparing curved brushstrokes')
   if(!self.brush)importScripts('vendor/brush.js')
   paintMedia.prepare(result.marks)
   const pages=new Map()
   for(const {tile} of result.marks){
    if(!tile)continue
    if(!pages.has(tile.page))pages.set(tile.page,tile.page.transferToImageBitmap())
    tile.page=pages.get(tile.page)
   }
   transfers.push(...pages.values())
  }
  if(result.objects){
   for(const obj of result.objects){
    obj.title=objectTitle(obj,result.objects)
    obj.cue=objectCue(obj)
   }
   const titles=result.objects.map(o=>o.title)
   for(const obj of result.objects){
    const same=titles.filter(t=>t===obj.title)
    if(same.length>1)obj.title+=' '+titles.slice(0,obj.id+1).filter(t=>t===obj.title).length
   }
   delete result.owner
  }
  postMessage({result},transfers)
 }catch(e){postMessage({error:e.message})}
 finally{image.close()}
}
