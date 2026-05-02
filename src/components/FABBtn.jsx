/* ── PRZECIĄGALNY PRZYCISK FAB ──────────────────────────────── */
import { useState, useEffect, useRef } from 'react';
import { sendDevTelemetry } from '../lib/devTelemetry.js';

export default function FABBtn({C,t,onClick}){
  const sz=54,mg=20;
  /* pozycja startowa: prawy dolny róg */
  const [pos,setPos]=useState(()=>({
    x:typeof window==='undefined'?mg:window.innerWidth-sz-mg,
    y:typeof window==='undefined'?mg:window.innerHeight-sz-mg,
  }));
  const [dragging,setDragging]=useState(false);
  const start=useRef(null);
  const moved=useRef(false);
  const pointerId=useRef(null);
  const rafId=useRef(0);
  const pendingPos=useRef(null);
  const dragThreshold=6;

  const clampPos=(x,y)=>({
    x:Math.max(0,Math.min(window.innerWidth-sz,x)),
    y:Math.max(0,Math.min(window.innerHeight-sz,y)),
  });

  /* przyciąga do najbliższej krawędzi po puszczeniu */
  const snapToEdge=(x,y)=>{
    const W=window.innerWidth,H=window.innerHeight;
    const d=[x,W-x-sz,y,H-y-sz];
    const m=Math.min(...d);
    if(m===d[0])return{x:mg,y:Math.max(mg,Math.min(H-sz-mg,y))};
    if(m===d[1])return{x:W-sz-mg,y:Math.max(mg,Math.min(H-sz-mg,y))};
    if(m===d[2])return{x:Math.max(mg,Math.min(W-sz-mg,x)),y:mg};
    return{x:Math.max(mg,Math.min(W-sz-mg,x)),y:H-sz-mg};
  };

  useEffect(()=>()=>{ if(rafId.current)cancelAnimationFrame(rafId.current); },[]);
  useEffect(()=>{
    if(typeof window==='undefined') return undefined;
    const onResize=()=>{
      setPos((current)=>clampPos(current.x,current.y));
    };
    window.addEventListener('resize',onResize);
    return ()=>window.removeEventListener('resize',onResize);
  },[]);

  const flushPosition=()=>{
    rafId.current=0;
    if(pendingPos.current){
      setPos(pendingPos.current);
      pendingPos.current=null;
    }
  };

  const schedulePosition=(nextPos)=>{
    pendingPos.current=nextPos;
    if(!rafId.current)rafId.current=requestAnimationFrame(flushPosition);
  };

  const stopDragging=(shouldTriggerClick)=>{
    if(start.current){
      if(shouldTriggerClick&&!moved.current)onClick&&onClick();
      else if(moved.current){
        if(rafId.current){
          cancelAnimationFrame(rafId.current);
          flushPosition();
        }
        setPos(p=>snapToEdge(p.x,p.y));
      }
    }
    sendDevTelemetry({sessionId:'fb0f1b',runId:'pre-fix',hypothesisId:'H1',location:'src/components/FABBtn.jsx:stopDragging',message:'fab drag end',data:{shouldTriggerClick,moved:moved.current,finalX:Math.round(pos.x),finalY:Math.round(pos.y),scrollY:Math.round(window.scrollY)},timestamp:Date.now()});
    setDragging(false);
    start.current=null;
    pointerId.current=null;
  };

  const onPointerDown=e=>{
    const cx=e.clientX;
    const cy=e.clientY;
    moved.current=false;
    pointerId.current=e.pointerId;
    start.current={sx:cx,sy:cy,ix:pos.x,iy:pos.y};
    setDragging(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
    sendDevTelemetry({sessionId:'fb0f1b',runId:'pre-fix',hypothesisId:'H1',location:'src/components/FABBtn.jsx:onPointerDown',message:'fab pointer down',data:{pointerType:e.pointerType,clientX:Math.round(cx),clientY:Math.round(cy),scrollY:Math.round(window.scrollY),posX:Math.round(pos.x),posY:Math.round(pos.y)},timestamp:Date.now()});
  };

  const onPointerMove=e=>{
    if(!start.current||pointerId.current!==e.pointerId)return;
    const dx=e.clientX-start.current.sx;
    const dy=e.clientY-start.current.sy;
    if(!moved.current&&Math.hypot(dx,dy)>=dragThreshold)moved.current=true;
    if(!moved.current)return;
    e.preventDefault();
    sendDevTelemetry({sessionId:'fb0f1b',runId:'pre-fix',hypothesisId:'H3',location:'src/components/FABBtn.jsx:onPointerMove',message:'fab dragging move',data:{dx:Math.round(dx),dy:Math.round(dy),scrollY:Math.round(window.scrollY),pointerType:e.pointerType},timestamp:Date.now()});
    schedulePosition(clampPos(start.current.ix+dx,start.current.iy+dy));
  };

  const onPointerUp=e=>{
    if(pointerId.current!==e.pointerId)return;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    stopDragging(true);
  };

  const onPointerCancel=e=>{
    if(pointerId.current!==e.pointerId)return;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    stopDragging(false);
  };

  return(
    <div
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      style={{position:'fixed',left:pos.x,top:pos.y,zIndex:999,
        background:C.am,color:'#000',borderRadius:'50%',width:sz,height:sz,
        display:'flex',alignItems:'center',justifyContent:'center',fontSize:26,
        cursor:dragging?'grabbing':'grab',boxShadow:'0 4px 24px rgba(0,0,0,0.45)',
        userSelect:'none',fontWeight:700,border:`3px solid ${C.card}`,
        touchAction:'none',
        transition:dragging?'none':'left 0.3s cubic-bezier(.25,.8,.25,1),top 0.3s cubic-bezier(.25,.8,.25,1)',
      }} title={t.add}>+</div>
  );
}
