import { useEffect, useMemo, useRef, useState } from "react";
import { FB, FT } from "../constants.js";
import { TIERS } from "../app/themeConfig.js";
import ModalFrame from "../components/ModalFrame.jsx";
import { getBattle, getBattleSubs, saveBattle, saveBattleSubs } from "../lib/battleLocal.js";
import { getReportsLocal, saveReportsLocal } from "../lib/reportsLocal.js";
import { getReportStateSortScore, getTabButtonStyle } from "../utils/coreHelpers.js";
import {
  getAllUsers,
  setBanStatus,
  setUserTier,
  getModerators,
  setModerator,
  getProfileMeta,
  updateProfileMeta,
  getUserPerks,
  grantUserPerk,
  revokeUserPerk,
  adminLogAction,
  getAdminAuditLog,
} from "../services/profile.js";
import { PERKS } from "../constants.js";
import { normalizeProfileMeta } from "../utils/coreHelpers.js";
import { sanitizeProfileMetaForStorage } from "../lib/sanitizeProfileMeta.js";
import { getPublicRecipes, adminDeleteRecipe, clearBattleSubmissions } from "../services/recipes.js";
import {
  getDirectConversations,
  getDirectMessages,
  getReports as getReportsApi,
  resolveReport,
  deleteReport,
  sendDirectMessage,
  subscribeDirectMessages,
  unsubscribeDirectMessages,
} from "../services/social.js";
import NearbyDiscoveryPanel from "../components/discovery/NearbyDiscoveryPanel.jsx";


const Mdl = ModalFrame;

/* ── BATTLE ADMIN TAB ───────────────────────────────────────── */
function BattleAdminTab({C,lang}){
  const cur=getBattle();
  const [batTitle,setBatTitle]=useState(cur?.title||'');
  const [batDesc,setBatDesc]=useState(cur?.desc||'');
  const [batEnd,setBatEnd]=useState(cur?.endDate||'');
  const [batRegional,setBatRegional]=useState(!!cur?.regionalOnly);
  const [batRegionKm,setBatRegionKm]=useState(cur?.regionKm!=null?String(cur.regionKm):'');
  const [batRegionLat,setBatRegionLat]=useState(cur?.regionLat!=null?String(cur.regionLat):'');
  const [batRegionLng,setBatRegionLng]=useState(cur?.regionLng!=null?String(cur.regionLng):'');
  const [saved,setSaved]=useState(false);
  const save=()=>{
    const km=batRegionKm.trim()?Number(batRegionKm):null;
    const rlat=batRegionLat.trim()?Number(batRegionLat):null;
    const rlng=batRegionLng.trim()?Number(batRegionLng):null;
    saveBattle({
      title:batTitle.trim(),
      desc:batDesc.trim(),
      endDate:batEnd,
      createdAt:new Date().toISOString(),
      regionalOnly:batRegional,
      regionKm:Number.isFinite(km)?km:undefined,
      regionLat:Number.isFinite(rlat)?rlat:undefined,
      regionLng:Number.isFinite(rlng)?rlng:undefined,
    });
    setSaved(true);setTimeout(()=>setSaved(false),2000);
  };
  const clear=()=>{if(!window.confirm('Usunąć wyzwanie i wszystkie zgłoszenia?'))return;saveBattle(null);saveBattleSubs([]);clearBattleSubmissions().catch(()=>{});setBatTitle('');setBatDesc('');setBatEnd('');setBatRegional(false);setBatRegionKm('');setBatRegionLat('');setBatRegionLng('');};
  return(<div>
    <div style={{fontWeight:700,color:C.am,fontSize:14,marginBottom:12}}>⚔️ Zarządzaj wyzwaniem tygodnia</div>
    <div style={{display:'flex',flexDirection:'column',gap:8,marginBottom:12}}>
      <input value={batTitle} onChange={e=>setBatTitle(e.target.value)} placeholder="Tytuł wyzwania..." style={{background:C.inp,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:7,padding:'7px 10px',fontSize:13,fontFamily:FB,outline:'none'}}/>
      <textarea value={batDesc} onChange={e=>setBatDesc(e.target.value)} placeholder="Opis / zasady wyzwania..." style={{background:C.inp,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:7,padding:'7px 10px',fontSize:13,fontFamily:FB,outline:'none',resize:'vertical',minHeight:70}}/>
      <div style={{display:'flex',gap:6,alignItems:'center'}}>
        <span style={{color:C.mu,fontSize:12,flexShrink:0}}>Data końca:</span>
        <input type="date" value={batEnd} onChange={e=>setBatEnd(e.target.value)} style={{background:C.inp,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:7,padding:'5px 9px',fontSize:12,fontFamily:FB,outline:'none'}}/>
      </div>
      <label style={{display:'flex',alignItems:'center',gap:8,cursor:'pointer',fontSize:12,color:C.tx}}>
        <input type="checkbox" checked={batRegional} onChange={e=>setBatRegional(e.target.checked)}/>
        {lang==='pl'?'Tryb regionalny (tylko odkrywalni kucharze w widoku)':'Regional mode (discoverable chefs only in list)'}
      </label>
      <div style={{display:'flex',flexWrap:'wrap',gap:8,alignItems:'center'}}>
        <input value={batRegionKm} onChange={e=>setBatRegionKm(e.target.value)} placeholder={lang==='pl'?'Promień km (opcj.)':'Radius km (opt.)'} style={{width:120,background:C.inp,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:7,padding:'5px 8px',fontSize:12,fontFamily:FB}}/>
        <input value={batRegionLat} onChange={e=>setBatRegionLat(e.target.value)} placeholder="lat" style={{width:100,background:C.inp,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:7,padding:'5px 8px',fontSize:12,fontFamily:FB}}/>
        <input value={batRegionLng} onChange={e=>setBatRegionLng(e.target.value)} placeholder="lng" style={{width:100,background:C.inp,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:7,padding:'5px 8px',fontSize:12,fontFamily:FB}}/>
      </div>
      <div style={{display:'flex',gap:8}}>
        <button onClick={save} disabled={!batTitle.trim()} style={{background:batTitle.trim()?C.am:C.dim,color:batTitle.trim()?'#000':C.mu,border:'none',borderRadius:7,padding:'7px 16px',cursor:batTitle.trim()?'pointer':'default',fontWeight:700,fontSize:13,fontFamily:FB}}>{saved?'✓ Zapisano':'Zapisz wyzwanie'}</button>
        <button onClick={clear} style={{background:`${C.rd}18`,color:C.rd,border:`1px solid ${C.rd}33`,borderRadius:7,padding:'7px 14px',cursor:'pointer',fontSize:12,fontFamily:FB}}>🗑 Usuń + wyczyść zgłoszenia</button>
      </div>
    </div>
    <div style={{color:C.mu,fontSize:11,padding:'8px 10px',background:C.dim,borderRadius:7,lineHeight:1.4}}>📊 Zgłoszenia: <strong style={{color:C.tx}}>{getBattleSubs().length}</strong> · Wyzwanie jest widoczne w sekcji ⚔️ {lang==='pl'?'Pojedynki':'Battles'} w Odkryj dla zalogowanych użytkowników.</div>
  </div>);
}

