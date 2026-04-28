/* ── SZCZEGÓŁY PRZEPISU (prywatny i publiczny) ──────────────── */
import { useState, useRef } from 'react';
import { Tag, Dv, Lb, AdBanner, Btn, Ip } from './ui.jsx';
import { MacCard, SvcSlider } from './RecipeCards.jsx';
import { FT, FB, ME, UN, UN_EN, LAYOUT, BUTTON_PRESETS } from '../constants.js';
import { cvt, printRecipe, myMemoryTranslate, gId, unitLabel } from '../utils.js';
import { getCooked, toggleCooked, updateGamification, deductFromPantry, logToDaily, getPrices, savePrices } from '../storage.js';
import { updateUserStreak } from '../lib/api.js';

/* ── wycena kosztu przepisu ── */
function CostMdl({C,t,r,svc,onClose}){
  const [prices,setPricesState]=useState(getPrices);
  const sc=svc/(r.portions||3);
  const upd=(name,val)=>{const p={...getPrices(),[name]:parseFloat(val)||0};savePrices(p);setPricesState({...p});};
  const total=(r.ingredients||[]).reduce((sum,ig)=>sum+((ig.amount*sc)/100)*(prices[ig.name]||0),0);
  return(
    <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.88)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:1100,padding:16}}
      onClick={e=>{if(e.target===e.currentTarget)onClose();}}>
      <div style={{background:C.card,borderRadius:14,width:'100%',maxWidth:420,border:`1px solid ${C.bd}`,overflow:'hidden',boxShadow:'0 24px 60px rgba(0,0,0,0.5)',maxHeight:'90vh',display:'flex',flexDirection:'column'}}>
        <div style={{padding:'12px 16px',borderBottom:`1px solid ${C.bd}`,display:'flex',alignItems:'center',justifyContent:'space-between',flexShrink:0}}>
          <span style={{fontFamily:FT,fontSize:16,color:C.am}}>{t.costT}</span>
          <Btn C={C} o={onClose} bg="none" fg={C.mu} ch="✕" s={{fontSize:20,lineHeight:1,minWidth:LAYOUT.touchTargetMin,padding:0}} />
        </div>
        <div style={{overflowY:'auto',flex:1,padding:'14px 16px'}}>
          <div style={{display:'flex',gap:10,marginBottom:14,justifyContent:'center'}}>
            <div style={{flex:1,background:C.dim,borderRadius:9,padding:'11px',textAlign:'center',border:`1px solid ${C.bd}`}}>
              <div style={{fontFamily:FT,fontSize:24,color:C.am}}>{total.toFixed(2)} zł</div>
              <div style={{color:C.mu,fontSize:11,marginTop:2}}>{t.costTotal}</div>
            </div>
            <div style={{flex:1,background:C.dim,borderRadius:9,padding:'11px',textAlign:'center',border:`1px solid ${C.bd}`}}>
              <div style={{fontFamily:FT,fontSize:24,color:C.gr}}>{svc>0?(total/svc).toFixed(2):0} zł</div>
              <div style={{color:C.mu,fontSize:11,marginTop:2}}>{t.costPer}</div>
            </div>
          </div>
          <Lb C={C} ch={t.costSet}/>
          <div style={{maxHeight:280,overflowY:'auto'}}>
            {(r.ingredients||[]).map(ig=>(
              <div key={ig.name} style={{display:'flex',alignItems:'center',gap:8,marginBottom:7}}>
                <span style={{flex:1,fontSize:12,color:C.tx,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{ig.name}<span style={{color:C.mu,fontSize:10,marginLeft:4}}>({ig.amount}{ig.unit})</span></span>
                <Ip C={C} v={prices[ig.name]||''} o={e=>upd(ig.name,e.target.value)} p="0.00" t="number" s={{width:72,minHeight:34,padding:'4px 7px',fontSize:12,textAlign:'right'}}/>
                <span style={{color:C.mu,fontSize:10,flexShrink:0,width:46}}>{t.costUnit}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── szczegóły prywatnego przepisu ── */
export function PrivD({C,t,r,lang,onUpd,onDel,onShr,onUns,onCook,inShop,onShop,sessId}){
  const [svc,setSvc]=useState(r.portions||3);
  const [notes,setNotes]=useState(r.notes||'');
  const [editN,setEditN]=useState(false);
  const [imperial,setImperial]=useState(false);
  const [isCooked,setIsCooked]=useState(()=>getCooked().includes(r.id));
  const [logged,setLogged]=useState(false);
  const [showCost,setShowCost]=useState(false);
  const [notesFocused,setNotesFocused]=useState(false);
  const [translating,setTranslating]=useState(false);
  const [xlated,setXlated]=useState(null);
  const fRef=useRef();
  const sc=svc/(r.portions||3);

  const doTranslate=async()=>{
    if(xlated){setXlated(null);return;}
    setTranslating(true);
    try{
      const from=lang==='en'?'pl':'en';const to=lang==='en'?'en':'pl';
      const ings=await Promise.all((r.ingredients||[]).map(async ig=>({...ig,name:await myMemoryTranslate(ig.name,from,to)})));
      const stps=await Promise.all((r.steps||[]).map(s=>myMemoryTranslate(s,from,to)));
      setXlated({ingredients:ings,steps:stps});
    }finally{setTranslating(false);}
  };

  return(
    <div style={{height:'100%',overflowY:'auto',padding:'16px 18px 28px',color:C.tx}}>
      {/* nagłówek: zdjęcie + tytuł */}
      <div style={{display:'flex',gap:11,marginBottom:13}}>
        <div onClick={()=>fRef.current.click()} style={{width:84,height:84,borderRadius:10,overflow:'hidden',background:C.dim,flexShrink:0,cursor:'pointer',border:`1px solid ${C.bd}`}}>
          {r.photo?<img src={r.photo} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/>
            :<div style={{width:'100%',height:'100%',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:3,color:C.mu}}>
              <span style={{fontSize:22}}>{ME[r.meatType]||'🍽️'}</span>
              <span style={{fontSize:10,textAlign:'center',lineHeight:1.3}}>{t.ph}</span>
            </div>}
          <input ref={fRef} type="file" accept="image/*" style={{display:'none'}} onChange={async e=>{
            const f=e.target.files[0];
            if(f){
              const {cmp}=await import('../utils.js');
              onUpd({photo:await cmp(f)});
            }
          }}/>
        </div>
        <div style={{flex:1,minWidth:0}}>
          <h1 style={{fontFamily:FT,fontSize:17,margin:'0 0 2px',lineHeight:1.3,color:C.tx}}>{r.title}</h1>
          {r.titleEN&&<div style={{color:C.mu,fontSize:11,marginBottom:3,fontStyle:'italic'}}>{r.titleEN}</div>}
          {r.tags?.length>0&&<div style={{fontSize:11,color:C.pu,marginBottom:4}}>{r.tags.join(' ')}</div>}
          <div style={{display:'flex',gap:3,flexWrap:'wrap'}}>
            <Tag c={C.am}>⏱{r.timeMinutes}{t.min}</Tag>
            <Tag c={C.bl}>{t[r.meatType]||r.meatType}</Tag>
            <Tag c={C.pu}>{t[r.flavor]||r.flavor}</Tag>
          </div>
        </div>
      </div>
      <SvcSlider C={C} t={t} base={r.portions||3} svc={svc} onChange={setSvc}/>
      <MacCard C={C} r={r} t={t}/>
      {/* przyciski akcji */}
      <div style={{display:'flex',gap:6,marginBottom:12}}>
        <Btn C={C} o={onCook} bg={`${C.am}18`} fg={C.am} ch={t.cook} s={{...BUTTON_PRESETS.normal,flex:1,border:`1px solid ${C.am}44`}} />
        <Btn C={C} o={onShop} bg={inShop?`${C.gr}18`:`${C.pu}18`} fg={inShop?C.gr:C.pu} ch={inShop?t.shopAdded:t.shopAdd} s={{...BUTTON_PRESETS.normal,flex:1,border:`1px solid ${inShop?C.gr+'44':C.pu+'44'}`}} />
      </div>
      {r.isPublished
        ?<Btn C={C} o={()=>{if(window.confirm(t.cUn))onUns();}} bg={`${C.gr}18`} fg={C.gr} ch={`${t.shrd} — ${t.unsh}`} s={{...BUTTON_PRESETS.normal,width:'100%',border:`1px solid ${C.gr}44`,marginBottom:12}} />
        :<Btn C={C} o={onShr} bg={`${C.bl}18`} fg={C.bl} ch={t.shr} s={{...BUTTON_PRESETS.normal,width:'100%',border:`1px solid ${C.bl}44`,marginBottom:12}} />}
      {/* ocena */}
      <div style={{marginBottom:12}}>
        <Lb C={C} ch={t.rP}/>
        <div style={{display:'flex',gap:3,flexWrap:'wrap'}}>
          {[1,2,3,4,5,6,7,8,9,10].map(n=>(
            <Btn key={n} C={C} o={()=>onUpd({rating:n})} bg={r.rating>=n?C.am:C.dim} fg={r.rating>=n?'#000':C.mu} ch={String(n)} s={{minWidth:LAYOUT.touchTargetMin,padding:0,fontSize:11,fontWeight:800}} />
          ))}
        </div>
      </div>
      {/* notatki */}
      <div style={{marginBottom:12}}>
        <Lb C={C} ch={t.not}/>
        {editN?(<>
          <textarea value={notes} onChange={e=>setNotes(e.target.value)} onFocus={()=>setNotesFocused(true)} onBlur={()=>setNotesFocused(false)} autoFocus style={{width:'100%',background:C.inp,color:C.tx,border:`1px solid ${notesFocused?`${C.am}99`:C.am}`,borderRadius:8,padding:'8px 10px',fontSize:13,resize:'vertical',minHeight:60,boxSizing:'border-box',fontFamily:FB,lineHeight:1.5,outline:'none',boxShadow:notesFocused?`0 0 0 2px ${C.am}22`:'none',transition:'border-color .12s ease, box-shadow .12s ease'}} placeholder={t.notH}/>
          <div style={{display:'flex',gap:5,marginTop:5}}>
            <Btn C={C} o={()=>{onUpd({notes});setEditN(false);}} bg={C.am} fg="#000" ch={`✓ ${t.sN}`} s={{fontSize:12,padding:'5px 12px'}} />
            <Btn C={C} o={()=>{setNotes(r.notes||'');setEditN(false);}} bg="none" fg={C.mu} ch="✕" s={{border:`1px solid ${C.bd}`,fontSize:12,padding:'5px 10px'}} />
          </div>
        </>)
        :<div onClick={()=>setEditN(true)} style={{background:C.dim,border:`1px solid ${C.bd}`,borderRadius:8,padding:'8px 10px',cursor:'text',fontSize:13,color:notes?C.tx:C.mu,lineHeight:1.6,minHeight:36}}>{notes||t.notH}</div>}
      </div>
      {/* dodatkowe akcje */}
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:5,marginBottom:5}}>
        <Btn C={C} o={()=>{
          const n=toggleCooked(r.id);const nowCooked=n.includes(r.id);setIsCooked(nowCooked);
          if(nowCooked){const ng=updateGamification();deductFromPantry(r,sc);if(sessId)updateUserStreak(sessId,ng.streak,ng.totalCooked).catch(()=>{});}
        }} bg={isCooked?`${C.gr}18`:C.dim} fg={isCooked?C.gr:C.mu} ch={isCooked?t.cooked:t.notCooked} s={{...BUTTON_PRESETS.compact,border:`1px solid ${isCooked?C.gr+'44':C.bd}`}} />
        <Btn C={C} o={()=>printRecipe(r)} bg={`${C.bl}18`} fg={C.bl} ch={t.pdf} s={{...BUTTON_PRESETS.compact,border:`1px solid ${C.bl}44`}} />
      </div>
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:5,marginBottom:10}}>
        <Btn C={C} o={()=>{logToDaily(r,sc);setLogged(true);setTimeout(()=>setLogged(false),2000);}} bg={logged?`${C.gr}18`:`${C.am}18`} fg={logged?C.gr:C.am} ch={logged?'✓ Dodano':t.logNut} s={{...BUTTON_PRESETS.compact,border:`1px solid ${logged?C.gr+'44':C.am+'44'}`}} />
        <Btn C={C} o={()=>setShowCost(v=>!v)} bg={showCost?`${C.am}22`:C.dim} fg={showCost?C.am:C.mu} ch={t.costT} s={{...BUTTON_PRESETS.compact,border:`1px solid ${showCost?C.am+'44':C.bd}`}} />
      </div>
      {showCost&&<CostMdl C={C} t={t} r={r} svc={svc} onClose={()=>setShowCost(false)}/>}
      <Dv C={C}/>
      {/* składniki */}
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:7}}>
        <h3 style={{fontFamily:FT,fontSize:13,color:C.am,margin:0}}>{t.ing}</h3>
        <div style={{display:'flex',gap:4}}>
          <Btn C={C} o={()=>setImperial(v=>!v)} bg={imperial?`${C.am}22`:C.dim} fg={imperial?C.am:C.mu} ch={imperial?t.imperial:t.metric} s={{border:`1px solid ${imperial?C.am+'44':C.bd}`,fontSize:10,fontWeight:600,padding:'6px 10px',minHeight:LAYOUT.touchTargetMin}} />
          {lang&&<Btn C={C} o={doTranslate} d={translating} bg={xlated?`${C.pu}22`:C.dim} fg={xlated?C.pu:C.mu} ch={translating?(t.transT||'...'):`🌐 ${xlated?'PL':'EN'}`} s={{border:`1px solid ${xlated?C.pu+'44':C.bd}`,fontSize:10,fontWeight:600,padding:'6px 10px',minHeight:LAYOUT.touchTargetMin}} />}
        </div>
      </div>
      <ul style={{margin:'0 0 12px',padding:'0 0 0 16px'}}>
        {(xlated?.ingredients||r.ingredients)?.map((ig,i)=>{
          const orig=r.ingredients?.[i];
          const raw=sc!==1?((orig?.amount||ig.amount)*sc):(orig?.amount||ig.amount);
          const {a:amt,u:unt}=cvt(raw,ig.unit,imperial,lang);
          const disp=typeof amt==='number'?(sc!==1?amt.toFixed((orig?.amount||ig.amount)<10?1:0):amt):amt;
          return(
            <li key={i} style={{fontSize:13,marginBottom:4,lineHeight:1.5,color:C.tx}}>
              <strong style={{color:C.am}}>{disp}{unt}</strong> {ig.name}
              {xlated&&<span style={{color:C.mu,fontSize:10}}> ({orig?.name})</span>}
              {sc!==1&&!imperial&&<span style={{color:C.mu,fontSize:10}}> (={orig?.amount||ig.amount})</span>}
            </li>
          );
        })}
      </ul>
      <h3 style={{fontFamily:FT,fontSize:13,color:C.am,margin:'0 0 7px'}}>{t.stp}</h3>
      <ol style={{margin:'0 0 12px',padding:'0 0 0 19px'}}>
        {(xlated?.steps||r.steps)?.map((s,i)=>(
          <li key={i} style={{fontSize:13,marginBottom:8,lineHeight:1.7,color:C.tx}}>
            {s}
            {xlated&&r.steps?.[i]&&<div style={{fontSize:11,color:C.mu,marginTop:2,fontStyle:'italic'}}>{r.steps[i]}</div>}
          </li>
        ))}
      </ol>
      <Btn C={C} o={()=>{if(window.confirm(t.cDel))onDel();}} bg="none" fg={C.rd} ch={`🗑 ${t.del}`} s={{width:'100%',border:`1px solid ${C.rd}33`,fontSize:12,padding:'7px'}} />
    </div>
  );
}

