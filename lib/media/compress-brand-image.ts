export async function compressBrandImage(file:File):Promise<Blob>{
 const bitmap=await createImageBitmap(file);
 try{
  let width=bitmap.width,height=bitmap.height;
  const ratio=Math.min(1,1300/Math.max(width,height));
  width=Math.max(1,Math.round(width*ratio));height=Math.max(1,Math.round(height*ratio));
  const canvas=document.createElement("canvas");
  for(let attempt=0;attempt<10;attempt++){
   canvas.width=width;canvas.height=height;
   const ctx=canvas.getContext("2d");
   if(!ctx)throw Error("No se pudo procesar la imagen.");
   ctx.drawImage(bitmap,0,0,width,height);
   const image=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,"image/webp",Math.max(.46,.82-attempt*.04)));
   if(!image||image.type!=="image/webp")throw Error("Tu navegador no permite comprimir esta imagen.");
   if(image.size<=245000)return image;
   width=Math.max(240,Math.round(width*.82));height=Math.max(240,Math.round(height*.82));
  }
  throw Error("La imagen es demasiado pesada después de comprimirla.");
 }finally{bitmap.close?.();}
}