/* ── ADMIN VIEW (inline tab) ───────────────────────────────── */
export default function AdminView({C,t,lang,sess,pub,setPub,onRef,onOpenDMUser}){
  const [tab,setTab]=useState('u');const [users,setUsers]=useState([]);const [pubR,setPubR]=useState(pub||[]);const [ld,setLd]=useState(true);const [reports,setReports]=useState([]);const [mods,setMods]=useState([]);
  const [adminSort,setAdminSort]=useState({sort:'created_at',dir:'desc'});
  const [auditRows,setAuditRows]=useState([]);
  const [userSearch,setUserSearch]=useState('');
  const [detailUser,setDetailUser]=useState(null);
  const [detailMeta,setDetailMeta]=useState(null);
  const [detailPerks,setDetailPerks]=useState([]);
  const [detailLoading,setDetailLoading]=useState(false);
  const [grantPick,setGrantPick]=useState('');
  const [detailJson,setDetailJson]=useState('');
  const [adminMsg,setAdminMsg]=useState(null);
  const [repFilter,setRepFilter]=useState('all');
  const [repConvMap,setRepConvMap]=useState({});
  const [repNowTs,setRepNowTs]=useState(Date.now());
  const [activeReport,setActiveReport]=useState(null);
  const [reportThread,setReportThread]=useState([]);
  const [reportThreadLoading,setReportThreadLoading]=useState(false);
  const [reportThreadErr,setReportThreadErr]=useState('');
  const [reportReply,setReportReply]=useState('');
  const reportThreadEndRef=useRef(null);
  useEffect(()=>{(async()=>{
    setLd(true);
    try{
      setUsers(await getAllUsers(adminSort));
      setPubR(await getPublicRecipes());
    }catch(e){
      const msg=String(e?.message||e||'');
      setAdminMsg({type:'err',text:lang==='pl'?`Błąd wczytywania listy (sprawdź migracje / uprawnienia admina): ${msg}`:`Load failed (check migrations / admin permissions): ${msg}`});
      setUsers([]);
      setPubR([]);
    }finally{
      setLd(false);
    }
    try{setMods(await getModerators());}catch{setMods((()=>{try{return JSON.parse(localStorage.getItem('kai_moderators')||'[]');}catch{return[];}})());}
    try{
      const rs=await getReportsApi();
      setReports(rs);
      saveReportsLocal(rs);
    }catch{
      setReports(getReportsLocal());
    }
  })();},[adminSort,lang]);
  useEffect(()=>{(async()=>{
    if(tab!=='log')return;
    const rows=await getAdminAuditLog(100);
    setAuditRows(rows||[]);
  })();},[tab]);
  useEffect(()=>{
    if(detailMeta)setDetailJson(JSON.stringify(detailMeta,null,2));
  },[detailMeta]);
  const tglBan=async u=>{await setBanStatus(u.id,!u.isBanned);try{await adminLogAction('ban_toggle',u.id,{banned:!u.isBanned});}catch{void 0;}setUsers(await getAllUsers(adminSort));};
  const loadUserDetail=async u=>{
    if(!u?.id)return;
    setDetailUser(u);
    setDetailLoading(true);
    setDetailMeta(null);
    setDetailPerks([]);
    try{
      const [meta,perks]=await Promise.all([getProfileMeta(u.id),getUserPerks(u.id)]);
      setDetailMeta(normalizeProfileMeta(meta||{}));
      setDetailPerks(perks||[]);
    }catch{
      setAdminMsg({type:'err',text:lang==='pl'?'Nie udało się wczytać profilu użytkownika.':'Could not load user profile.'});
      setDetailUser(null);
    }finally{
      setDetailLoading(false);
    }
  };
  const saveUserMeta=async()=>{
    if(!detailUser?.id)return;
    try{
      const parsed=JSON.parse(detailJson||'{}');
      const safe=sanitizeProfileMetaForStorage(parsed);
      await updateProfileMeta(detailUser.id,safe);
      setAdminMsg({type:'ok',text:lang==='pl'?'Zapisano profile_meta.':'Saved profile_meta.'});
      setDetailMeta(normalizeProfileMeta(safe));
    }catch{
      setAdminMsg({type:'err',text:lang==='pl'?'Nieprawidłowy JSON lub błąd zapisu.':'Invalid JSON or save error.'});
    }
  };
  const grantPickPerk=async()=>{
    const pid=grantPick;
    if(!detailUser?.id||!pid)return;
    try{
      await grantUserPerk(detailUser.id,pid,'admin');
      try{await adminLogAction('grant_perk',detailUser.id,{perkId:pid});}catch{void 0;}
      setDetailPerks(await getUserPerks(detailUser.id));
      setGrantPick('');
      setAdminMsg({type:'ok',text:lang==='pl'?`Nadano perk ${pid}.`:`Granted perk ${pid}.`});
    }catch(e){
      setAdminMsg({type:'err',text:String(e?.message||'grant_failed')});
    }
  };
  const revokePickPerk=async pid=>{
    if(!detailUser?.id||!pid)return;
    try{
      await revokeUserPerk(detailUser.id,pid);
      try{await adminLogAction('revoke_perk',detailUser.id,{perkId:pid});}catch{void 0;}
      setDetailPerks(await getUserPerks(detailUser.id));
      setAdminMsg({type:'ok',text:lang==='pl'?`Usunięto perk ${pid}.`:`Removed perk ${pid}.`});
    }catch(e){
      setAdminMsg({type:'err',text:String(e?.message||'revoke_failed')});
    }
  };
  const setTierU=async(u,tier)=>{
    try{
      await setUserTier(u.id,tier);
      try{await adminLogAction('set_tier',u.id,{tier});}catch{void 0;}
      const refreshed=await getAllUsers(adminSort);
      setUsers(refreshed);
      setAdminMsg({type:'ok',text:lang==='pl'?`Ustawiono tier "${tier}" dla ${u.username}.`:`Tier "${tier}" set for ${u.username}.`});
    }catch(e){
      const msg=String(e?.message||'unknown_error');
      setAdminMsg({type:'err',text:lang==='pl'?`Nie udało się ustawić tieru "${tier}" dla ${u.username}: ${msg}`:`Could not set tier "${tier}" for ${u.username}: ${msg}`});
    }
  };
  const dlPub=async id=>{if(!window.confirm(t.cP))return;await adminDeleteRecipe(id);setPubR(pr=>pr.filter(r=>r.id!==id));if(setPub)setPub(pr=>pr.filter(r=>r.id!==id));if(onRef)onRef();};
  const downloadUsersCsv=()=>{
    const rows=filteredUsers;
    const headers=['id','username','email','tier','isAdmin','isBanned','newsletter','streak','totalCooked','perkCount','discoverable','createdAt'];
    const esc=(v)=>{const s=String(v??'');return /[",\n]/.test(s)?`"${s.replace(/"/g,'""')}"`:s;};
    const lines=[headers.join(','),...rows.map(u=>headers.map(h=>esc(u[h])).join(','))];
    const blob=new Blob([lines.join('\n')],{type:'text/csv;charset=utf-8'});
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='kuchniai-users.csv';a.click();URL.revokeObjectURL(a.href);
  };
  const tierColors={'free':C.mu,'newsletter':C.bl,'basic':C.gr,'premium':C.am,'pro':C.pu,'family':'#c084fc'};
  const toggleMod=async id=>{
    const enable=!mods.includes(id);
    try{
      await setModerator(id,enable);
      setMods(await getModerators());
    }catch{
      const next=enable?[...mods,id]:mods.filter(x=>x!==id);
      localStorage.setItem('kai_moderators',JSON.stringify(next));
      setMods(next);
    }
  };
  useEffect(()=>{
    if(tab!=='rep'||!sess?.id){setRepConvMap({});return;}
    let alive=true;
    getDirectConversations(sess.id)
      .then(list=>{
        if(!alive)return;
        const mapped={};
        (list||[]).forEach(c=>{if(c.peerId)mapped[c.peerId]=c;});
        setRepConvMap(mapped);
      })
      .catch(()=>{if(alive)setRepConvMap({});});
    return()=>{alive=false;};
  },[tab,sess?.id]);
  useEffect(()=>{
    if(tab!=='rep'||!sess?.id)return;
    const sub=subscribeDirectMessages(sess.id,msg=>{
      const peerId=msg.fromUserId===sess.id?msg.toUserId:msg.fromUserId;
      const peerName=msg.fromUserId===sess.id?msg.toUserName:msg.fromUserName;
      if(!peerId)return;
      setRepConvMap(prev=>({
        ...prev,
        [peerId]:{
          peerId,
          peerName:peerName||prev[peerId]?.peerName||'',
          lastMessageText:msg.text,
          lastMessageAt:msg.createdAt||new Date().toISOString(),
          lastFromUserId:msg.fromUserId,
          count:(prev[peerId]?.count||0)+1,
        },
      }));
    });
    return()=>unsubscribeDirectMessages(sub);
  },[tab,sess?.id]);
  useEffect(()=>{
    if(tab!=='rep')return;
    const iv=setInterval(()=>setRepNowTs(Date.now()),30000);
    return()=>clearInterval(iv);
  },[tab]);
  const resolveOneReport=async reportId=>{
    try{
      await resolveReport(reportId);
    }catch{void 0;}
    const next=reports.map(x=>x.id===reportId?{...x,status:'resolved'}:x);
    setReports(next);saveReportsLocal(next);
    setActiveReport(prev=>prev&&prev.id===reportId?{...prev,status:'resolved'}:prev);
  };
  const deleteOneReport=async reportId=>{
    try{await deleteReport(reportId);}catch{void 0;}
    const next=reports.filter(x=>x.id!==reportId);
    setReports(next);saveReportsLocal(next);
    setActiveReport(prev=>prev&&prev.id===reportId?null:prev);
  };
  useEffect(()=>{
    if(tab!=='rep'){setActiveReport(null);return;}
    if(activeReport&&!reports.some(r=>r.id===activeReport.id))setActiveReport(null);
  },[tab,reports,activeReport]);
  useEffect(()=>{
    if(!activeReport?.reporterId||!sess?.id){setReportThread([]);setReportThreadErr('');return;}
    let alive=true;
    setReportThreadLoading(true);
    setReportThreadErr('');
    getDirectMessages(sess.id,activeReport.reporterId,{limit:80})
      .then(msgs=>{if(alive)setReportThread(msgs||[]);})
      .catch(()=>{if(alive)setReportThreadErr('Nie udało się pobrać rozmowy.');})
      .finally(()=>{if(alive)setReportThreadLoading(false);});
    return()=>{alive=false;};
  },[activeReport?.id,activeReport?.reporterId,sess?.id]);
  useEffect(()=>{
    if(!activeReport?.reporterId||!sess?.id)return;
    const sub=subscribeDirectMessages(sess.id,msg=>{
      const peerId=msg.fromUserId===sess.id?msg.toUserId:msg.fromUserId;
      if(peerId!==activeReport.reporterId)return;
      setReportThread(prev=>{
        if(prev.some(m=>m.id===msg.id))return prev;
        return [...prev,msg].slice(-300);
      });
    });
    return()=>unsubscribeDirectMessages(sub);
  },[activeReport?.reporterId,sess?.id]);
  useEffect(()=>{if(activeReport&&reportThread.length>0)reportThreadEndRef.current?.scrollIntoView({behavior:'smooth'});},[reportThread,activeReport]);
  const sendReportReply=async()=>{
    if(!activeReport?.reporterId||!activeReport?.reporterName||!sess?.id||!reportReply.trim())return;
    const txt=reportReply.trim();
    setReportReply('');
    try{
      const sent=await sendDirectMessage(sess.id,sess.username,activeReport.reporterId,activeReport.reporterName,txt);
      setReportThread(prev=>prev.some(m=>m.id===sent.id)?prev:[...prev,sent].slice(-300));
      setReportThreadErr('');
    }catch{
      setReportThreadErr('Nie udało się wysłać wiadomości.');
      setReportReply(txt);
    }
  };
  const getRepStateMeta=r=>{
    if(r.status==='resolved')return{id:'resolved',label:'Rozwiązane',color:C.gr};
    if(!r.reporterId)return{id:'anon',label:'Bez konta',color:C.mu};
    const conv=repConvMap[r.reporterId];
    if(!conv)return{id:'new',label:'Nowe',color:C.rd};
    if(conv.lastFromUserId===sess?.id)return{id:'await_user',label:'Czeka na usera',color:C.am};
    return{id:'await_admin',label:'Czeka na admina',color:C.bl};
  };
  const getRepSlaMeta=r=>{
    const conv=r.reporterId?repConvMap[r.reporterId]:null;
    const baseTs=new Date(r.date||0).getTime();
    const lastTs=conv?.lastMessageAt?new Date(conv.lastMessageAt).getTime():baseTs;
    const ageMs=Math.max(0,repNowTs-(Number.isFinite(lastTs)?lastTs:Date.now()));
    const mins=Math.floor(ageMs/60000);
    const hours=Math.floor(mins/60);
    const human=hours>=24?`${Math.floor(hours/24)}d ${hours%24}h`:hours>0?`${hours}h ${mins%60}m`:`${mins}m`;
    const state=getRepStateMeta(r).id;
    if(state!=='await_admin')return{label:human,color:C.mu,isUrgent:false,isWarn:false};
    if(ageMs>=24*60*60*1000)return{label:`PILNE ${human}`,color:C.rd,isUrgent:true,isWarn:false};
    if(ageMs>=6*60*60*1000)return{label:`UWAGA ${human}`,color:C.am,isUrgent:false,isWarn:true};
    return{label:human,color:C.bl,isUrgent:false,isWarn:false};
  };
  const reportsForView=useMemo(()=>{
    const sorted=[...reports].sort((a,b)=>{
      const sa=getRepStateMeta(a),sb=getRepStateMeta(b);
      const slaA=getRepSlaMeta(a),slaB=getRepSlaMeta(b);
      const byState=getReportStateSortScore(sa.id,slaA)-getReportStateSortScore(sb.id,slaB);
      if(byState!==0)return byState;
      return new Date(b.date||0).getTime()-new Date(a.date||0).getTime();
    });
    if(repFilter==='all')return sorted;
    return sorted.filter(r=>getRepStateMeta(r).id===repFilter);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- getRep* helpers close over latest sess/reports each render
  },[reports,repFilter,repConvMap,sess?.id,repNowTs]);
  const filteredUsers=useMemo(()=>{
    const q=userSearch.trim().toLowerCase();
    if(!q)return users;
    return users.filter(u=>String(u.username||'').toLowerCase().includes(q)||String(u.email||'').toLowerCase().includes(q));
  },[users,userSearch]);
  const healthHints=useMemo(()=>{
    const hints=[];
    for(const u of users||[]){
      if(u.tier==='newsletter'&&!u.newsletter)hints.push({key:`nl-${u.id}`,text:lang==='pl'?`${u.username}: tier newsletter bez flagi newsletter`:`${u.username}: newsletter tier without newsletter flag`});
    }
    for(const u of users||[]){
      const pubCount=pubR.filter(r=>r.authorId===u.id).length;
      if((u.streak||0)>30&&pubCount===0)hints.push({key:`st-${u.id}`,text:lang==='pl'?`${u.username}: streak ${u.streak}, brak publicznych przepisów`:`${u.username}: streak ${u.streak}, no public recipes`});
    }
    return hints.slice(0,24);
  },[users,pubR,lang]);
  const tabs=[['u',`${t.uTb} (${users.length})`],['p',`${t.pTb} (${pubR.length})`],['mod','🛡️ Moderatorzy'],['rep','🚩 Zgłoszenia'],['bat','⚔️ Battles'],['nearby','📍 Kucharze w okolicy'],['log',lang==='pl'?'📋 Audit / zdrowie':'📋 Audit / health']];
  const userTierOptions=sess?.isAdmin?['free','newsletter','basic','premium','pro','family']:['free','newsletter','basic','premium','pro'];
  return(<div style={{flex:1,overflowY:'auto',padding:20,color:C.tx}}>
    <h2 style={{fontFamily:FT,fontSize:20,color:C.am,marginBottom:16}}>{t.aT}</h2>
    <div style={{display:'flex',borderBottom:`1px solid ${C.bd}`,marginBottom:16,overflowX:'auto'}}>
      {tabs.map(([id,lb])=><button key={id} onClick={()=>setTab(id)} style={getTabButtonStyle(C,tab===id,'8px 16px',13)}>{lb}</button>)}
    </div>
    {!!adminMsg?.text&&<div style={{marginBottom:10,fontSize:12,borderRadius:8,padding:'7px 10px',background:adminMsg.type==='err'?`${C.rd}12`:`${C.gr}12`,color:adminMsg.type==='err'?C.rd:C.gr,border:`1px solid ${(adminMsg.type==='err'?C.rd:C.gr)}33`}}>{adminMsg.text}</div>}
    {ld?<div style={{textAlign:'center',color:C.mu,padding:18}}>⏳</div>
    :tab==='u'?<div>
        <div style={{marginBottom:10,display:'flex',flexWrap:'wrap',gap:8,alignItems:'center'}}>
          <input value={userSearch} onChange={e=>setUserSearch(e.target.value)} placeholder={lang==='pl'?'Szukaj po nicku lub e-mailu…':'Search by nickname or email…'} style={{flex:1,minWidth:200,maxWidth:420,background:C.inp,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:8,padding:'8px 10px',fontSize:13,fontFamily:FB,outline:'none'}}/>
          <select value={`${adminSort.sort}:${adminSort.dir}`} onChange={e=>{const[v,d]=e.target.value.split(':');setAdminSort({sort:v,dir:d});}} style={{background:C.inp,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:8,padding:'6px 10px',fontSize:12,fontFamily:FB}}>
            <option value="created_at:desc">{lang==='pl'?'Data ↓':'Created ↓'}</option>
            <option value="created_at:asc">{lang==='pl'?'Data ↑':'Created ↑'}</option>
            <option value="username:asc">{lang==='pl'?'Nick A–Z':'Nick A–Z'}</option>
            <option value="username:desc">{lang==='pl'?'Nick Z–A':'Nick Z–A'}</option>
            <option value="streak:desc">{lang==='pl'?'Streak ↓':'Streak ↓'}</option>
            <option value="perk_count:desc">{lang==='pl'?'Perki ↓':'Perks ↓'}</option>
            <option value="last_sign_in:desc">{lang==='pl'?'Ostatnie logowanie ↓':'Last sign-in ↓'}</option>
          </select>
          <button type="button" onClick={downloadUsersCsv} style={{background:`${C.gr}18`,color:C.gr,border:`1px solid ${C.gr}44`,borderRadius:8,padding:'8px 12px',cursor:'pointer',fontSize:12,fontFamily:FB,fontWeight:700}}>CSV</button>
        </div>
        {filteredUsers.map(u=><div key={u.id} style={{display:'flex',alignItems:'center',gap:8,padding:'7px 9px',background:C.dim,borderRadius:7,marginBottom:5}}>
        <div style={{flex:1}}>
          <span style={{fontWeight:600,fontSize:13,color:C.tx}}>{u.username}</span>
          {u.isAdmin&&<span style={{marginLeft:5,fontSize:10,color:C.am,fontWeight:700}}>ADMIN</span>}
          {u.tier==='family'&&!u.isAdmin&&<span style={{marginLeft:5,fontSize:10,color:'#c084fc',fontWeight:700}}>FAMILY</span>}
          {u.isBanned&&<span style={{marginLeft:5,fontSize:10,color:C.rd}}>{t.bnd}</span>}
          <div style={{fontSize:10,color:C.mu,marginTop:1}}>{u.email||'—'} · str:{u.streak ?? 0} · perks:{u.perkCount ?? 0}</div>
        </div>
        <button type="button" onClick={()=>loadUserDetail(u)} style={{background:`${C.bl}18`,color:C.bl,border:`1px solid ${C.bl}44`,borderRadius:6,padding:'4px 9px',cursor:'pointer',fontSize:11,fontFamily:FB,flexShrink:0}}>{lang==='pl'?'Profil':'Profile'}</button>
        <select value={u.tier||'free'} onChange={e=>setTierU(u,e.target.value)} style={{background:C.inp,color:tierColors[u.tier||'free'],border:`1px solid ${C.bd}`,borderRadius:6,padding:'4px 7px',fontSize:11,fontFamily:FB,cursor:'pointer'}}>
          {(userTierOptions.includes(u.tier)?userTierOptions:[...userTierOptions,u.tier]).map(k=><option key={k} value={k}>{TIERS[k]?.label||k}</option>)}
        </select>
        {!u.isAdmin&&<button onClick={()=>tglBan(u)} style={{background:u.isBanned?`${C.gr}18`:`${C.rd}18`,color:u.isBanned?C.gr:C.rd,border:`1px solid ${u.isBanned?C.gr:C.rd}44`,borderRadius:6,padding:'4px 9px',cursor:'pointer',fontSize:11,fontFamily:FB,flexShrink:0}}>{u.isBanned?t.unban:t.ban}</button>}
      </div>)}
      {detailUser&&<Mdl C={C} o={()=>{setDetailUser(null);setDetailMeta(null);setDetailPerks([]);setDetailJson('');}} ti={lang==='pl'?`Użytkownik: ${detailUser.username}`:`User: ${detailUser.username}`} mW={720}>
        <div style={{padding:'12px 14px',display:'flex',flexDirection:'column',gap:10,maxHeight:'80vh',overflow:'auto'}}>
          {detailLoading?<div style={{color:C.mu,padding:16}}>…</div>:<>
            <div style={{fontSize:12,color:C.mu}}>ID: {detailUser.id} · tier: {detailUser.tier||'free'}</div>
            <div style={{fontWeight:700,color:C.am,fontSize:12}}>{lang==='pl'?'Perki (sklep / admin)':'Perks (shop / admin)'}</div>
            <div style={{display:'flex',flexWrap:'wrap',gap:6}}>
              {detailPerks.length===0?<span style={{color:C.mu,fontSize:12}}>—</span>:detailPerks.map(pid=><span key={pid} style={{display:'inline-flex',alignItems:'center',gap:4,background:C.dim,border:`1px solid ${C.bd}`,borderRadius:6,padding:'3px 8px',fontSize:11}}>
                {pid}
                <button type="button" onClick={()=>revokePickPerk(pid)} style={{background:'none',border:'none',color:C.rd,cursor:'pointer',fontSize:12,padding:0}} title={lang==='pl'?'Usuń':'Remove'}>×</button>
              </span>)}
            </div>
            <div style={{display:'flex',gap:8,flexWrap:'wrap',alignItems:'center'}}>
              <select value={grantPick} onChange={e=>setGrantPick(e.target.value)} style={{flex:1,minWidth:200,background:C.inp,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:6,padding:'6px 8px',fontSize:12,fontFamily:FB}}>
                <option value="">{lang==='pl'?'— wybierz perk do nadania —':'— pick perk to grant —'}</option>
                {PERKS.map(p=><option key={p.id} value={p.id}>{p.id} · {p.name}</option>)}
              </select>
              <button type="button" onClick={grantPickPerk} disabled={!grantPick} style={{background:grantPick?C.am:C.dim,color:grantPick?'#000':C.mu,border:'none',borderRadius:6,padding:'6px 12px',cursor:grantPick?'pointer':'default',fontWeight:700,fontSize:12,fontFamily:FB}}>{lang==='pl'?'Nadaj':'Grant'}</button>
            </div>
            <div style={{fontWeight:700,color:C.am,fontSize:12}}>profile_meta (JSON — sanityzacja przy zapisie)</div>
            <textarea value={detailJson} onChange={e=>setDetailJson(e.target.value)} rows={14} style={{width:'100%',background:C.inp,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:8,padding:10,fontSize:11,fontFamily:'ui-monospace,monospace',resize:'vertical'}}/>
            <button type="button" onClick={saveUserMeta} style={{alignSelf:'flex-start',background:C.gr,color:'#000',border:'none',borderRadius:8,padding:'8px 14px',cursor:'pointer',fontWeight:700,fontSize:12,fontFamily:FB}}>{lang==='pl'?'Zapisz profile_meta':'Save profile_meta'}</button>
          </>}
        </div>
      </Mdl>}
    </div>
    :tab==='p'?<div>{pubR.map(r=><div key={r.id} style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'7px 9px',background:C.dim,borderRadius:7,marginBottom:5}}>
        <div style={{flex:1,minWidth:0}}><div style={{fontWeight:600,fontSize:13,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',color:C.tx}}>{r.title}</div><div style={{fontSize:11,color:C.mu}}>👤{r.authorName} ❤️{r.likes?.length||0} 💬{r.comments?.length||0}</div></div>
        <button onClick={()=>dlPub(r.id)} style={{marginLeft:7,background:`${C.rd}18`,color:C.rd,border:`1px solid ${C.rd}33`,borderRadius:6,padding:'4px 9px',cursor:'pointer',fontSize:12,fontFamily:FB,flexShrink:0}}>🗑</button>
      </div>)}</div>
    :tab==='mod'?(<div>
      <div style={{fontWeight:700,color:C.am,fontSize:13,marginBottom:12}}>🛡️ Moderatorzy ({mods.length})</div>
      {mods.length>0&&<div style={{marginBottom:14}}>
        <div style={{fontSize:10,color:C.mu,textTransform:'uppercase',letterSpacing:'0.08em',marginBottom:6}}>Aktualni moderatorzy</div>
        {users.filter(u=>mods.includes(u.id)).map(u=><div key={u.id} style={{display:'flex',alignItems:'center',gap:8,padding:'6px 9px',background:`${C.am}12`,border:`1px solid ${C.am}33`,borderRadius:7,marginBottom:4}}>
          <span style={{fontWeight:600,fontSize:13,color:C.tx,flex:1}}>🛡️ {u.username}</span>
          <button onClick={()=>toggleMod(u.id)} style={{background:`${C.rd}18`,color:C.rd,border:`1px solid ${C.rd}33`,borderRadius:6,padding:'3px 9px',cursor:'pointer',fontSize:11,fontFamily:FB}}>Odbierz</button>
        </div>)}
      </div>}
      <div style={{fontSize:10,color:C.mu,textTransform:'uppercase',letterSpacing:'0.08em',marginBottom:6}}>Nadaj rolę moderatora</div>
      {users.filter(u=>!u.isAdmin&&!mods.includes(u.id)).map(u=><div key={u.id} style={{display:'flex',alignItems:'center',gap:8,padding:'6px 9px',background:C.dim,borderRadius:7,marginBottom:4}}>
        <span style={{fontWeight:600,fontSize:13,color:C.tx,flex:1}}>{u.username}</span>
        <span style={{fontSize:10,color:C.mu}}>{u.email?.split('@')[0]||'—'}</span>
        <button onClick={()=>toggleMod(u.id)} style={{background:`${C.am}18`,color:C.am,border:`1px solid ${C.am}33`,borderRadius:6,padding:'3px 9px',cursor:'pointer',fontSize:11,fontFamily:FB}}>+ Moderator</button>
      </div>)}
    </div>)
    :tab==='rep'?(<div>
      <div style={{display:'flex',gap:6,flexWrap:'wrap',marginBottom:10}}>
        {[['all','Wszystkie'],['await_admin','Czeka na admina'],['new','Nowe'],['await_user','Czeka na usera'],['resolved','Rozwiązane']].map(([id,label])=>(
          <button key={id} onClick={()=>setRepFilter(id)} style={{background:repFilter===id?`${C.am}22`:C.dim,color:repFilter===id?C.am:C.mu,border:`1px solid ${repFilter===id?C.am+'44':C.bd}`,borderRadius:16,padding:'4px 10px',cursor:'pointer',fontSize:11,fontFamily:FB,fontWeight:600}}>{label}</button>
        ))}
      </div>
      {reportsForView.length===0?<div style={{color:C.mu,textAlign:'center',padding:20}}>Brak zgłoszeń dla tego filtra.</div>:reportsForView.map(r=>{const repMeta=getRepStateMeta(r);const slaMeta=getRepSlaMeta(r);return(<div key={r.id} onClick={()=>setActiveReport(r)} style={{background:C.dim,border:`1px solid ${slaMeta.isUrgent?C.rd+'66':r.status==='resolved'?C.gr+'33':C.rd+'33'}`,borderRadius:8,padding:'10px 12px',marginBottom:6,cursor:'pointer',boxShadow:slaMeta.isUrgent?'0 0 0 1px rgba(248,113,113,0.25)':'none'}}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:4}}>
          <span style={{fontWeight:700,fontSize:12,color:C.tx}}>🚩 {r.type} — «{r.targetName||r.targetId}»</span>
          <div style={{display:'flex',gap:5}}>
            <span style={{background:`${repMeta.color}16`,color:repMeta.color,border:`1px solid ${repMeta.color}33`,borderRadius:5,padding:'2px 8px',fontSize:10,fontFamily:FB,fontWeight:700}}>{repMeta.label}</span>
            <span style={{background:`${slaMeta.color}16`,color:slaMeta.color,border:`1px solid ${slaMeta.color}33`,borderRadius:5,padding:'2px 8px',fontSize:10,fontFamily:FB,fontWeight:700}}>⏱ {slaMeta.label}</span>
            <button onClick={e=>{e.stopPropagation();resolveOneReport(r.id);}} style={{background:`${C.gr}18`,color:C.gr,border:`1px solid ${C.gr}33`,borderRadius:5,padding:'2px 8px',cursor:'pointer',fontSize:10,fontFamily:FB}}>✓ Rozwiązano</button>
            <button onClick={e=>{e.stopPropagation();deleteOneReport(r.id);}} style={{background:`${C.rd}18`,color:C.rd,border:`1px solid ${C.rd}33`,borderRadius:5,padding:'2px 8px',cursor:'pointer',fontSize:10,fontFamily:FB}}>🗑</button>
          </div>
        </div>
        <div style={{fontSize:11,color:C.mu,display:'flex',alignItems:'center',justifyContent:'space-between',gap:8,flexWrap:'wrap'}}>
          <span>Powód: <strong style={{color:C.tx}}>{r.reason}</strong> · Zgłosił: {r.reporterName} · {new Date(r.date).toLocaleDateString()}</span>
          {!!r.reporterName&&onOpenDMUser&&<button onClick={e=>{e.stopPropagation();onOpenDMUser({id:r.reporterId,username:r.reporterName});}} style={{background:`${C.bl}16`,color:C.bl,border:`1px solid ${C.bl}33`,borderRadius:6,padding:'3px 8px',cursor:'pointer',fontSize:10,fontFamily:FB,fontWeight:600}}>
            ✉️ Napisz PW
          </button>}
        </div>
      </div>);})}
    </div>)
    :tab==='bat'?<BattleAdminTab C={C} lang={lang}/>
    :tab==='nearby'?<div style={{padding:'4px 0'}}><NearbyDiscoveryPanel C={C} lang={lang} sess={sess}/></div>
    :tab==='log'?<div>
        <div style={{fontWeight:700,color:C.am,fontSize:13,marginBottom:10}}>{lang==='pl'?'Heurystyki (zdrowie)':'Health heuristics'}</div>
        {healthHints.length===0?<div style={{color:C.mu,fontSize:12,marginBottom:16}}>{lang==='pl'?'Brak ostrzeżeń z prostych reguł.':'No simple-rule warnings.'}</div>:(
          <div style={{display:'flex',flexDirection:'column',gap:6,marginBottom:20}}>
            {healthHints.map(h=><div key={h.key} style={{fontSize:12,color:C.am,background:`${C.am}10`,border:`1px solid ${C.am}33`,borderRadius:8,padding:'8px 10px'}}>{h.text}</div>)}
          </div>
        )}
        <div style={{fontWeight:700,color:C.tx,fontSize:13,marginBottom:8}}>{lang==='pl'?'Ostatnie akcje admina':'Recent admin actions'}</div>
        {auditRows.length===0?<div style={{color:C.mu,fontSize:12}}>—</div>:(
          <div style={{display:'flex',flexDirection:'column',gap:5,maxHeight:360,overflowY:'auto'}}>
            {auditRows.map(a=><div key={a.id} style={{fontSize:11,color:C.tx,background:C.dim,borderRadius:6,padding:'6px 8px'}}>
              <span style={{color:C.mu}}>{new Date(a.createdAt).toLocaleString()}</span> · <strong>{a.action}</strong>
              {a.targetUserId?<span style={{color:C.mu}}> · {String(a.targetUserId).slice(0,8)}…</span>:null}
            </div>)}
          </div>
        )}
      </div>:null}
    {activeReport&&<Mdl C={C} o={()=>{setActiveReport(null);setReportReply('');setReportThreadErr('');}} ti={`🚩 Zgłoszenie: ${activeReport.type}`} mW={760}>
      <div style={{padding:'12px 14px',display:'flex',flexDirection:'column',gap:10}}>
        {(()=>{const sla=getRepSlaMeta(activeReport);return(<div style={{fontSize:11,color:sla.color,background:`${sla.color}14`,border:`1px solid ${sla.color}33`,borderRadius:7,padding:'6px 9px',fontWeight:700}}>⏱ SLA: {sla.label}{sla.isUrgent?' — Wymaga pilnej reakcji admina':''}</div>);})()}
        <div style={{background:C.dim,border:`1px solid ${C.bd}`,borderRadius:8,padding:'9px 10px',fontSize:12,color:C.mu,lineHeight:1.6}}>
          <div><strong style={{color:C.tx}}>Cel:</strong> «{activeReport.targetName||activeReport.targetId||'app'}»</div>
          <div><strong style={{color:C.tx}}>Powód:</strong> {activeReport.reason||'—'} · <strong style={{color:C.tx}}>Status:</strong> {activeReport.status==='resolved'?'resolved':'pending'}</div>
          <div><strong style={{color:C.tx}}>Zgłosił:</strong> {activeReport.reporterName||'Anon'} · {new Date(activeReport.date).toLocaleString()}</div>
          {!!activeReport.text&&<div style={{marginTop:6,paddingTop:6,borderTop:`1px solid ${C.bd}`}}><strong style={{color:C.tx}}>Opis:</strong> {activeReport.text}</div>}
        </div>
        <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
          <button onClick={()=>resolveOneReport(activeReport.id)} style={{background:`${C.gr}18`,color:C.gr,border:`1px solid ${C.gr}33`,borderRadius:7,padding:'5px 10px',cursor:'pointer',fontSize:12,fontFamily:FB,fontWeight:600}}>✓ Oznacz jako rozwiązane</button>
          <button onClick={()=>deleteOneReport(activeReport.id)} style={{background:`${C.rd}18`,color:C.rd,border:`1px solid ${C.rd}33`,borderRadius:7,padding:'5px 10px',cursor:'pointer',fontSize:12,fontFamily:FB,fontWeight:600}}>🗑 Usuń zgłoszenie</button>
          {!!activeReport.reporterName&&onOpenDMUser&&<button onClick={()=>onOpenDMUser({id:activeReport.reporterId,username:activeReport.reporterName})} style={{background:`${C.bl}16`,color:C.bl,border:`1px solid ${C.bl}33`,borderRadius:7,padding:'5px 10px',cursor:'pointer',fontSize:12,fontFamily:FB,fontWeight:600}}>↗ Otwórz pełny PW</button>}
        </div>
        <div style={{fontSize:11,color:C.mu,textTransform:'uppercase',letterSpacing:'0.08em'}}>Rozmowa ze zgłaszającym</div>
        {!activeReport.reporterId?<div style={{background:C.dim,border:`1px solid ${C.bd}`,borderRadius:8,padding:'12px',fontSize:12,color:C.mu}}>Brak użytkownika przypisanego do zgłoszenia.</div>:(<>
          <div style={{background:C.inp,border:`1px solid ${C.bd}`,borderRadius:8,padding:'8px 10px',height:260,overflowY:'auto',display:'flex',flexDirection:'column',gap:6}}>
            {reportThreadLoading&&<div style={{textAlign:'center',color:C.mu,padding:'8px 0',fontSize:12}}>⏳ Ładowanie rozmowy...</div>}
            {!reportThreadLoading&&reportThread.length===0&&<div style={{textAlign:'center',color:C.mu,padding:'16px 0',fontSize:12}}>Brak wiadomości w tej rozmowie.</div>}
            {reportThread.map((m,i)=>{const isMe=m.fromUserId===sess?.id;return(<div key={m.id||i} style={{display:'flex',justifyContent:isMe?'flex-end':'flex-start'}}>
              <div style={{maxWidth:'78%',background:isMe?`${C.am}22`:C.dim,border:`1px solid ${isMe?C.am+'33':C.bd}`,borderRadius:isMe?'12px 12px 2px 12px':'12px 12px 12px 2px',padding:'7px 9px',fontSize:12,color:C.tx,wordBreak:'break-word'}}>
                <div style={{fontSize:10,color:C.mu,marginBottom:2}}>{isMe?(sess?.username||'Admin'):(activeReport.reporterName||m.fromUserName||'User')} · {new Date(m.createdAt||m.ts||0).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</div>
                {m.text}
              </div>
            </div>);})}
            <div ref={reportThreadEndRef}/>
          </div>
          {!!reportThreadErr&&<div style={{fontSize:11,color:C.rd,background:`${C.rd}14`,border:`1px solid ${C.rd}33`,borderRadius:7,padding:'6px 8px'}}>{reportThreadErr}</div>}
          <div style={{display:'flex',gap:6}}>
            <input value={reportReply} onChange={e=>setReportReply(e.target.value)} onKeyDown={e=>e.key==='Enter'&&sendReportReply()} maxLength={500} placeholder="Dopytaj użytkownika o szczegóły..." style={{flex:1,background:C.inp,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:7,padding:'8px 10px',fontSize:12,fontFamily:FB,outline:'none'}}/>
            <button onClick={sendReportReply} disabled={!reportReply.trim()} style={{background:reportReply.trim()?C.am:C.dim,color:reportReply.trim()?'#000':C.mu,border:'none',borderRadius:7,padding:'8px 11px',cursor:reportReply.trim()?'pointer':'default',fontSize:12,fontWeight:700,fontFamily:FB}}>Wyślij</button>
          </div>
        </>)}
      </div>
    </Mdl>}
  </div>);
}
