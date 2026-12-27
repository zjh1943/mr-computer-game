(()=>{
  const danceTouchLead=(layout,choice,fallback)=>choice||(layout==='mobile'?'gray':fallback);
  const danceTouchTravel=(layout,height,size,target)=>({
    start:layout==='tablet'?height+size/2:layout==='mobile'?-size/2:undefined,
    target
  });
  const api={danceTouchLead,danceTouchTravel};
  if(typeof module!=='undefined')module.exports=api;else window.DanceTouchLayout=api;
})();
