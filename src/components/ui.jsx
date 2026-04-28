/* ── MAŁE KOMPONENTY UI ─────────────────────────────────────── */
import { useEffect, useState } from 'react';
import { FT, FB, LAYOUT, SPACING, TYPO } from '../constants.js';

/* ładowanie fontów Google */
export function GFonts(){
  useEffect(()=>{
    const l=document.createElement('link');
    l.rel='stylesheet';
    l.href='https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=DM+Sans:wght@300;400;500;600&display=swap';
    document.head.appendChild(l);
    return()=>{try{document.head.removeChild(l);}catch{}};
  },[]);
  return null;
}

/* kolorowy tag (etykietka) */
export const Tag=({c,children,sm})=>(
  <span style={{fontSize:sm?TYPO.xs:TYPO.sm,padding:sm?'2px 6px':'4px 8px',minHeight:sm?20:24,display:'inline-flex',alignItems:'center',background:`${c}22`,color:c,border:`1px solid ${c}44`,borderRadius:8,fontWeight:600,whiteSpace:'nowrap',lineHeight:1}}>{children}</span>
);

/* pozioma linia podziału */
export const Dv=({C})=><div style={{height:1,background:C.bd,margin:'11px 0'}}/>;

/* mała etykieta nagłówkowa */
export const Lb=({C,ch})=>(
  <div style={{color:C.mu,fontSize:11,textTransform:'uppercase',letterSpacing:'0.08em',marginBottom:6,lineHeight:1.35}}>{ch}</div>
);

/* pole tekstowe */
export function Ip({ C, v, o, p, t = 'text', s = {}, kd, err = false, onFocus, onBlur }) {
  const [isFocused, setIsFocused] = useState(false);
  const isError = Boolean(err);
  const borderColor = isError ? C.rd : isFocused ? `${C.am}99` : C.bd;
  const ringColor = isError ? `${C.rd}33` : `${C.am}22`;
  return (
    <input
      type={t}
      value={v}
      onChange={o}
      onKeyDown={kd}
      placeholder={p}
      aria-invalid={isError || undefined}
      onFocus={(e) => {
        setIsFocused(true);
        onFocus?.(e);
      }}
      onBlur={(e) => {
        setIsFocused(false);
        onBlur?.(e);
      }}
      style={{
        width: '100%',
        background: C.inp,
        color: C.tx,
        border: `1px solid ${borderColor}`,
        borderRadius: 8,
        padding: `${SPACING[2]}px ${SPACING[3]}px`,
        fontSize: TYPO.md,
        fontFamily: FB,
        boxSizing: 'border-box',
        minHeight: LAYOUT.touchTargetMin,
        outline: 'none',
        boxShadow: isFocused ? `0 0 0 2px ${ringColor}` : 'none',
        transition: 'border-color .12s ease, box-shadow .12s ease',
        ...s,
      }}
    />
  );
}

/* przycisk */
export function Btn({ C, ch, o, d, bg, fg, s = {} }) {
  const [isFocused, setIsFocused] = useState(false);
  const [isPressed, setIsPressed] = useState(false);
  return (
    <button
      onClick={o}
      disabled={d}
      onFocus={() => setIsFocused(true)}
      onBlur={() => setIsFocused(false)}
      onMouseDown={() => setIsPressed(true)}
      onMouseUp={() => setIsPressed(false)}
      onMouseLeave={() => setIsPressed(false)}
      style={{
        background: d ? C.dim : (bg || C.am),
        color: d ? C.mu : (fg || '#000'),
        border: 'none',
        borderRadius: 8,
        padding: `${SPACING[2]}px ${SPACING[4]}px`,
        cursor: d ? 'not-allowed' : 'pointer',
        fontWeight: 700,
        fontSize: TYPO.sm,
        fontFamily: FB,
        minHeight: LAYOUT.touchTargetMin,
        opacity: d ? 0.7 : 1,
        transform: isPressed && !d ? 'translateY(1px)' : 'none',
        boxShadow: isFocused ? `0 0 0 2px ${C.am}33` : 'none',
        transition: 'transform .08s ease, opacity .12s ease, box-shadow .12s ease',
        ...s,
      }}
    >
      {ch}
    </button>
  );
}

/* okno modalne */
export function Mdl({C,o,ti,children,mW=460}){
  return(
    <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.88)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:999,padding:16}}
      onClick={e=>{if(e.target===e.currentTarget)o();}}>
      <div style={{background:C.card,borderRadius:14,width:'100%',maxWidth:mW,border:`1px solid ${C.bd}`,overflow:'hidden',boxShadow:'0 24px 60px rgba(0,0,0,0.5)',maxHeight:'90vh',display:'flex',flexDirection:'column'}}>
        <div style={{padding:'12px 16px',borderBottom:`1px solid ${C.bd}`,display:'flex',alignItems:'center',justifyContent:'space-between',flexShrink:0}}>
          <span style={{fontFamily:FT,fontSize:16,color:C.am}}>{ti}</span>
          <button onClick={o} style={{background:'none',border:'none',color:C.mu,cursor:'pointer',fontSize:20,lineHeight:1}}>✕</button>
        </div>
        <div style={{overflowY:'auto',flex:1}}>{children}</div>
      </div>
    </div>
  );
}

/* baner reklamowy (klik → upgrade) */
export const AdBanner=({C,t,onUpgrade})=>(
  <div onClick={onUpgrade} style={{background:`${C.am}10`,border:`1px solid ${C.am}22`,padding:'6px 12px',display:'flex',alignItems:'center',justifyContent:'space-between',cursor:'pointer',flexShrink:0}}>
    <span style={{color:C.tx,fontSize:11,lineHeight:1.35}}>{t.adBanner}</span>
    <span style={{background:C.am,color:'#000',borderRadius:5,padding:'2px 8px',fontSize:10,fontWeight:700}}>↑ Upgrade</span>
  </div>
);

/* inline blok reklamowy */
export const AdInline=({C,dark})=>(
  <div style={{margin:'4px 10px',borderRadius:8,background:dark?'#1a1a1a':'#f0ede7',border:`1px dashed ${dark?'#333':'#ccc'}`,padding:'12px',textAlign:'center'}}>
    <span style={{color:dark?'#7a7a7a':'#bbb',fontSize:11}}>[ Miejsce na reklamę ]</span>
  </div>
);