/* ── szczegóły publicznego przepisu ── */
export function PubD({C,t,r,lang,sess,favs,showAds,onUpd,onFav,onAdmDel,onProf,onReport,onUpgrade,onCook,inShop,onShop}){
  const [cmt,setCmt]=useState('');
  const [svc,setSvc]=useState(r.portions||3);
  const [imperial,setImperial]=useState(false);
  const [logged,setLogged]=useState(false);
  const [translating,setTranslating]=useState(false);
  const [xlated,setXlated]=useState(null);
  const sc=svc/(r.portions||3);
  const ur=sess?r.ratings?.[sess.id]:null;
  const lkd=sess&&r.likes?.includes(sess.id);
  const isFv=favs?.includes(r.id);
  const ar=avgR(r.ratings);

  const doTranslate=async()=>{
    if(xlated){setXlated(null);return;}
    setTranslating(true);
    try{
      const from=lang==='en'?'pl':'en';const to=lang==='en'?'en':'pl';
      const ings=await Promise.all((r.ingredients||[]).map(async ig=>({...ig,name:await myMemoryTranslate(ig.name,from,to)})));
      const stps=await Promise.all((r.steps||[]).map(s=>myMemoryTranslate(s,from,to)));
      setXlated({ingredients:ings,steps:stps});
    }finally{setTranslating(false);}
  };

  const avgR=rr=>{const v=Object.values(rr||{});return v.length?(v.reduce((a,b)=>a+b,0)/v.length).toFixed(1):null;};
  const doLk=()=>{if(!sess)return;const l=r.likes||[];onUpd({likes:lkd?l.filter(x=>x!==sess.id):[...l,sess.id]});};
  const doR=n=>{if(!sess)return;onUpd({ratings:{...(r.ratings||{}),[sess.id]:n}});};
  const doC=()=>{
    if(!sess||!cmt.trim())return;
    const c={id:gId(),userId:sess.id,userName:sess.username,text:cmt.trim(),createdAt:new Date().toISOString()};
    onUpd({comments:[...(r.comments||[]),c]});setCmt('');
  };
  const dC=cid=>onUpd({comments:(r.comments||[]).filter(c=>c.id!==cid)});

  return(
    <div style={{height:'100%',overflowY:'auto',color:C.tx}}>
      {showAds&&<AdBanner C={C} t={t} onUpgrade={onUpgrade}/>}
      <div style={{padding:'14px 18px 28px'}}>
        {/* nagłówek */}
        <div style={{display:'flex',gap:11,marginBottom:13}}>
          <div style={{width:84,height:84,borderRadius:10,overflow:'hidden',background:C.dim,flexShrink:0,border:`1px solid ${C.bd}`}}>
            {r.photo?<img src={r.photo} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/>
              :<div style={{width:'100%',height:'100%',display:'flex',alignItems:'center',justifyContent:'center'}}><span style={{fontSize:28}}>{ME[r.meatType]||'🍽️'}</span></div>}
          </div>
          <div style={{flex:1,minWidth:0}}>
            <h1 style={{fontFamily:FT,fontSize:17,margin:'0 0 2px',lineHeight:1.3,color:C.tx}}>{r.title}</h1>
            {r.titleEN&&<div style={{color:C.mu,fontSize:11,marginBottom:3,fontStyle:'italic'}}>{r.titleEN}</div>}
            <div onClick={()=>onProf&&onProf(r.authorId)} style={{color:C.mu,fontSize:11,marginBottom:4,cursor:'pointer'}}>{t.by} <strong style={{color:C.bl}}>{r.authorName}</strong></div>
            {r.tags?.length>0&&<div style={{fontSize:11,color:C.pu,marginBottom:4}}>{r.tags.join(' ')}</div>}
            <div style={{display:'flex',gap:3,flexWrap:'wrap'}}>
              <Tag c={C.am}>⏱{r.timeMinutes}{t.min}</Tag>
              <Tag c={C.bl}>{t[r.meatType]||r.meatType}</Tag>
              <Tag c={C.pu}>{t[r.flavor]||r.flavor}</Tag>
            </div>
          </div>
        </div>
        {/* akcje lajk/ocena/fav */}
        <div style={{display:'flex',gap:6,marginBottom:12,flexWrap:'wrap',alignItems:'center'}}>
          <Btn C={C} o={doLk} bg={lkd?`${C.rd}22`:C.dim} fg={lkd?C.rd:C.mu} ch={`❤️ ${r.likes?.length||0}`} s={{...BUTTON_PRESETS.normal,border:`1px solid ${lkd?C.rd+'44':C.bd}`,fontWeight:lkd?700:600}} />
          {ar&&<span style={{background:`${C.am}18`,color:C.am,border:`1px solid ${C.am}33`,borderRadius:7,padding:'5px 10px',fontSize:13,fontWeight:700}}>★ {ar}</span>}
          <span style={{color:C.mu,fontSize:12}}>💬 {r.comments?.length||0}</span>
          {sess&&<Btn C={C} o={onFav} bg={isFv?`${C.am}22`:C.dim} fg={isFv?C.am:C.mu} ch={isFv?t.svd:t.svB} s={{marginLeft:'auto',border:`1px solid ${isFv?C.am+'44':C.bd}`,fontSize:12,padding:'4px 10px'}} />}
          {sess?.isAdmin&&<Btn C={C} o={()=>{if(window.confirm(t.cP))onAdmDel();}} bg={`${C.rd}18`} fg={C.rd} ch="🗑" s={{border:`1px solid ${C.rd}33`,fontSize:11,padding:'4px 9px'}} />}
          {sess&&!sess.isAdmin&&<Btn C={C} o={()=>onReport&&onReport({type:'recipe',targetId:r.id,targetName:r.title})} bg={`${C.rd}12`} fg={C.rd} ch="🚩" s={{border:`1px solid ${C.rd}22`,fontSize:11,padding:'4px 8px'}} />}
        </div>
        {/* tryb gotowania + lista zakupów + drukuj */}
        <div style={{display:'flex',gap:6,marginBottom:6}}>
          <Btn C={C} o={onCook} bg={`${C.am}18`} fg={C.am} ch={t.cook} s={{...BUTTON_PRESETS.normal,flex:1,border:`1px solid ${C.am}44`}} />
          <Btn C={C} o={onShop} bg={inShop?`${C.gr}18`:`${C.pu}18`} fg={inShop?C.gr:C.pu} ch={inShop?t.shopAdded:t.shopAdd} s={{...BUTTON_PRESETS.normal,flex:1,border:`1px solid ${inShop?C.gr+'44':C.pu+'44'}`}} />
          <Btn C={C} o={()=>printRecipe(r)} bg={`${C.mu}14`} fg={C.mu} ch="🖨️" s={{...BUTTON_PRESETS.normal,border:`1px solid ${C.bd}`}} />
        </div>
        <SvcSlider C={C} t={t} base={r.portions||3} svc={svc} onChange={setSvc}/>
        <MacCard C={C} r={r} t={t}/>
        {/* ocena publiczna */}
        {sess&&<div style={{marginBottom:12}}>
          <Lb C={C} ch={`${t.rPu}${ur!=null?` — ${t.yR} ${ur}/10`:''}`}/>
          <div style={{display:'flex',gap:3,flexWrap:'wrap'}}>
            {[1,2,3,4,5,6,7,8,9,10].map(n=>(
              <Btn key={n} C={C} o={()=>doR(n)} bg={ur>=n?C.am:C.dim} fg={ur>=n?'#000':C.mu} ch={String(n)} s={{minWidth:LAYOUT.touchTargetMin,padding:0,fontSize:11,fontWeight:800}} />
            ))}
          </div>
        </div>}
        {/* składniki + kroki (tylko dla zalogowanych) */}
        {sess?(<>
          <Dv C={C}/>
          <div style={{display:'flex',gap:5,marginBottom:10}}>
            <Btn C={C} o={()=>{logToDaily(r,sc);setLogged(true);setTimeout(()=>setLogged(false),2000);}} bg={logged?`${C.gr}18`:`${C.am}18`} fg={logged?C.gr:C.am} ch={logged?'✓ Dodano':t.logNut} s={{...BUTTON_PRESETS.compact,flex:1,border:`1px solid ${logged?C.gr+'44':C.am+'44'}`}} />
            <Btn C={C} o={()=>setImperial(v=>!v)} bg={imperial?`${C.am}22`:C.dim} fg={imperial?C.am:C.mu} ch={imperial?t.imperial:t.metric} s={{...BUTTON_PRESETS.compact,border:`1px solid ${imperial?C.am+'44':C.bd}`}} />
            {lang&&<Btn C={C} o={doTranslate} d={translating} bg={xlated?`${C.pu}22`:C.dim} fg={xlated?C.pu:C.mu} ch={translating?(t.transT||'...'):`🌐 ${xlated?'PL':'EN'}`} s={{...BUTTON_PRESETS.compact,border:`1px solid ${xlated?C.pu+'44':C.bd}`}} />}
          </div>
          <h3 style={{fontFamily:FT,fontSize:13,color:C.am,margin:'0 0 7px'}}>{t.ing}</h3>
          <ul style={{margin:'0 0 12px',padding:'0 0 0 16px'}}>
            {(xlated?.ingredients||r.ingredients)?.map((ig,i)=>{
              const orig=r.ingredients?.[i];
              const raw=sc!==1?((orig?.amount||ig.amount)*sc):(orig?.amount||ig.amount);
              const {a:amt,u:unt}=cvt(raw,ig.unit,imperial,lang);
              const disp=typeof amt==='number'?(sc!==1?amt.toFixed((orig?.amount||ig.amount)<10?1:0):amt):amt;
              return(
                <li key={i} style={{fontSize:13,marginBottom:4,lineHeight:1.5,color:C.tx}}>
                  <strong style={{color:C.am}}>{disp}{unt}</strong> {ig.name}
                  {xlated&&<span style={{color:C.mu,fontSize:10}}> ({orig?.name})</span>}
                </li>
              );
            })}
          </ul>
          <h3 style={{fontFamily:FT,fontSize:13,color:C.am,margin:'0 0 7px'}}>{t.stp}</h3>
          <ol style={{margin:'0 0 12px',padding:'0 0 0 19px'}}>
            {(xlated?.steps||r.steps)?.map((s,i)=>(
              <li key={i} style={{fontSize:13,marginBottom:8,lineHeight:1.7,color:C.tx}}>
                {s}
                {xlated&&r.steps?.[i]&&<div style={{fontSize:11,color:C.mu,marginTop:2,fontStyle:'italic'}}>{r.steps[i]}</div>}
              </li>
            ))}
          </ol>
          {showAds&&<div style={{background:C.dim,border:`1px dashed ${C.bd}`,borderRadius:8,padding:'14px',textAlign:'center',marginBottom:12}}><span style={{color:C.mu,fontSize:11}}>[ Reklama pod składnikami ]</span></div>}
        </>)
        :<div style={{background:`${C.am}10`,border:`1px solid ${C.am}33`,borderRadius:9,padding:'13px',textAlign:'center',marginBottom:12,color:C.am,fontSize:13,fontWeight:600}}>{t.lSee}</div>}
        <Dv C={C}/>
        {/* komentarze */}
        <h3 style={{fontFamily:FT,fontSize:13,color:C.am,margin:'0 0 9px'}}>💬 {r.comments?.length||0}</h3>
        {(r.comments||[]).map(c=>(
          <div key={c.id} style={{background:C.dim,border:`1px solid ${C.bd}`,borderRadius:8,padding:'8px 10px',marginBottom:6}}>
            <div style={{display:'flex',justifyContent:'space-between',marginBottom:3}}>
              <span style={{color:C.am,fontWeight:600,fontSize:12}}>👤 {c.userName}</span>
              <div style={{display:'flex',gap:5,alignItems:'center'}}>
                <span style={{color:C.mu,fontSize:10}}>{new Date(c.createdAt).toLocaleDateString()}</span>
                {sess&&(c.userId===sess.id||sess.isAdmin)&&<Btn C={C} o={()=>dC(c.id)} bg="none" fg={C.mu} ch="✕" s={{fontSize:12,padding:0,minHeight:22}} />}
              </div>
            </div>
            <div style={{fontSize:13,lineHeight:1.6,color:C.tx}}>{c.text}</div>
          </div>
        ))}
        {sess?<div style={{display:'flex',gap:6,marginTop:3}}>
          <Ip C={C} v={cmt} o={e=>setCmt(e.target.value)} kd={e=>e.key==='Enter'&&doC()} p={t.addC} s={{flex:1,fontSize:13,padding:'7px 10px'}} />
          <Btn C={C} o={doC} d={!cmt.trim()} bg={cmt.trim()?C.am:C.dim} fg={cmt.trim()?'#000':C.mu} ch={t.snd} s={{fontSize:12,padding:'7px 13px'}} />
        </div>:<div style={{color:C.mu,fontSize:12,textAlign:'center',padding:'7px 0'}}>{t.lInt}</div>}
      </div>
    </div>
  );
}
