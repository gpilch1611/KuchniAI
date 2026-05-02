/* ── ADMIN VIEW (inline tab) ───────────────────────────────── */
function AdminView({C,t,lang,sess,pub,setPub,onRef,onOpenDMUser}){
  const [tab,setTab]=useState('u');const [users,setUsers]=useState([]);const [pubR,setPubR]=useState(pub||[]);const [codes,setCodes]=useState([]);const [newCode,setNewCode]=useState('');const [ld,setLd]=useState(true);const [reports,setReports]=useState([]);const [mods,setMods]=useState([]);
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
    setUsers(await getAllUsers());
    setPubR(await getPublicRecipes());
    setCodes(await getInviteCodes());
    try{setMods(await getModerators());}catch{setMods((()=>{try{return JSON.parse(localStorage.getItem('kai_moderators')||'[]');}catch{return[];}})());}
    try{
      const rs=await getReportsApi();
      setReports(rs);
      saveReportsLocal(rs);
    }catch{
      setReports(getReportsLocal());
    }
    setLd(false);
  })();},[]);
  const tglBan=async u=>{await setBanStatus(u.id,!u.isBanned);setUsers(await getAllUsers());};
  const setTierU=async(u,tier)=>{
    try{
      await setUserTier(u.id,tier);
      const refreshed=await getAllUsers();
      setUsers(refreshed);
      setAdminMsg({type:'ok',text:lang==='pl'?`Ustawiono tier "${tier}" dla ${u.username}.`:`Tier "${tier}" set for ${u.username}.`});
    }catch(e){
      const msg=String(e?.message||'unknown_error');
      setAdminMsg({type:'err',text:lang==='pl'?`Nie udało się ustawić tieru "${tier}" dla ${u.username}: ${msg}`:`Could not set tier "${tier}" for ${u.username}: ${msg}`});
    }
  };
  const dlPub=async id=>{if(!window.confirm(t.cP))return;await adminDeleteRecipe(id);setPubR(pr=>pr.filter(r=>r.id!==id));if(setPub)setPub(pr=>pr.filter(r=>r.id!==id));if(onRef)onRef();};
  const genCode=async()=>{const code=await generateInviteCode(sess.id,sess.username);setCodes(await getInviteCodes());setNewCode(code);};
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
    }catch{}
    const next=reports.map(x=>x.id===reportId?{...x,status:'resolved'}:x);
    setReports(next);saveReportsLocal(next);
    setActiveReport(prev=>prev&&prev.id===reportId?{...prev,status:'resolved'}:prev);
  };
  const deleteOneReport=async reportId=>{
    try{await deleteReport(reportId);}catch{}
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
  },[reports,repFilter,repConvMap,sess?.id,repNowTs]);
  const tabs=[['u',`${t.uTb} (${users.length})`],['p',`${t.pTb} (${pubR.length})`],['mod','🛡️ Moderatorzy'],['rep','🚩 Zgłoszenia'],['bat','⚔️ Battles'],['nearby','📍 Kucharze w okolicy']];
  const userTierOptions=sess?.isAdmin?['free','newsletter','basic','premium','pro','family']:['free','newsletter','basic','premium','pro'];
  return(<div style={{flex:1,overflowY:'auto',padding:20,color:C.tx}}>
    <h2 style={{fontFamily:FT,fontSize:20,color:C.am,marginBottom:16}}>{t.aT}</h2>
    <div style={{display:'flex',borderBottom:`1px solid ${C.bd}`,marginBottom:16,overflowX:'auto'}}>
      {tabs.map(([id,lb])=><button key={id} onClick={()=>setTab(id)} style={getTabButtonStyle(C,tab===id,'8px 16px',13)}>{lb}</button>)}
    </div>
    {!!adminMsg?.text&&<div style={{marginBottom:10,fontSize:12,borderRadius:8,padding:'7px 10px',background:adminMsg.type==='err'?`${C.rd}12`:`${C.gr}12`,color:adminMsg.type==='err'?C.rd:C.gr,border:`1px solid ${(adminMsg.type==='err'?C.rd:C.gr)}33`}}>{adminMsg.text}</div>}
    {ld?<div style={{textAlign:'center',color:C.mu,padding:18}}>⏳</div>
    :tab==='u'?<div>{users.map(u=><div key={u.id} style={{display:'flex',alignItems:'center',gap:8,padding:'7px 9px',background:C.dim,borderRadius:7,marginBottom:5}}>
        <div style={{flex:1}}>
          <span style={{fontWeight:600,fontSize:13,color:C.tx}}>{u.username}</span>
          {u.isAdmin&&<span style={{marginLeft:5,fontSize:10,color:C.am,fontWeight:700}}>ADMIN</span>}
          {u.tier==='family'&&!u.isAdmin&&<span style={{marginLeft:5,fontSize:10,color:'#c084fc',fontWeight:700}}>FAMILY</span>}
          {u.isBanned&&<span style={{marginLeft:5,fontSize:10,color:C.rd}}>{t.bnd}</span>}
          <div style={{fontSize:10,color:C.mu,marginTop:1}}>{u.email||'—'}</div>
        </div>
        <select value={u.tier||'free'} onChange={e=>setTierU(u,e.target.value)} style={{background:C.inp,color:tierColors[u.tier||'free'],border:`1px solid ${C.bd}`,borderRadius:6,padding:'4px 7px',fontSize:11,fontFamily:FB,cursor:'pointer'}}>
          {(userTierOptions.includes(u.tier)?userTierOptions:[...userTierOptions,u.tier]).map(k=><option key={k} value={k}>{TIERS[k]?.label||k}</option>)}
        </select>
        {!u.isAdmin&&<button onClick={()=>tglBan(u)} style={{background:u.isBanned?`${C.gr}18`:`${C.rd}18`,color:u.isBanned?C.gr:C.rd,border:`1px solid ${u.isBanned?C.gr:C.rd}44`,borderRadius:6,padding:'4px 9px',cursor:'pointer',fontSize:11,fontFamily:FB,flexShrink:0}}>{u.isBanned?t.unban:t.ban}</button>}
      </div>)}</div>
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
    :tab==='nearby'?(<div style={{padding:'12px 0'}}>
      <div style={{background:`${C.bl}12`,border:`1px dashed ${C.bl}44`,borderRadius:12,padding:'28px 20px',textAlign:'center'}}>
        <div style={{fontSize:48,marginBottom:12}}>📍</div>
        <div style={{fontFamily:FT,fontSize:18,color:C.tx,marginBottom:8}}>Kucharze w Twojej okolicy</div>
        <div style={{fontSize:13,color:C.mu,marginBottom:16,lineHeight:1.7}}>
          Funkcja w przygotowaniu 🚀<br/>
          Będziesz mógł odkrywać kucharzy w promieniu <strong style={{color:C.tx}}>1–500 km</strong> od Ciebie.<br/>
          Wymaga zgody użytkownika na udostępnienie lokalizacji.
        </div>
        <div style={{display:'flex',alignItems:'center',justifyContent:'center',gap:10,color:C.mu,fontSize:12}}>
          <span>1 km</span>
          <input type="range" min={1} max={500} defaultValue={50} disabled style={{width:140,accentColor:C.am,opacity:0.4}}/>
          <span>500 km</span>
        </div>
        <div style={{marginTop:10,fontSize:11,color:C.mu,opacity:0.6}}>Suwak dystansu – wkrótce aktywny</div>
      </div>
    </div>)
    :tab==='f'?(<div>
        <div style={{marginBottom:14}}>
          <Lb C={C} ch={t.famCode}/>
          <div style={{display:'flex',gap:8,marginBottom:8}}>
            <button onClick={genCode} style={{background:`${C.rd}18`,color:C.rd,border:`1px solid ${C.rd}44`,borderRadius:7,padding:'7px 14px',cursor:'pointer',fontSize:13,fontFamily:FB,fontWeight:600}}>{t.codeGen}</button>
            {newCode&&<div style={{background:C.dim,border:`1px solid ${C.rd}44`,borderRadius:7,padding:'7px 12px',color:C.tx,fontWeight:700,fontSize:15,letterSpacing:'0.1em'}}>{newCode}</div>}
          </div>
          {codes.slice(0,5).map(c=><div key={c.code} style={{display:'flex',justifyContent:'space-between',padding:'5px 8px',background:C.dim,borderRadius:6,marginBottom:4,fontSize:12}}>
            <span style={{color:C.tx,fontWeight:700}}>{c.code}</span>
            <span style={{color:C.mu}}>{c.createdAt?.slice(0,10)}</span>
          </div>)}
        </div>
        <Dv C={C}/>
          <div style={{color:C.mu,fontSize:12,lineHeight:1.6}}>Ustaw tier <strong style={{color:'#c084fc'}}>Rodzina 🔒</strong> tylko dla prywatnych kont rodzinnych. Tę rolę może nadać wyłącznie administrator.</div>
      </div>):null}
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

function getProfileThemeMeta(profileTheme){
  const themeId=profileTheme||'none';
  return PROF_PAGE_THEMES[themeId]||PROF_PAGE_THEMES.none;
}
const PROFILE_FRAME_STYLES={
  none:{},
  classic:{borderColor:'rgba(148,163,184,0.62)',boxShadow:'0 10px 24px rgba(0,0,0,0.34), inset 0 0 0 1px rgba(148,163,184,0.18)'},
  soft_glow:{borderColor:'rgba(96,165,250,0.58)',boxShadow:'0 10px 24px rgba(0,0,0,0.34), 0 0 18px rgba(96,165,250,0.16), inset 0 0 0 1px rgba(96,165,250,0.2)'},
  chef_bronze:{borderColor:'rgba(205,127,50,0.72)',boxShadow:'0 16px 36px rgba(0,0,0,0.42), inset 0 0 0 1px rgba(205,127,50,0.28)'},
  chef_silver:{borderColor:'rgba(192,192,192,0.74)',boxShadow:'0 16px 36px rgba(0,0,0,0.42), inset 0 0 0 1px rgba(192,192,192,0.28)'},
  chef_diamond:{borderColor:'rgba(0,212,255,0.76)',boxShadow:'0 16px 36px rgba(0,0,0,0.42), 0 0 16px rgba(0,212,255,0.2), inset 0 0 0 1px rgba(0,212,255,0.24)'},
  gold:{borderColor:'rgba(255,215,120,0.78)',boxShadow:'0 16px 36px rgba(0,0,0,0.42), inset 0 0 0 1px rgba(255,215,120,0.3), inset 0 1px 0 rgba(255,255,255,0.06)'},
  ember:{borderColor:'rgba(248,113,113,0.78)',boxShadow:'0 16px 36px rgba(0,0,0,0.42), inset 0 0 0 1px rgba(248,113,113,0.3), inset 0 1px 0 rgba(255,255,255,0.06)',animation:'pulse 2.4s ease-in-out infinite'},
};
const PROFILE_ACCENT_STYLES={
  none:{},
  crimson:{chipBg:'rgba(248,113,113,0.16)',chipBd:'rgba(248,113,113,0.45)',chipTx:'#fda4af'},
  arcane:{chipBg:'rgba(167,139,250,0.16)',chipBd:'rgba(167,139,250,0.45)',chipTx:'#c4b5fd'},
};
const normalizeExtUrl=raw=>{
  const v=String(raw||'').trim();
  if(!v)return '';
  if(/^https?:\/\//i.test(v))return v;
  return `https://${v}`;
};
function ProfileHeroCard({C,lang,username,profile,stats,compact,tierLabel,tierColor,isAdmin=false,isModerator=false,isFamily=false,streak=null,seasonRankLabel='',groupNames=[],onRecipesClick}) {
  const meta=normalizeProfileMeta(profile||{});
  const themeMeta=getProfileThemeMeta(meta.profileTheme);
  const themeBg=themeMeta.bg||null;
  const decor=themeMeta.decor||[];
  const nickAnim=PROF_ANIM_STYLE[meta.animation||'none']||{};
  const frameStyle=PROFILE_FRAME_STYLES[meta.frameStyle||'none']||PROFILE_FRAME_STYLES.none;
  const accentStyle=PROFILE_ACCENT_STYLES[meta.accentStyle||'none']||PROFILE_ACCENT_STYLES.none;
  const emblemMap={none:null,season:'🍃'};
  const pl=lang==='pl';
  const unlockedPerkBadges=(meta.unlockedBadges||[]).map(k=>PERK_BADGES.find(b=>b.unlockKey===k)).filter(Boolean);
  const allBadges=[...BADGES,...unlockedPerkBadges];
  const safeStreak=Number.isFinite(Number(streak))?Math.max(0,Number(streak)):null;
  const social=meta.socialLinks||{};
  const socialItems=[
    social.instagram?{id:'ig',label:'Instagram',icon:'📷',href:normalizeExtUrl(social.instagram)}:null,
    social.tiktok?{id:'tt',label:'TikTok',icon:'🎵',href:normalizeExtUrl(social.tiktok)}:null,
    social.website?{id:'web',label:pl?'Strona':'Website',icon:'🔗',href:normalizeExtUrl(social.website)}:null,
  ].filter(Boolean);
  const statusChips=[
    isAdmin?{key:'admin',label:'ADMIN',bg:`${C.rd}22`,color:C.rd,border:`1px solid ${C.rd}44`}:null,
    isModerator&&!isAdmin?{key:'mod',label:'MOD',bg:`${C.am}22`,color:C.am,border:`1px solid ${C.am}44`}:null,
    isFamily&&!isAdmin?{key:'family',label:'FAMILY',bg:'#c084fc22',color:'#c084fc',border:'1px solid #c084fc66'}:null,
    tierLabel?{key:'tier',label:tierLabel,bg:`${tierColor||C.mu}22`,color:tierColor||C.mu,border:`1px solid ${tierColor||C.mu}44`}:null,
    safeStreak!==null?{key:'streak',label:`🔥 ${safeStreak} ${pl?'dni':'days'}`,bg:`${C.am}22`,color:C.am,border:`1px solid ${C.am}44`}:null,
    seasonRankLabel?{key:'season',label:`🏅 ${seasonRankLabel}`,bg:`${C.bl}1f`,color:C.bl,border:`1px solid ${C.bl}4d`}:null,
  ].filter(Boolean);
  const getStatusChipStyle=chip=>{
    const tierLabelLc=String(chip?.label||'').toLowerCase();
    const isPremiumTier=chip.key==='tier'&&(tierLabelLc.includes('pro')||tierLabelLc.includes('premium')||tierLabelLc.includes('family'));
    return{
      background:isPremiumTier?'linear-gradient(135deg, rgba(250,204,21,0.2), rgba(244,114,182,0.18))':chip.bg,
      color:isPremiumTier?'#fcd34d':chip.color,
      border:isPremiumTier?'1px solid rgba(252,211,77,0.55)':chip.border,
      borderRadius:999,
      padding:compact?'3px 10px':'3px 11px',
      fontSize:compact?9:10,
      fontWeight:800,
      letterSpacing:'0.02em',
      lineHeight:1.15,
      boxShadow:isPremiumTier?'0 2px 10px rgba(252,211,77,0.2)':'none',
      backdropFilter:'blur(2px)',
    };
  };
  return(<div style={{background:themeBg||C.card,border:`1px solid ${frameStyle.borderColor||(themeBg?'rgba(255,215,120,0.5)':C.am+'66')}`,borderRadius:16,padding:compact?'16px 14px':'28px 24px',textAlign:'center',position:'relative',overflow:'hidden',boxShadow:frameStyle.boxShadow||'0 16px 36px rgba(0,0,0,0.42), inset 0 1px 0 rgba(255,255,255,0.06)',animation:'profileHeroIn .35s ease-out'}}>
    {!themeBg&&<div style={{position:'absolute',inset:0,background:`radial-gradient(ellipse at 50% 0%, ${C.am}15, transparent 70%)`,pointerEvents:'none'}}/>}
    <div style={{position:'absolute',inset:0,background:themeBg?'linear-gradient(180deg, rgba(255,255,255,0.08), rgba(0,0,0,0.25))':'none',pointerEvents:'none'}}/>
    <div style={{position:'absolute',inset:0,background:'linear-gradient(120deg, rgba(255,255,255,0.13) 0%, rgba(255,255,255,0) 38%)',pointerEvents:'none'}}/>
    {decor.map((d,i)=><span key={i} aria-hidden="true" style={{position:'absolute',top:d.t,left:d.l,right:d.r,bottom:d.b,fontSize:d.fs,opacity:d.op,transform:`rotate(${d.ro||0}deg)`,pointerEvents:'none',userSelect:'none',lineHeight:1}}>{d.e}</span>)}
    <div style={{position:'relative',zIndex:1}}>
      <div style={{fontSize:compact?54:72,lineHeight:1.1,marginBottom:compact?8:10}}>{meta.avatar||'👨‍🍳'}</div>
      <div style={{fontFamily:FT,fontSize:compact?20:26,fontWeight:700,color:(meta.color||C.am),textShadow:themeBg?'0 1px 10px rgba(0,0,0,0.45)':'none',...nickAnim,marginBottom:4,display:'flex',alignItems:'center',justifyContent:'center',gap:8}}>
        <span>{username}</span>
        {emblemMap[meta.profileEmblem||'none']&&<span title={pl?'Sezonowy emblemat':'Seasonal emblem'} style={{fontSize:compact?16:18,filter:'drop-shadow(0 0 6px rgba(255,255,255,0.4))'}}>{emblemMap[meta.profileEmblem||'none']}</span>}
      </div>
      {statusChips.length>0&&<div style={{display:'flex',justifyContent:'center',gap:7,rowGap:6,flexWrap:'wrap',marginBottom:8}}>
        {statusChips.map(chip=><span key={chip.key} style={getStatusChipStyle(chip)}>{chip.label}</span>)}
      </div>}
      {!!meta.profileMilestone&&<div style={{color:themeBg?'rgba(255,255,255,0.82)':C.am,fontSize:compact?10:11,maxWidth:460,margin:'0 auto 4px',lineHeight:1.4,fontWeight:700}}>🏁 {meta.profileMilestone}</div>}
      {!!meta.bio&&<div style={{color:themeBg?'rgba(255,255,255,0.86)':C.mu,fontSize:compact?12:13,maxWidth:460,margin:'6px auto',lineHeight:1.6,textShadow:themeBg?'0 1px 6px rgba(0,0,0,0.36)':'none'}}>{meta.bio}</div>}
      {!!meta.proIntro&&<div style={{color:themeBg?'rgba(255,255,255,0.92)':C.tx,fontSize:compact?11:12,maxWidth:420,margin:'4px auto 2px',lineHeight:1.5,fontStyle:'italic'}}>
        ✨ {meta.proIntro}
      </div>}
      {socialItems.length>0&&<div style={{display:'flex',justifyContent:'center',gap:8,flexWrap:'wrap',marginTop:6}}>
        {socialItems.map(link=><a key={link.id} href={link.href} target="_blank" rel="noreferrer" style={{fontSize:11,color:themeBg?'rgba(255,255,255,0.92)':C.bl,textDecoration:'none',background:themeBg?'rgba(0,0,0,0.25)':`${C.bl}14`,border:`1px solid ${themeBg?'rgba(255,255,255,0.2)':C.bl+'44'}`,borderRadius:999,padding:'2px 8px'}}>{link.icon} {link.label}</a>)}
      </div>}
      {groupNames.length>0&&<div style={{display:'flex',justifyContent:'center',gap:6,flexWrap:'wrap',marginTop:6}}>
        {groupNames.slice(0,4).map(name=><span key={name} style={{fontSize:10,color:themeBg?'rgba(255,255,255,0.88)':C.tx,background:themeBg?'rgba(0,0,0,0.22)':C.dim,border:`1px solid ${themeBg?'rgba(255,255,255,0.18)':C.bd}`,borderRadius:999,padding:'2px 8px'}}>👥 {name}</span>)}
      </div>}
      {(meta.pinnedBadges||[]).length>0&&<div style={{display:'flex',justifyContent:'center',gap:6,marginTop:8,marginBottom:4}}>
        {(meta.pinnedBadges||[]).map(id=>{const b=allBadges.find(x=>x.id===id);return b?<span key={id} title={b.name} style={{fontSize:compact?20:22,filter:`drop-shadow(0 0 6px ${themeBg?'rgba(255,255,255,0.6)':C.am+'88'})`}}>{b.icon}</span>:null;})}
      </div>}
      <div style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:compact?8:10,marginTop:compact?10:18}}>
        {[
          [stats.recipes,pl?'Przepisy':'Recipes',themeBg?'#ffd700':C.am],
          [stats.likes,pl?'Polubienia':'Likes',themeBg?'#ff9ca6':C.rd],
          [stats.rating,pl?'Śr. ocena':'Avg. rating',themeBg?'#93f0a8':C.gr],
        ].map(([v,lb,c],idx)=>(
          <div key={lb} onClick={idx===0&&typeof onRecipesClick==='function'?onRecipesClick:undefined} style={{background:accentStyle.chipBg||(themeBg?'rgba(0,0,0,0.22)':C.dim),border:`1px solid ${accentStyle.chipBd||(themeBg?'rgba(255,255,255,0.18)':C.bd)}`,borderRadius:10,padding:compact?'8px 6px':'10px 8px',textAlign:'center',cursor:idx===0&&typeof onRecipesClick==='function'?'pointer':'default'}}>
            <div style={{fontFamily:FT,fontSize:compact?20:24,color:c,fontWeight:700}}>{v}</div>
            <div style={{color:accentStyle.chipTx||(themeBg?'rgba(255,255,255,0.66)':C.mu),fontSize:compact?10:11}}>{lb}</div>
          </div>
        ))}
      </div>
    </div>
  </div>);
}

/* ── USER PROFILE PREVIEW (light popup on nick/avatar click) ── */
function UserProfilePreview({C,lang,uid,username,pub,onClose,onViewFull,sess,onOpenDMUser}){
  const userPub=pub.filter(r=>r.authorId===uid);
  const totalLikes=userPub.reduce((s,r)=>s+(r.likes?.length||0),0);
  const avgRatingVals=userPub.flatMap(r=>Object.values(r.ratings||{}));
  const avgRating=avgRatingVals.length?(avgRatingVals.reduce((a,b)=>a+b,0)/avgRatingVals.length).toFixed(1):null;
  const remoteTier=userPub.find(r=>r.authorTier)?.authorTier||'free';
  const remoteTierMeta=TIERS[remoteTier]||TIERS.free;
  const displayTierLabel=remoteTier==='family'?'':remoteTierMeta.label;
  const pl=lang==='pl';
  const [remProf,setRemProf]=useState(()=>normalizeProfileMeta({}));
  const [remLoading,setRemLoading]=useState(false);
  const [remErr,setRemErr]=useState('');
  const [reported,setReported]=useState(false);
  const [profileMsg,setProfileMsg]=useState(null);
  useEffect(()=>{
    if(!profileMsg?.text)return;
    const to=setTimeout(()=>setProfileMsg(null),3000);
    return()=>clearTimeout(to);
  },[profileMsg]);
  useEffect(()=>{
    let mounted=true;
    if(!uid){
      setRemErr(pl?'Brak identyfikatora użytkownika.':'Missing user id.');
      return;
    }
    setRemLoading(true);
    setRemErr('');
    getProfileMeta(uid)
      .then(d=>{if(mounted)setRemProf(normalizeProfileMeta(d||{}));})
      .catch(()=>{if(mounted)setRemErr(pl?'Nie udało się załadować profilu.':'Could not load profile.');})
      .finally(()=>{if(mounted)setRemLoading(false);});
    return()=>{mounted=false;};
  },[uid,pl]);
  const league=getLeagueForLikes(totalLikes, LEAGUES);
  const isMe=sess?.id===uid;
  const mods=()=>{try{return JSON.parse(localStorage.getItem('kai_moderators')||'[]');}catch{return[];}};
  const viewerIsMod=sess&&(mods().includes(sess.id)||sess.isAdmin);
  const viewerIsAdmin=!!sess?.isAdmin;
  const targetIsAdmin=!!remProf?.isAdmin;
  const [followBusy,setFollowBusy]=useState(false);
  const isFollowing=Array.isArray(remProf?.followers)?remProf.followers.includes(sess?.id):false;
  const followerCount=(remProf?.followers||[]).length;
  const toggleFollow=async()=>{
    if(!sess?.id||!uid||sess.id===uid||followBusy)return;
    setFollowBusy(true);
    const nextFollow=!isFollowing;
    try{
      const { nextActorMeta, nextTargetMeta }=await updateFollowRelation({actorUserId:sess.id,targetUserId:uid,follow:nextFollow});
      saveProfApp(normalizeProfileMeta(nextActorMeta),sess.id);
      const nextFollowers=Array.isArray(nextTargetMeta?.followers)?nextTargetMeta.followers:[];
      setRemProf(prev=>normalizeProfileMeta({...prev,followers:nextFollowers}));
      setProfileMsg({type:'ok',text:nextFollow?(pl?'Obserwujesz tego użytkownika.':'Now following this user.'):(pl?'Przestałeś obserwować.':'Unfollowed.')});
    }catch{
      setProfileMsg({type:'warn',text:pl?'Nie udało się zapisać obserwowania.':'Could not save follow state.'});
    }finally{
      setFollowBusy(false);
    }
  };
  const doReport=async()=>{
    if(reported)return;
    const payload={type:'user',targetId:uid,targetName:username,reason:'User report',reporterId:sess?.id,reporterName:sess?.username};
    try{
      const ok=await createReport(payload);
      if(!ok){
        const rep={id:gId(),...payload,date:new Date().toISOString(),status:'pending'};
        saveReportsLocal([rep,...getReportsLocal()]);
      }
    }catch{
      const rep={id:gId(),...payload,date:new Date().toISOString(),status:'pending'};
      saveReportsLocal([rep,...getReportsLocal()]);
      setProfileMsg({type:'warn',text:pl?'Zgłoszenie zapisane lokalnie (offline).':'Report saved locally (offline).'});
    }
    setReported(true);
    if(!profileMsg?.text)setProfileMsg({type:'ok',text:pl?'Zgłoszenie wysłane.':'Report sent.'});
  };
  const doBan=async()=>{
    if(!window.confirm(`Zbanować użytkownika ${username}?`))return;
    if(!uid)return;
    try{
      await setBanStatus(uid,true);
      setProfileMsg({type:'ok',text:pl?'Użytkownik został zablokowany.':'User has been banned.'});
    }catch{
      setProfileMsg({type:'warn',text:pl?'Nie udało się zablokować użytkownika.':'Could not ban user.'});
    }
  };
  const doKick=()=>setProfileMsg({type:'ok',text:pl?`Wyrzucono ${username} z czatu (lokalnie).`:`Kicked ${username} from chat (local).`});
  return(
    <div style={{position:'fixed',inset:0,zIndex:998,background:'rgba(0,0,0,0.76)',backdropFilter:'blur(4px)'}} onClick={onClose}>
      <div onClick={e=>e.stopPropagation()} style={{position:'absolute',top:'50%',left:'50%',transform:'translate(-50%,-50%)',background:C.card,border:`1px solid ${C.bd}`,borderRadius:16,padding:'16px',width:420,maxWidth:'92vw',boxShadow:'0 20px 60px rgba(0,0,0,0.6)',zIndex:999}}>
        <button type="button" onClick={onClose} aria-label={pl?'Zamknij':'Close'} style={{position:'absolute',top:10,right:12,background:'none',border:'none',color:C.mu,cursor:'pointer',fontSize:18,lineHeight:1}}>✕</button>
        {remLoading&&<div style={{background:`${C.bl}12`,border:`1px solid ${C.bl}33`,borderRadius:8,padding:'8px 10px',fontSize:12,color:C.bl,marginBottom:10}}>⏳ {pl?'Ładowanie profilu...':'Loading profile...'}</div>}
        {!!remErr&&<div style={{background:`${C.rd}12`,border:`1px solid ${C.rd}33`,borderRadius:8,padding:'8px 10px',fontSize:12,color:C.rd,marginBottom:10}}>{remErr}</div>}
        {!remLoading&&<ProfileHeroCard C={C} lang={lang} username={username||'User'} profile={remProf} compact tierLabel={displayTierLabel} tierColor={remoteTierMeta.color} isAdmin={targetIsAdmin} isModerator={mods().includes(uid)} isFamily={remoteTier==='family'} stats={{recipes:userPub.length,likes:totalLikes,rating:avgRating||'—'}}/>}
        <div style={{display:'flex',alignItems:'center',justifyContent:'center',gap:8,margin:'8px 0 12px'}}>
          <div style={{fontSize:12,color:league.color,fontWeight:600}}>{league.icon} {league.name[lang]||league.name.pl}</div>
          {!isMe&&<span style={{fontSize:10,background:`${C.bl}18`,color:C.bl,borderRadius:4,padding:'1px 6px',fontWeight:700}}>👥 {followerCount}</span>}
          {targetIsAdmin&&<span style={{fontSize:10,background:`${C.rd}22`,color:C.rd,borderRadius:4,padding:'1px 6px',fontWeight:700}}>ADMIN</span>}
          {remoteTier==='family'&&!targetIsAdmin&&<span style={{fontSize:10,background:'#c084fc22',color:'#c084fc',borderRadius:4,padding:'1px 6px',fontWeight:700}}>FAMILY</span>}
          {remoteTier!=='family'&&!targetIsAdmin&&mods().includes(uid)&&<span style={{fontSize:10,background:`${C.am}22`,color:C.am,borderRadius:4,padding:'1px 6px',fontWeight:700}}>MOD</span>}
        </div>
        {userPub.slice(0,3).map(r=><div key={r.id} style={{display:'flex',alignItems:'center',gap:7,padding:'5px 8px',background:C.dim,borderRadius:7,marginBottom:4,border:`1px solid ${C.bd}`}}>
          <span style={{fontSize:15}}>{ME[r.meatType]||'🍽️'}</span>
          <span style={{fontSize:12,color:C.tx,flex:1,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{r.title}</span>
          <span style={{fontSize:10,color:C.mu}}>❤️{r.likes?.length||0}</span>
        </div>)}
        {!userPub.length&&<div style={{fontSize:12,color:C.mu,textAlign:'center',padding:'8px 0 2px'}}>{pl?'Brak publicznych przepisów.':'No public recipes yet.'}</div>}
        <button onClick={()=>onViewFull&&onViewFull()} disabled={!uid} style={{width:'100%',marginTop:10,background:uid?`${C.am}18`:C.dim,color:uid?C.am:C.mu,border:`1px solid ${uid?C.am+'44':C.bd}`,borderRadius:9,padding:'8px',cursor:uid?'pointer':'not-allowed',fontWeight:700,fontSize:13,fontFamily:FB}}>
          {pl?'Pełny profil →':'Full profile →'}
        </button>
        {/* Akcje kontekstowe — NIE dla własnego profilu */}
        {sess&&!isMe&&(<div style={{marginTop:8,display:'flex',flexDirection:'column',gap:5}}>
          {!!profileMsg?.text&&<div style={{fontSize:11,borderRadius:7,padding:'6px 8px',background:profileMsg.type==='ok'?`${C.gr}14`:`${C.mu}18`,color:profileMsg.type==='ok'?C.gr:C.mu,border:`1px solid ${profileMsg.type==='ok'?C.gr:C.mu}33`}}>{profileMsg.text}</div>}
          <button onClick={toggleFollow} disabled={followBusy} style={{width:'100%',background:isFollowing?`${C.gr}14`:`${C.am}16`,color:isFollowing?C.gr:C.am,border:`1px solid ${isFollowing?C.gr+'44':C.am+'44'}`,borderRadius:8,padding:'6px',cursor:followBusy?'not-allowed':'pointer',fontSize:12,fontFamily:FB,fontWeight:700,opacity:followBusy?0.7:1}}>
            {followBusy?(pl?'Zapisywanie...':'Saving...'):(isFollowing?(pl?'✓ Obserwujesz':'✓ Following'):(pl?'＋ Obserwuj':'＋ Follow'))}
          </button>
          {/* Zwykły użytkownik */}
          <button onClick={()=>{onOpenDMUser&&onOpenDMUser({id:uid,username,starterText:pl?'Hej! Wpadłem na Twój profil i chętnie pogadam o przepisach 👋':'Hey! I found your profile and would love to chat about recipes 👋'});setProfileMsg({type:'ok',text:pl?'Otwieram rozmowę PW.':'Opening DM.'});}} style={{width:'100%',background:`${C.bl}14`,color:C.bl,border:`1px solid ${C.bl}33`,borderRadius:8,padding:'6px',cursor:'pointer',fontSize:12,fontFamily:FB,fontWeight:600}}>
            {pl?'✉️ Napisz PW':'✉️ Send DM'}
          </button>
          {!viewerIsMod&&<button onClick={doReport} style={{width:'100%',background:reported?`${C.gr}18`:`${C.rd}12`,color:reported?C.gr:C.rd,border:`1px solid ${reported?C.gr+'44':C.rd+'33'}`,borderRadius:8,padding:'6px',cursor:reported?'default':'pointer',fontSize:12,fontFamily:FB,fontWeight:600}}>
            {reported?(pl?'✓ Zgłoszono':'✓ Reported'):(pl?'🚩 Zgłoś użytkownika':'🚩 Report user')}
          </button>}
          {/* Moderator */}
          {viewerIsMod&&!viewerIsAdmin&&(<>
            <div style={{fontSize:10,color:C.am,textTransform:'uppercase',letterSpacing:'0.08em',marginBottom:2}}>🛡️ {pl?'Opcje moderatora':'Moderator actions'}</div>
            <div style={{display:'flex',gap:5}}>
              <button onClick={doReport} style={{flex:1,background:`${C.rd}12`,color:C.rd,border:`1px solid ${C.rd}33`,borderRadius:7,padding:'5px',cursor:'pointer',fontSize:11,fontFamily:FB}}>{pl?'🚩 Zgłoś':'🚩 Report'}</button>
              <button onClick={doKick} style={{flex:1,background:`${C.am}12`,color:C.am,border:`1px solid ${C.am}33`,borderRadius:7,padding:'5px',cursor:'pointer',fontSize:11,fontFamily:FB}}>{pl?'👢 Kick':'👢 Kick'}</button>
              <button onClick={doBan} style={{flex:1,background:`${C.rd}18`,color:C.rd,border:`1px solid ${C.rd}44`,borderRadius:7,padding:'5px',cursor:'pointer',fontSize:11,fontFamily:FB}}>{pl?'🔨 Ban':'🔨 Ban'}</button>
            </div>
          </>)}
          {/* Admin */}
          {viewerIsAdmin&&(<>
            <div style={{fontSize:10,color:C.rd,textTransform:'uppercase',letterSpacing:'0.08em',marginBottom:2}}>⚙️ {pl?'Panel admina':'Admin panel'}</div>
            <div style={{display:'flex',gap:5}}>
              <button onClick={doKick} style={{flex:1,background:`${C.am}12`,color:C.am,border:`1px solid ${C.am}33`,borderRadius:7,padding:'5px',cursor:'pointer',fontSize:11,fontFamily:FB}}>{pl?'👢 Kick':'👢 Kick'}</button>
              <button onClick={doBan} style={{flex:1,background:`${C.rd}18`,color:C.rd,border:`1px solid ${C.rd}44`,borderRadius:7,padding:'5px',cursor:'pointer',fontSize:11,fontFamily:FB}}>{pl?'🔨 Ban':'🔨 Ban'}</button>
            </div>
            <button onClick={async()=>{const enabled=!mods().includes(uid);try{await setModerator(uid,enabled);}catch{}const m=mods();const next=enabled?[...m,uid]:m.filter(x=>x!==uid);localStorage.setItem('kai_moderators',JSON.stringify(next));alert(next.includes(uid)?`${username} jest teraz moderatorem.`:`${username} nie jest już moderatorem.`);}} style={{width:'100%',background:`${C.pu}12`,color:C.pu,border:`1px solid ${C.pu}33`,borderRadius:7,padding:'5px',cursor:'pointer',fontSize:11,fontFamily:FB,fontWeight:600}}>
              {mods().includes(uid)?(pl?'🛡️ Usuń moderatora':'🛡️ Remove mod'):(pl?'🛡️ Nadaj moderatora':'🛡️ Make mod')}
            </button>
          </>)}
        </div>)}
      </div>
    </div>
  );
}

/* ── USER PROFILE FULL PAGE ─────────────────────────────────── */
function UserProfileFullView({C,lang,uid,username,pub,onClose,profData,sess,onOpenDMUser}){
  const userPub=pub.filter(r=>r.authorId===uid);
  const totalLikes=userPub.reduce((s,r)=>s+(r.likes?.length||0),0);
  const avgRatingVals=userPub.flatMap(r=>Object.values(r.ratings||{}));
  const avgRating=avgRatingVals.length?(avgRatingVals.reduce((a,b)=>a+b,0)/avgRatingVals.length).toFixed(1):null;
  const remoteTier=userPub.find(r=>r.authorTier)?.authorTier||'free';
  const remoteTierMeta=TIERS[remoteTier]||TIERS.free;
  const pl=lang==='pl';
  const [remoteProf,setRemoteProf]=useState(()=>normalizeProfileMeta(profData||{}));
  const [loading,setLoading]=useState(false);
  const [loadErr,setLoadErr]=useState('');
  useEffect(()=>{
    let mounted=true;
    if(profData){
      setRemoteProf(normalizeProfileMeta(profData));
      setLoadErr('');
      return()=>{mounted=false;};
    }
    if(!uid){
      setLoadErr(pl?'Nie można otworzyć profilu bez identyfikatora użytkownika.':'Cannot open profile without user id.');
      return()=>{mounted=false;};
    }
    setLoading(true);
    setLoadErr('');
    getProfileMeta(uid)
      .then(d=>{if(mounted)setRemoteProf(normalizeProfileMeta(d||{}));})
      .catch(()=>{if(mounted)setLoadErr(pl?'Nie udało się pobrać danych profilu.':'Could not fetch profile data.');})
      .finally(()=>{if(mounted)setLoading(false);});
    return()=>{mounted=false;};
  },[profData,uid,pl]);
  const normalizedProf=normalizeProfileMeta(remoteProf||{});
  const displayTierLabel=remoteTier==='family'?'':remoteTierMeta.label;
  const targetIsAdmin=!!normalizedProf?.isAdmin;
  const mods=()=>{try{return JSON.parse(localStorage.getItem('kai_moderators')||'[]');}catch{return[];}};
  const socialLinks=normalizedProf.socialLinks||{};
  const socialItems=[
    socialLinks.instagram?{id:'ig',label:'Instagram',icon:'📷',href:normalizeExtUrl(socialLinks.instagram)}:null,
    socialLinks.tiktok?{id:'tt',label:'TikTok',icon:'🎵',href:normalizeExtUrl(socialLinks.tiktok)}:null,
    socialLinks.website?{id:'web',label:pl?'Strona':'Website',icon:'🔗',href:normalizeExtUrl(socialLinks.website)}:null,
  ].filter(Boolean);
  const publicCollections=Array.isArray(normalizedProf.publicCollections)?normalizedProf.publicCollections:[];
  const [followBusy,setFollowBusy]=useState(false);
  const isMe=sess?.id===uid;
  const isFollowing=Array.isArray(normalizedProf?.followers)?normalizedProf.followers.includes(sess?.id):false;
  const followerCount=(normalizedProf?.followers||[]).length;
  const toggleFollow=async()=>{
    if(!sess?.id||!uid||isMe||followBusy)return;
    setFollowBusy(true);
    const nextFollow=!isFollowing;
    try{
      const { nextActorMeta, nextTargetMeta }=await updateFollowRelation({actorUserId:sess.id,targetUserId:uid,follow:nextFollow});
      saveProfApp(normalizeProfileMeta(nextActorMeta),sess.id);
      const nextFollowers=Array.isArray(nextTargetMeta?.followers)?nextTargetMeta.followers:[];
      setRemoteProf(prev=>normalizeProfileMeta({...prev,followers:nextFollowers}));
    }finally{
      setFollowBusy(false);
    }
  };
  return(
    <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.92)',zIndex:1000,display:'flex',flexDirection:'column'}}>
      <div style={{background:C.card,borderBottom:`1px solid ${C.bd}`,padding:'12px 20px',display:'flex',alignItems:'center',gap:12,flexShrink:0}}>
        <button onClick={onClose} style={{background:`${C.am}18`,color:C.am,border:`1px solid ${C.am}44`,borderRadius:8,padding:'6px 14px',cursor:'pointer',fontWeight:700,fontSize:13,fontFamily:FB}}>← {pl?'Wróć':'Back'}</button>
        <span style={{fontFamily:FT,fontSize:16,color:C.tx}}>{pl?'Profil użytkownika':'User Profile'}</span>
        {!isMe&&<div style={{marginLeft:'auto',display:'flex',gap:8}}>
          <button onClick={toggleFollow} disabled={followBusy} style={{background:isFollowing?`${C.gr}18`:`${C.am}18`,color:isFollowing?C.gr:C.am,border:`1px solid ${isFollowing?C.gr+'44':C.am+'44'}`,borderRadius:8,padding:'6px 10px',cursor:followBusy?'not-allowed':'pointer',fontWeight:700,fontSize:12,fontFamily:FB}}>
            {followBusy?(pl?'...':'...'):(isFollowing?(pl?'✓ Obserwujesz':'✓ Following'):(pl?'＋ Obserwuj':'＋ Follow'))}
          </button>
          <button onClick={()=>onOpenDMUser&&onOpenDMUser({id:uid,username,starterText:pl?'Cześć! Świetny profil — chętnie wymienię się pomysłami na przepisy 👨‍🍳':'Hi! Great profile — happy to exchange recipe ideas 👨‍🍳'})} style={{background:`${C.bl}14`,color:C.bl,border:`1px solid ${C.bl}33`,borderRadius:8,padding:'6px 10px',cursor:'pointer',fontWeight:700,fontSize:12,fontFamily:FB}}>
            {pl?'✉️ PW':'✉️ DM'}
          </button>
        </div>}
      </div>
      <div style={{flex:1,overflowY:'auto',padding:'16px',maxWidth:820,margin:'0 auto',width:'100%'}}>
        {loading&&<div style={{background:`${C.bl}14`,border:`1px solid ${C.bl}33`,borderRadius:9,padding:'9px 12px',color:C.bl,fontSize:13,marginBottom:12}}>⏳ {pl?'Ładowanie profilu...':'Loading profile...'}</div>}
        {!!loadErr&&<div style={{background:`${C.rd}14`,border:`1px solid ${C.rd}33`,borderRadius:9,padding:'9px 12px',color:C.rd,fontSize:13,marginBottom:12}}>{loadErr}</div>}
        <div style={{marginBottom:18}}>
          <ProfileHeroCard C={C} lang={lang} username={username||'User'} profile={normalizedProf} tierLabel={displayTierLabel} tierColor={remoteTierMeta.color} isAdmin={targetIsAdmin} isModerator={mods().includes(uid)} isFamily={remoteTier==='family'} stats={{recipes:userPub.length,likes:totalLikes,rating:avgRating||'—'}}/>
          <div style={{display:'flex',justifyContent:'center',marginTop:8}}>
            <span style={{fontSize:11,color:C.mu,background:C.dim,border:`1px solid ${C.bd}`,borderRadius:999,padding:'4px 10px'}}>👥 {followerCount} {pl?'obserwujących':'followers'}</span>
          </div>
          {socialItems.length>0&&<div style={{display:'flex',flexWrap:'wrap',gap:7,justifyContent:'center',marginTop:9}}>
            {socialItems.map(s=><a key={s.id} href={s.href} target="_blank" rel="noreferrer" style={{fontSize:11,color:C.bl,background:`${C.bl}12`,border:`1px solid ${C.bl}33`,borderRadius:999,padding:'4px 10px',textDecoration:'none'}}>
              {s.icon} {s.label}
            </a>)}
          </div>}
        </div>
        {(normalizedProf.featuredRecipeIds||[]).length>0&&(
          <div style={{marginBottom:14}}>
            <div style={{fontFamily:FT,fontSize:14,color:C.tx,marginBottom:8}}>{pl?'⭐ Wyróżnione przepisy':'⭐ Featured recipes'}</div>
            <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(180px,1fr))',gap:10}}>
              {(normalizedProf.featuredRecipeIds||[])
                .map(id=>userPub.find(r=>r.id===id))
                .filter(Boolean)
                .slice(0,3+Math.max(0,Number(normalizedProf.showcaseSlotsBonus||0)))
                .map(r=><div key={r.id} style={{background:C.card,border:`1px solid ${C.bd}`,borderRadius:10,padding:'8px 10px'}}>
                  <div style={{fontWeight:700,fontSize:12,color:C.tx,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{getRecipeTitleForLang(r,lang)}</div>
                  <div style={{fontSize:10,color:C.mu,marginTop:4}}>⏱ {r.timeMinutes}m · ❤️ {r.likes?.length||0} · ★ {avgR(r.ratings)||'—'}</div>
                </div>)}
            </div>
          </div>
        )}
        {publicCollections.length>0&&(
          <div style={{marginBottom:14}}>
            <div style={{fontFamily:FT,fontSize:14,color:C.tx,marginBottom:8}}>{pl?'📚 Publiczne kolekcje':'📚 Public collections'}</div>
            <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(210px,1fr))',gap:10}}>
              {publicCollections.map(col=>{
                const recs=(col.recipeIds||[]).map(id=>userPub.find(r=>r.id===id)).filter(Boolean);
                return(
                  <div key={col.id||col.name} style={{background:C.card,border:`1px solid ${C.bd}`,borderRadius:10,padding:'8px 10px'}}>
                    <div style={{fontWeight:700,fontSize:12,color:C.tx,marginBottom:4,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{col.name||'Collection'}</div>
                    {recs.length===0
                      ?<div style={{fontSize:10,color:C.mu}}>{pl?'Brak publicznych przepisów w kolekcji.':'No public recipes in this collection.'}</div>
                      :<div style={{display:'flex',flexDirection:'column',gap:4}}>
                        {recs.slice(0,3).map(r=><div key={r.id} style={{fontSize:11,color:C.tx,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>• {getRecipeTitleForLang(r,lang)}</div>)}
                      </div>}
                  </div>
                );
              })}
            </div>
          </div>
        )}
        {userPub.length===0
          ?<div style={{textAlign:'center',color:C.mu,padding:40,fontSize:14}}>{pl?'Brak publicznych przepisów.':'No public recipes yet.'}</div>
          :<div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(200px,1fr))',gap:12}}>
            {userPub.map(r=><div key={r.id} style={{background:C.card,border:`1px solid ${C.bd}`,borderRadius:12,overflow:'hidden'}}>
              {r.photo?<img src={r.photo} alt="" style={{width:'100%',height:110,objectFit:'cover'}}/>:<div style={{height:60,background:C.dim,display:'flex',alignItems:'center',justifyContent:'center',fontSize:32}}>{ME[r.meatType]||'🍽️'}</div>}
              <div style={{padding:'10px 12px'}}>
                <div style={{fontWeight:600,fontSize:13,color:C.tx,marginBottom:4,lineHeight:1.3}}>{r.title}</div>
                <div style={{fontSize:11,color:C.mu}}>⏱{r.timeMinutes}m · ❤️{r.likes?.length||0} · ★{avgR(r.ratings)||'—'}</div>
              </div>
            </div>)}
          </div>
        }
      </div>
    </div>
  );
}

/* ── PERK SHOP MODAL ────────────────────────────────────────── */
function PerkPreviewTooltip({C,perk,sess}){
  if(!perk)return null;
  const nick=sess?.username||'Nick';
  if(perk.effect==='avatar'){
    return(<div style={{background:C.card,border:`1px solid ${C.bd}`,borderRadius:10,padding:'10px 14px',textAlign:'center',minWidth:110,boxShadow:'0 4px 20px rgba(0,0,0,0.4)'}}>
      <div style={{width:54,height:54,borderRadius:'50%',background:C.dim,display:'flex',alignItems:'center',justifyContent:'center',fontSize:32,margin:'0 auto 6px'}}>{perk.value}</div>
      <div style={{fontSize:11,color:C.tx,fontWeight:600}}>{nick}</div>
    </div>);
  }
  if(perk.effect==='nick_color'){
    return(<div style={{background:C.card,border:`1px solid ${C.bd}`,borderRadius:10,padding:'10px 14px',textAlign:'center',minWidth:110,boxShadow:'0 4px 20px rgba(0,0,0,0.4)'}}>
      <div style={{fontSize:15,fontWeight:800,color:perk.value}}>{nick}</div>
      <div style={{fontSize:9,color:C.mu,marginTop:4}}>podgląd koloru nicka</div>
    </div>);
  }
  if(perk.effect==='nick_anim'){
    const animMap={galaxy:{animation:'galaxyNick 6s linear infinite',display:'inline-block'},fire:{animation:'fireNick 3s ease-in-out infinite alternate',display:'inline-block'}};
    return(<div style={{background:C.card,border:`1px solid ${C.bd}`,borderRadius:10,padding:'10px 14px',textAlign:'center',minWidth:110,boxShadow:'0 4px 20px rgba(0,0,0,0.4)'}}>
      <div style={{fontSize:15,fontWeight:800,color:C.am,...(animMap[perk.value]||{})}}>{nick}</div>
      <div style={{fontSize:9,color:C.mu,marginTop:4}}>animacja: {perk.value}</div>
    </div>);
  }
  if(perk.effect==='theme'){
    const th=PROF_PAGE_THEMES[perk.value];
    return(<div style={{background:C.card,border:`1px solid ${C.bd}`,borderRadius:10,padding:'8px',minWidth:110,boxShadow:'0 4px 20px rgba(0,0,0,0.4)'}}>
      <div style={{borderRadius:7,height:42,background:th?.bg||C.dim,display:'flex',alignItems:'center',justifyContent:'center',fontSize:18}}>{th?th.icon:perk.icon}</div>
      <div style={{fontSize:10,color:C.tx,textAlign:'center',marginTop:5,fontWeight:600}}>{th?.name||perk.name}</div>
    </div>);
  }
  if(perk.effect==='badge_unlock'){
    return(<div style={{background:C.card,border:`1px solid ${C.bd}`,borderRadius:10,padding:'10px 14px',textAlign:'center',minWidth:90,boxShadow:'0 4px 20px rgba(0,0,0,0.4)'}}>
      <div style={{fontSize:34}}>{perk.icon}</div>
      <div style={{fontSize:10,color:C.mu,marginTop:4}}>{perk.name}</div>
    </div>);
  }
  if(perk.effect==='profile_frame'){
    return(<div style={{background:C.card,border:`2px solid ${perk.value==='gold'?'rgba(255,215,120,0.8)':'rgba(248,113,113,0.75)'}`,borderRadius:12,padding:'10px 14px',textAlign:'center',minWidth:120,boxShadow:'0 4px 20px rgba(0,0,0,0.4)'}}>
      <div style={{fontSize:28,marginBottom:4}}>👨‍🍳</div>
      <div style={{fontSize:10,color:C.tx,fontWeight:700}}>{perk.name}</div>
    </div>);
  }
  if(perk.effect==='profile_accent'){
    const accent=perk.value==='arcane'
      ?{bg:'rgba(167,139,250,0.16)',bd:'rgba(167,139,250,0.45)',tx:'#c4b5fd'}
      :{bg:'rgba(248,113,113,0.16)',bd:'rgba(248,113,113,0.45)',tx:'#fda4af'};
    return(<div style={{background:C.card,border:`1px solid ${C.bd}`,borderRadius:10,padding:'10px 12px',minWidth:130,boxShadow:'0 4px 20px rgba(0,0,0,0.4)'}}>
      <div style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:4}}>
        {[1,2,3].map(i=><div key={i} style={{background:accent.bg,border:`1px solid ${accent.bd}`,borderRadius:7,padding:'5px 0',textAlign:'center',fontSize:10,color:accent.tx}}>99</div>)}
      </div>
      <div style={{fontSize:10,color:C.mu,marginTop:6,textAlign:'center'}}>{perk.name}</div>
    </div>);
  }
  if(perk.effect==='showcase_slots'){
    return(<div style={{background:C.card,border:`1px solid ${C.bd}`,borderRadius:10,padding:'10px 12px',minWidth:130,boxShadow:'0 4px 20px rgba(0,0,0,0.4)',textAlign:'center'}}>
      <div style={{fontSize:24,marginBottom:4}}>⭐ ⭐ ⭐ ⭐ ⭐</div>
      <div style={{fontSize:10,color:C.tx,fontWeight:700}}>Showcase +{perk.value}</div>
    </div>);
  }
  if(perk.effect==='emblem_unlock'){
    return(<div style={{background:C.card,border:`1px solid ${C.bd}`,borderRadius:10,padding:'10px 14px',textAlign:'center',minWidth:110,boxShadow:'0 4px 20px rgba(0,0,0,0.4)'}}>
      <div style={{fontSize:28,marginBottom:2}}>Chef {perk.icon}</div>
      <div style={{fontSize:10,color:C.mu}}>{perk.name}</div>
    </div>);
  }
  return null;
}
const PERK_RARITY_META={
  common:{pl:'Common',en:'Common',color:'#94a3b8'},
  rare:{pl:'Rare',en:'Rare',color:'#60a5fa'},
  epic:{pl:'Epic',en:'Epic',color:'#a78bfa'},
  legendary:{pl:'Legendary',en:'Legendary',color:'#f59e0b'},
};
function getPerkRarity(perk){
  if(perk.rarity)return perk.rarity;
  if((perk.price||0)>=8)return 'legendary';
  if((perk.price||0)>=6)return 'epic';
  if((perk.price||0)>=5)return 'rare';
  return 'common';
}
function PerkShopMdl({C,t,lang,sess,onClose,onBought,embedded,onPreviewPerkChange}){
  const [shop,setShopState]=useState(getShop);
  const [tab,setTab]=useState('all');
  const [buying,setBuying]=useState(null);
  const [msg,setMsg]=useState('');
  const PERK_NAME_EN={
    av_chef2:'Chef Royale 👨‍🍳',av_ramen:'Ramen Master 🍜',av_star:'Star Cook ⭐',av_fire:'Fire Chef 🔥',av_crown:'Crown Chef 👑',
    nick_gold:'Golden Nick ✨',nick_neon:'Neon Nick 💚',nick_galaxy:'Galaxy 🌌',nick_fire_anim:'Fire Anim 🔥',
    th_autumn:'Autumn 🍂',th_winter:'Winter ❄️',th_italian:'Italian Cuisine 🍕',th_street:'Street Food 🌮',th_finedining:'Fine Dining 🍷',th_asian:'Asian 🍜',th_desserts:'Desserts 🍰',th_grill:'Grill 🔥',
    badge_chef:'Badge: Chef Pro 🍴',badge_foodie:'Badge: Foodie 🌮',
    frame_gold:'Frame: Gold 🟨',frame_ember:'Frame: Ember 🔥',
    accent_crimson:'Accent: Crimson ❤️',accent_arcane:'Accent: Arcane ✨',
    showcase_plus:'Showcase+ ⭐',emblem_season:'Season Emblem 🍃',
  };
  const PERK_DESC_EN={
    av_chef2:'Exclusive chef avatar',av_ramen:'Ramen master avatar',av_star:'Cooking star avatar',av_fire:'Fire kitchen avatar',av_crown:'Kitchen king - limited',
    nick_gold:'Gold color with shimmer',nick_neon:'Green neon color',nick_galaxy:'Galaxy animation',nick_fire_anim:'Flame animation',
    th_autumn:'Warm autumn colors',th_winter:'Cool winter vibe',th_italian:'Italian red and green vibe',th_street:'Street energetic style',th_finedining:'Elegant black and gold',th_asian:'Asian neon vibe',th_desserts:'Sweet pink theme',th_grill:'Fire and smoke on dark',
    badge_chef:'Exclusive chef badge',badge_foodie:'Foodie badge',
    frame_gold:'Elegant golden profile frame',frame_ember:'Burning profile frame',
    accent_crimson:'Crimson interface accents',accent_arcane:'Arcane premium accents',
    showcase_plus:'Unlock +2 showcase slots',emblem_season:'Seasonal emblem next to nickname',
  };
  const PKG_NAME_EN={
    pkg_zloty_kucharz:'Golden Chef 👑',
    pkg_neonowy_street:'Neon Street 💚',
    pkg_gwiezdny_kucharz:'Star Chef 🌌',
    pkg_jesienny_ramen:'Autumn Ramen 🍜',
    pkg_ogien_i_dym:'Fire & Smoke 🔥',
  };
  const PKG_DESC_EN={
    pkg_zloty_kucharz:'Crown Chef + Golden Nick + Chef Pro Badge - save ~3 PLN',
    pkg_neonowy_street:'Fire Chef + Neon Nick + Street Food Theme - save ~2 PLN',
    pkg_gwiezdny_kucharz:'Star Cook + Galaxy Nick + Asian Theme - save ~2 PLN',
    pkg_jesienny_ramen:'Ramen Master + Autumn Theme + Foodie Badge - save ~2 PLN',
    pkg_ogien_i_dym:'Chef Royale + Fire Anim Nick + Grill Theme - save ~2 PLN',
  };
  const cats=lang==='pl'
    ?[['all','🛒 Wszystko'],['avatar','🧑 Avatary'],['nick','✨ Nick'],['theme','🎨 Tematy'],['badge',"🏅 Badge'e"],['profile','🛡️ Profil']]
    :[['all','🛒 All'],['avatar','🧑 Avatars'],['nick','✨ Nick'],['theme','🎨 Themes'],['badge','🏅 Badges'],['profile','🛡️ Profile']];
  const shopUi=lang==='pl'
    ?{info:'💡 Każdy perk możesz kupić raz. Płatności są symulowane (wersja demo).',packs:'🎁 Pakiety (najlepsza cena)',owned:'✓ Posiadasz',buyPkg:'Kup pakiet',buy:'Kup',already:'Posiadasz już ten perk.',bought:'✓ Kupiono:',boughtPkg:'✓ Kupiono pakiet:',confirmBuy:'Kup',confirmFor:'za',confirmDemo:'(Demo: symulacja płatności)',activateHint:'Aktywuj w Profil -> Personalizacja'}
    :{info:'💡 Each perk can be bought once. Payments are simulated (demo version).',packs:'🎁 Packages (best value)',owned:'✓ Owned',buyPkg:'Buy package',buy:'Buy',already:'You already own this perk.',bought:'✓ Purchased:',boughtPkg:'✓ Package purchased:',confirmBuy:'Buy',confirmFor:'for',confirmDemo:'(Demo: payment simulation)',activateHint:'Activate in Profile -> Personalization'};
  const isFamilyTier=getTier(sess)==='family';
  const [selectedPerk,setSelectedPerk]=useState(null);
  const [selectedByCategory,setSelectedByCategory]=useState({});
  const [recentlyBought,setRecentlyBought]=useState(()=>{
    try{return JSON.parse(sessionStorage.getItem('kai_recent_perks')||'[]')||[];}catch{return[];}
  });
  const markRecentlyBought=id=>{
    setRecentlyBought(prev=>{
      const next=Array.from(new Set([id,...(prev||[])])).slice(0,8);
      try{sessionStorage.setItem('kai_recent_perks',JSON.stringify(next));}catch{}
      return next;
    });
  };
  const canBuyPerk=id=>{
    if(isFamilyTier)return false;
    const cnt=shop[id]||0;
    return cnt<1;
  };
  const getPerkCategoryKey=perk=>{
    if(!perk)return 'misc';
    if(perk.effect==='profile_frame')return 'frame';
    if(perk.effect==='profile_accent')return 'accent';
    if(perk.effect==='showcase_slots')return 'showcase';
    if(perk.effect==='emblem_unlock')return 'emblem';
    if(perk.effect==='theme')return 'theme';
    if(perk.effect==='avatar')return 'avatar';
    if(perk.effect==='nick_color'||perk.effect==='nick_animation')return 'nick';
    if(perk.effect==='badge_unlock')return 'badge';
    return perk.cat||'misc';
  };
  const cartLabelMap=lang==='pl'
    ?{frame:'Ramka',accent:'Akcent',showcase:'Showcase',emblem:'Emblemat',theme:'Motyw',avatar:'Avatar',nick:'Nick',badge:'Odznaka',misc:'Inne'}
    :{frame:'Frame',accent:'Accent',showcase:'Showcase',emblem:'Emblem',theme:'Theme',avatar:'Avatar',nick:'Nickname',badge:'Badge',misc:'Other'};
  const selectedIds=Object.values(selectedByCategory).filter(Boolean);
  const selectedPerks=selectedIds.map(id=>PERKS.find(p=>p.id===id)).filter(Boolean);
  const missingSelectedPerks=selectedPerks.filter(perk=>canBuyPerk(perk.id));
  const bundleTotal=missingSelectedPerks.reduce((sum,perk)=>sum+Number(perk.price||0),0);
  useEffect(()=>{
    if(typeof onPreviewPerkChange==='function')onPreviewPerkChange(selectedPerk||null);
  },[selectedPerk,onPreviewPerkChange]);
  useEffect(()=>{
    if(!sess?.id)return;
    (async()=>{
      try{
        const serverPerks=await getUserPerks(sess.id);
        if(!serverPerks.length)return;
        const local=getShop(sess.id);
        const merged={...local};
        serverPerks.forEach(id=>{merged[id]=1;});
        saveShop(merged,sess.id);
        setShopState({...merged});
      }catch{}
    })();
  },[sess?.id]);
  const syncPerkToProfile=async(perk)=>{
    if(!sess?.id)return;
    try{
      const prof=getProfApp(sess.id);
      const purchasedPerks={...(prof.purchasedPerks||{}),[perk.id]:1};
      if(perk.effect==='nick_color'){prof.color=perk.value;saveProfApp(prof,sess.id);await updateProfileMeta(sess.id,prof).catch(()=>{});}
      else if(perk.effect==='avatar'){const avs=prof.unlockedAvatars||[];if(!avs.includes(perk.value)){prof.unlockedAvatars=[...avs,perk.value];saveProfApp(prof,sess.id);await updateProfileMeta(sess.id,prof).catch(()=>{});}}
      else if(perk.effect==='theme'){const ths=prof.unlockedThemes||[];if(!ths.includes(perk.value)){prof.unlockedThemes=[...ths,perk.value];saveProfApp(prof,sess.id);await updateProfileMeta(sess.id,prof).catch(()=>{});}}
      else if(perk.effect==='badge_unlock'){const bds=prof.unlockedBadges||[];if(!bds.includes(perk.value)){prof.unlockedBadges=[...bds,perk.value];saveProfApp(prof,sess.id);await updateProfileMeta(sess.id,prof).catch(()=>{});}}
      else if(perk.effect==='profile_frame'){const frs=prof.unlockedFrames||[];if(!frs.includes(perk.value)){prof.unlockedFrames=[...frs,perk.value];saveProfApp(prof,sess.id);await updateProfileMeta(sess.id,prof).catch(()=>{});}}
      else if(perk.effect==='profile_accent'){const acs=prof.unlockedAccents||[];if(!acs.includes(perk.value)){prof.unlockedAccents=[...acs,perk.value];saveProfApp(prof,sess.id);await updateProfileMeta(sess.id,prof).catch(()=>{});}}
      else if(perk.effect==='showcase_slots'){prof.showcaseSlotsBonus=Math.max(0,Number(prof.showcaseSlotsBonus||0),Number(perk.value||0));saveProfApp(prof,sess.id);await updateProfileMeta(sess.id,prof).catch(()=>{});}
      else if(perk.effect==='emblem_unlock'){const ems=prof.unlockedEmblems||[];if(!ems.includes(perk.value)){prof.unlockedEmblems=[...ems,perk.value];}if(!prof.profileEmblem||prof.profileEmblem==='none')prof.profileEmblem=perk.value;saveProfApp(prof,sess.id);await updateProfileMeta(sess.id,prof).catch(()=>{});}
      prof.purchasedPerks=purchasedPerks;
      saveProfApp(prof,sess.id);
      await updateProfileMeta(sess.id,prof).catch(()=>{});
    }catch(e){}
  };
  const doBuy=async(perk)=>{
    if(!canBuyPerk(perk.id)){setMsg(shopUi.already);setTimeout(()=>setMsg(''),3000);return;}
    setBuying(perk.id);
    await new Promise(r=>setTimeout(r,900));
    const perkName=lang==='en'?(PERK_NAME_EN[perk.id]||perk.name):perk.name;
    const ok=window.confirm(`${shopUi.confirmBuy} "${perkName}" ${shopUi.confirmFor} ${perk.price} zł?\n${shopUi.confirmDemo}`);
    if(ok){
      buyPerk(perk.id,1,sess?.id);
      if(sess?.id){try{await grantUserPerk(sess.id,perk.id,'shop');}catch{}}
      setShopState({...getShop(sess.id)});
      markRecentlyBought(perk.id);
      setMsg(`${shopUi.bought} ${perkName} · ${shopUi.activateHint}`);
      await syncPerkToProfile(perk);
      onBought&&onBought();
    }
    setBuying(null);setTimeout(()=>setMsg(''),4500);
  };
  const doBuyBundle=async()=>{
    if(!missingSelectedPerks.length){
      setMsg(lang==='pl'?'Brak nowych elementów do kupienia w zestawie.':'No new items in the selected bundle.');
      setTimeout(()=>setMsg(''),3500);
      return;
    }
    const names=missingSelectedPerks.map(perk=>lang==='en'?(PERK_NAME_EN[perk.id]||perk.name):perk.name).join(', ');
    setBuying('bundle_checkout');
    await new Promise(r=>setTimeout(r,500));
    const ok=window.confirm(`${lang==='pl'?'Kup wybrany zestaw':'Buy selected bundle'} (${missingSelectedPerks.length}) ${shopUi.confirmFor} ${bundleTotal} zł?\n${shopUi.confirmDemo}\n${lang==='pl'?'Elementy':'Items'}: ${names}`);
    if(ok){
      for(const perk of missingSelectedPerks){
        buyPerk(perk.id,1,sess?.id);
        if(sess?.id){try{await grantUserPerk(sess.id,perk.id,'shop');}catch{}}
        markRecentlyBought(perk.id);
        await syncPerkToProfile(perk);
      }
      setShopState({...getShop(sess.id)});
      setMsg(`${lang==='pl'?'✓ Kupiono zestaw:':'✓ Bundle purchased:'} ${missingSelectedPerks.length} · ${shopUi.activateHint}`);
      onBought&&onBought();
    }
    setBuying(null);
    setTimeout(()=>setMsg(''),4500);
  };
  const doBuyPkg=async(pkg)=>{
    setBuying(pkg.id);
    await new Promise(r=>setTimeout(r,900));
    const pkgName=lang==='en'?(PKG_NAME_EN[pkg.id]||pkg.name):pkg.name;
    const ok=window.confirm(`${shopUi.confirmBuy} "${pkgName}" ${shopUi.confirmFor} ${pkg.price} zł?\n${shopUi.confirmDemo}\n${lang==='pl'?'Zawiera':'Includes'}: ${pkg.perks.join(', ')}`);
    if(ok){
      const newlyBought=[];
      for(const id of pkg.perks){
        const alreadyOwned=(getShop(sess.id)[id]||0)>0;
        if(alreadyOwned) continue;
        buyPerk(id,1,sess?.id);
        newlyBought.push(id);
        if(sess?.id){try{await grantUserPerk(sess.id,id,'package');}catch{}}
      }
      setShopState({...getShop(sess.id)});
      newlyBought.forEach(markRecentlyBought);
      setMsg(`${shopUi.boughtPkg} ${pkgName} · ${shopUi.activateHint}`);
      for(const id of pkg.perks){const p=PERKS.find(x=>x.id===id);if(p)await syncPerkToProfile(p);}
      onBought&&onBought();
    }
    setBuying(null);setTimeout(()=>setMsg(''),4500);
  };
  const filtered=tab==='all'?PERKS:PERKS.filter(p=>p.cat===tab);
  const inner=(<div style={{padding:'10px 14px'}}>
    <div style={{marginBottom:10,background:`${C.am}12`,border:`1px solid ${C.am}33`,borderRadius:8,padding:'8px 12px',fontSize:12,color:C.am}}>
      {isFamilyTier
        ?(lang==='pl'
          ?'🔓 Tier Rodzina: wszystkie perki i pakiety są odblokowane bez limitu.'
          :'🔓 Family tier: all perks and packages are unlocked with no limits.')
        :shopUi.info}
    </div>
    <div style={{marginBottom:14}}>
      <div style={{fontSize:10,color:C.mu,textTransform:'uppercase',letterSpacing:'0.08em',marginBottom:7}}>{shopUi.packs}</div>
      <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
        {PERK_PACKAGES.map(pkg=>{
          const allOwned=isFamilyTier||pkg.perks.every(id=>(shop[id]||0)>0);
          return(<div key={pkg.id} style={{flex:'1 1 180px',background:C.dim,border:`1px solid ${allOwned?C.gr+'44':C.bd}`,borderRadius:10,padding:'12px',position:'relative'}}>
            <div style={{fontSize:22,marginBottom:4}}>{pkg.icon}</div>
            <div style={{fontWeight:700,fontSize:13,color:C.tx,marginBottom:2}}>{lang==='en'?(PKG_NAME_EN[pkg.id]||pkg.name):pkg.name}</div>
            <div style={{fontSize:11,color:C.mu,marginBottom:8,lineHeight:1.4}}>{lang==='en'?(PKG_DESC_EN[pkg.id]||pkg.desc):pkg.desc}</div>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
              <span style={{fontWeight:800,fontSize:15,color:C.am}}>{pkg.price} zł</span>
              <button disabled={allOwned||buying===pkg.id} onClick={()=>doBuyPkg(pkg)} style={{background:allOwned?`${C.gr}22`:C.am,color:allOwned?C.gr:'#000',border:`1px solid ${allOwned?C.gr+'44':'transparent'}`,borderRadius:7,padding:'5px 11px',cursor:allOwned?'default':'pointer',fontSize:12,fontWeight:700,fontFamily:FB}}>{buying===pkg.id?'...':allOwned?shopUi.owned:shopUi.buyPkg}</button>
            </div>
          </div>);
        })}
      </div>
    </div>
    <div style={{display:'flex',gap:0,borderBottom:`1px solid ${C.bd}`,marginBottom:10,overflowX:'auto'}}>
      {cats.map(([id,lb])=><button key={id} onClick={()=>setTab(id)} style={{padding:'5px 11px',background:'none',border:'none',borderBottom:`2px solid ${tab===id?C.am:'transparent'}`,color:tab===id?C.am:C.mu,cursor:'pointer',fontSize:11,fontWeight:600,fontFamily:FB,whiteSpace:'nowrap'}}>{lb}</button>)}
    </div>
    <div style={{fontSize:10,color:C.mu,marginBottom:8}}>{lang==='pl'?'Kliknij kartę, aby ustawić podgląd i dodać do zestawu. W każdej kategorii możesz mieć 1 wybrany perk.':'Click a card to preview and add it to your set. You can keep one selected perk per category.'}</div>
    {!!selectedPerk&&<div style={{marginBottom:10,background:C.card,border:`1px solid ${C.bd}`,borderRadius:10,padding:'10px 12px',display:'flex',alignItems:'center',gap:10}}>
      <PerkPreviewTooltip C={C} perk={PERKS.find(p=>p.id===selectedPerk)} sess={sess}/>
      <div>
        <div style={{fontSize:11,color:C.mu,marginBottom:2,textTransform:'uppercase',letterSpacing:'0.08em'}}>{lang==='pl'?'Podgląd perka':'Perk preview'}</div>
        <div style={{fontSize:13,color:C.tx,fontWeight:700}}>{lang==='en'?(PERK_NAME_EN[selectedPerk]||PERKS.find(p=>p.id===selectedPerk)?.name):PERKS.find(p=>p.id===selectedPerk)?.name}</div>
      </div>
    </div>}
    <div style={{marginBottom:10,background:C.card,border:`1px solid ${C.bd}`,borderRadius:10,padding:'9px 11px'}}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,marginBottom:6}}>
        <div style={{fontSize:11,color:C.mu,textTransform:'uppercase',letterSpacing:'0.08em'}}>{lang==='pl'?'Twój zestaw':'Your bundle'}</div>
        <div style={{fontSize:12,color:C.am,fontWeight:800}}>{bundleTotal} zł</div>
      </div>
      {selectedPerks.length===0
        ?<div style={{fontSize:11,color:C.mu}}>{lang==='pl'?'Brak wybranych perków.':'No perks selected yet.'}</div>
        :<div style={{display:'grid',gap:5}}>
          {selectedPerks.map(perk=>{
            const catKey=getPerkCategoryKey(perk);
            const owned=!canBuyPerk(perk.id);
            return <div key={perk.id} style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,background:C.dim,border:`1px solid ${owned?C.gr+'44':C.bd}`,borderRadius:7,padding:'5px 8px'}}>
              <div style={{fontSize:11,color:C.tx,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>
                <span style={{color:C.mu}}>{cartLabelMap[catKey]||cartLabelMap.misc}:</span> {lang==='en'?(PERK_NAME_EN[perk.id]||perk.name):perk.name}
              </div>
              <div style={{fontSize:10,color:owned?C.gr:C.am,fontWeight:700}}>{owned?(lang==='pl'?'POSIADASZ':'OWNED'):`${perk.price} zł`}</div>
            </div>;
          })}
        </div>}
      <button disabled={!selectedPerks.length||buying==='bundle_checkout'} onClick={doBuyBundle} style={{marginTop:8,background:selectedPerks.length?C.am:C.dim,color:selectedPerks.length?'#000':C.mu,border:'none',borderRadius:7,padding:'7px 10px',cursor:selectedPerks.length?'pointer':'default',fontSize:11,fontWeight:700,fontFamily:FB,width:'100%'}}>
        {buying==='bundle_checkout'?'...':(lang==='pl'?'Kup cały zestaw':'Buy full bundle')}
      </button>
    </div>
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(160px,1fr))',gap:7,maxHeight:320,overflowY:'auto'}}>
      {filtered.map(perk=>{
        const owned=isFamilyTier||(shop[perk.id]||0)>0;
        const fresh=recentlyBought.includes(perk.id);
        const rarity=getPerkRarity(perk);
        const rarityMeta=PERK_RARITY_META[rarity]||PERK_RARITY_META.common;
        const catKey=getPerkCategoryKey(perk);
        const selectedInCat=selectedByCategory[catKey]===perk.id;
        return(<div key={perk.id} onClick={()=>{setSelectedPerk(perk.id);setSelectedByCategory(prev=>({...prev,[catKey]:perk.id}));}} style={{background:C.dim,border:`1px solid ${selectedInCat?C.am:owned?C.gr+'33':C.bd}`,borderRadius:9,padding:'10px 10px 8px',position:'relative',cursor:'pointer',animation:fresh?'profileHeroIn .35s ease-out':'none',boxShadow:fresh?'0 0 0 1px rgba(245,158,11,0.35), 0 0 16px rgba(245,158,11,0.22)':'none'}}>
          {fresh&&<div style={{position:'absolute',top:7,left:7,fontSize:9,fontWeight:700,color:C.am,background:`${C.am}22`,border:`1px solid ${C.am}55`,borderRadius:10,padding:'1px 6px'}}>{lang==='pl'?'NOWE':'NEW'}</div>}
          <div style={{position:'absolute',top:7,right:7,fontSize:9,fontWeight:700,color:rarityMeta.color,background:`${rarityMeta.color}22`,border:`1px solid ${rarityMeta.color}55`,borderRadius:10,padding:'1px 6px'}}>{lang==='pl'?rarityMeta.pl:rarityMeta.en}</div>
          {selectedInCat&&<div style={{position:'absolute',bottom:36,right:7,fontSize:9,fontWeight:700,color:C.am,background:`${C.am}22`,border:`1px solid ${C.am}55`,borderRadius:10,padding:'1px 6px'}}>{lang==='pl'?'W ZESTAWIE':'IN SET'}</div>}
          <div style={{fontSize:24,marginBottom:4}}>{perk.icon}</div>
          <div style={{fontWeight:600,fontSize:12,color:C.tx,marginBottom:2,lineHeight:1.3}}>{lang==='en'?(PERK_NAME_EN[perk.id]||perk.name):perk.name}</div>
          <div style={{fontSize:10,color:C.mu,marginBottom:7,lineHeight:1.4}}>{lang==='en'?(PERK_DESC_EN[perk.id]||perk.desc):perk.desc}</div>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
            <span style={{fontWeight:800,fontSize:14,color:owned?C.gr:C.am}}>{owned?'✓':perk.price+' zł'}</span>
            {owned?<span style={{fontSize:10,fontWeight:700,color:C.gr}}>{shopUi.owned}</span>:<button disabled={buying===perk.id} onClick={e=>{e.stopPropagation();doBuy(perk);}} style={{background:C.am,color:'#000',border:'1px solid transparent',borderRadius:6,padding:'3px 8px',cursor:'pointer',fontSize:10,fontWeight:700,fontFamily:FB}}>{buying===perk.id?'...':shopUi.buy}</button>}
          </div>
        </div>);
      })}
    </div>
    {msg&&<div style={{marginTop:8,padding:'7px 11px',background:msg.startsWith('✓')?`${C.gr}18`:`${C.rd}18`,color:msg.startsWith('✓')?C.gr:C.rd,borderRadius:7,fontSize:12,textAlign:'center'}}>{msg}</div>}
  </div>);
  return embedded?inner:<Mdl C={C} o={onClose} ti={lang==='pl'?'🛒 Sklep z perkami':'🛒 Perk shop'} mW={620}>{inner}</Mdl>;
}

/* ── UNIFIED SHOP MODAL (perki + subskrypcje) ───────────────── */
function UnifiedShopMdl({C,t,lang,sess,onClose,onBought,onUpgraded}){
  const [tab,setTab]=useState('subs');
  const shopTitle=lang==='pl'?'🛒 Sklep':'🛒 Shop';
  const tabSubs=lang==='pl'?'💳 Subskrypcje':'💳 Subscriptions';
  const tabPerks=lang==='pl'?'✨ Perki':'✨ Perks';
  return(<Mdl C={C} o={onClose} ti={shopTitle} mW={700}>
    <div style={{display:'flex',borderBottom:`1px solid ${C.bd}`,marginBottom:0}}>
      {[[tabSubs,'subs'],[tabPerks,'perks']].map(([lb,id])=>(
        <button key={id} onClick={()=>setTab(id)} style={{flex:1,padding:'10px',background:'none',border:'none',borderBottom:`2px solid ${tab===id?C.am:'transparent'}`,color:tab===id?C.am:C.mu,cursor:'pointer',fontSize:13,fontWeight:700,fontFamily:FB}}>{lb}</button>
      ))}
    </div>
    {tab==='subs'?<SubMdl C={C} t={t} lang={lang} sess={sess} onCl={onClose} onUpgraded={onUpgraded} embedded/>
    :<PerkShopMdl C={C} t={t} lang={lang} sess={sess} onClose={onClose} onBought={onBought} embedded/>}
  </Mdl>);
}

/* ── FLOATING CHAT WINDOW ───────────────────────────────────── */
function ChatFloatMdl({C,t,lang,sess,pub,onClose,onViewUser,onOpenRecipe,initialDMUser,onConsumeInitialDMUser,isMobile}){
  const pl=lang==='pl';
  const [tab,setTab]=useState('chat');
  const [chatTab,setChatTab]=useState('pl');
  const [chatMsgs,setChatMsgs]=useState([]);
  const [chatLoading,setChatLoading]=useState(false);
  const [chatIn,setChatIn]=useState('');
  const [chatStatus,setChatStatus]=useState(()=>getSocialModuleStatus('global_chat'));
  const [dmConvs,setDmConvs]=useState([]);
  const [dmLoading,setDmLoading]=useState(false);
  const [dmErr,setDmErr]=useState('');
  const [dmStatus,setDmStatus]=useState(()=>getSocialModuleStatus('direct_messages'));
  const [dmMsgsByPeer,setDmMsgsByPeer]=useState({});
  const [dmHasMoreByPeer,setDmHasMoreByPeer]=useState({});
  const [dmLoadingMore,setDmLoadingMore]=useState(false);
  const [dmReadMap,setDmReadMap]=useState(()=>getDMReadMap(sess?.id));
  const [selDM,setSelDM]=useState(null);
  const [dmIn,setDmIn]=useState('');
  const [blocked,setBlocked]=useState(getBlocked);
  const [reportTxt,setReportTxt]=useState('');
  const [reportSent,setReportSent]=useState(false);
  const [repReason,setRepReason]=useState(null);
  const [clearWarning,setClearWarning]=useState(false);
  const [clearDoneMsg,setClearDoneMsg]=useState('');
  const [actionMsg,setActionMsg]=useState(null);
  const [showRecPick,setShowRecPick]=useState(false);
  const chatEndRef=useRef();const dmEndRef=useRef();const chatListRef=useRef();const dmListRef=useRef();
  const CHAT_CLEAR_KEY='kai_chat_last_clear';
  useEffect(()=>{
    const SIX_HOURS=6*60*60*1000;
    const ONE_MIN=60*1000;
    const check=()=>{
      const last=parseInt(localStorage.getItem(CHAT_CLEAR_KEY)||'0',10);
      const now=Date.now();
      const elapsed=now-last;
      if(elapsed>=SIX_HOURS){
        setChatMsgs(prev=>prev.slice(-6));
        localStorage.setItem(CHAT_CLEAR_KEY,String(now));
        setClearWarning(false);
        setClearDoneMsg(pl?'Czat odświeżony - zachowano 6 ostatnich wiadomości.':'Chat refreshed - kept last 6 messages.');
      } else if(elapsed>=(SIX_HOURS-ONE_MIN)){
        setClearWarning(true);
      } else {
        setClearWarning(false);
      }
    };
    check();
    const iv=setInterval(check,30000);
    return()=>clearInterval(iv);
  },[]);
  useEffect(()=>{
    if(!clearDoneMsg)return;
    const to=setTimeout(()=>setClearDoneMsg(''),5000);
    return()=>clearTimeout(to);
  },[clearDoneMsg]);
  useEffect(()=>{
    if(!actionMsg?.text)return;
    const to=setTimeout(()=>setActionMsg(null),3000);
    return()=>clearTimeout(to);
  },[actionMsg]);
  useEffect(()=>{
    if(tab!=='chat')return;
    setChatLoading(true);
    getGlobalMessages(chatTab).then(d=>{
      setChatMsgs(mergeRealtimeMessages([],d||[],320));setChatLoading(false);
      setChatStatus(getSocialModuleStatus('global_chat'));
    }).catch(()=>{
      setChatStatus(getSocialModuleStatus('global_chat'));
      setChatLoading(false);
    });
    const sub=subscribeGlobalChat(chatTab,msg=>setChatMsgs(prev=>mergeRealtimeMessages(prev,[msg],320)));
    return()=>unsubscribeGlobalChat(sub);
  },[tab,chatTab]);
  useEffect(()=>{
    if(tab!=='chat')return;
    if(isElementNearBottom(chatListRef.current))chatEndRef.current?.scrollIntoView({behavior:'smooth'});
  },[chatMsgs,tab,chatTab]);
  useEffect(()=>{
    if(tab!=='dm'||!selDM)return;
    if(isElementNearBottom(dmListRef.current))dmEndRef.current?.scrollIntoView({behavior:'smooth'});
  },[selDM,dmMsgsByPeer,tab]);
  const sendChat=async()=>{if(!chatIn.trim()||!sess)return;const txt=chatIn.trim();setChatIn('');
    try{
      const sent=await sendGlobalMessage(sess.id,sess.username,txt,chatTab);
      setChatStatus(getSocialModuleStatus('global_chat'));
      setActionMsg({type:'ok',text:pl?'Wiadomość wysłana.':'Message sent.'});
      if(sent?.local){
        setChatMsgs(prev=>mergeRealtimeMessages(prev,[{id:sent.id,userId:sent.userId,userName:sent.userName,text:sent.text,createdAt:sent.createdAt}],320));
      }
    }catch(e){
      setChatStatus(getSocialModuleStatus('global_chat'));
      setActionMsg({type:'err',text:pl?'Nie udało się wysłać wiadomości.':'Failed to send message.'});
      setChatMsgs(prev=>mergeRealtimeMessages(prev,[{id:gId(),userId:sess.id,userName:sess.username,text:txt,createdAt:new Date().toISOString()}],320));
    }};
  const markPeerRead=(peerId,messages)=>{
    if(!sess?.id||!peerId)return;
    const latest=(messages||[]).filter(m=>m.fromUserId!==sess.id).slice(-1)[0];
    if(!latest?.ts)return;
    setDmReadMap(prev=>{
      const next={...(prev||{}),[peerId]:latest.ts};
      saveDMReadMap(sess.id,next);
      return next;
    });
  };
  const sendDM=async()=>{
    if(!dmIn.trim()||!selDM?.peerName||!sess?.id)return;
    const txt=dmIn.trim();
    setDmIn('');
    setDmErr('');
    try{
      let peerId=selDM.peerId;
      if(!peerId){
        const users=await getPublicProfilesByUsernames([selDM.peerName]);
        const peer=(users||[]).find(u=>String(u.username||'').toLowerCase()===String(selDM.peerName||'').toLowerCase());
        if(!peer?.id){
          setDmErr(pl?'Nie znaleziono użytkownika.':'User not found.');
          return;
        }
        peerId=peer.id;
        setSelDM(prev=>prev?{...prev,peerId}:prev);
      }
      const sent=await sendDirectMessage(sess.id,sess.username,peerId,selDM.peerName,txt);
      setDmStatus(getSocialModuleStatus('direct_messages'));
      setActionMsg({type:'ok',text:pl?'PW wysłana.':'DM sent.'});
      setDmMsgsByPeer(prev=>{
        const curr=prev[peerId]||[];
        return {...prev,[peerId]:mergeRealtimeMessages(curr,[sent],300)};
      });
      setDmConvs(prev=>upsertConversationMeta(prev,{
        peerId,
        peerName:selDM.peerName,
        lastMessageText:txt,
        lastMessageAt:sent.createdAt||new Date().toISOString(),
        lastFromUserId:sent.fromUserId,
        count:(prev.find(c=>c.peerId===peerId)?.count||0)+1,
      }));
    }catch(e){
      setDmStatus(getSocialModuleStatus('direct_messages'));
      setDmErr(pl?'Nie udało się wysłać PW.':'Failed to send DM.');
      setActionMsg({type:'err',text:pl?'Błąd wysyłki PW.':'DM send failed.'});
    }
  };
  const toggleBlock=u=>{const curr=getBlocked();const next=curr.includes(u)?curr.filter(x=>x!==u):[...curr,u];saveBlocked(next);setBlocked(next);};
  const isBlocked=u=>blocked.includes(u);
  useEffect(()=>{
    if(tab!=='dm'||!sess?.id)return;
    let alive=true;
    setDmLoading(true);
    setDmErr('');
    getDirectConversations(sess.id)
      .then(list=>{if(!alive)return;setDmConvs(list||[]);setDmStatus(getSocialModuleStatus('direct_messages'));})
      .catch(()=>{if(!alive)return;setDmErr(pl?'Nie udało się pobrać konwersacji.':'Failed to load conversations.');setDmStatus(getSocialModuleStatus('direct_messages'));})
      .finally(()=>{if(alive)setDmLoading(false);});
    return()=>{alive=false;};
  },[tab,sess?.id,pl]);
  useEffect(()=>{setDmReadMap(getDMReadMap(sess?.id));},[sess?.id]);
  useEffect(()=>{
    if(tab!=='dm'||!sess?.id||!selDM?.peerId)return;
    let alive=true;
    setDmErr('');
    getDirectMessages(sess.id,selDM.peerId,{limit:50})
      .then(msgs=>{
        if(!alive)return;
        const list=msgs||[];
        setDmMsgsByPeer(prev=>({...prev,[selDM.peerId]:mergeRealtimeMessages([],list,300)}));
        setDmHasMoreByPeer(prev=>({...prev,[selDM.peerId]:list.length>=50}));
        markPeerRead(selDM.peerId,list);
      })
      .catch(()=>{if(!alive)return;setDmErr(pl?'Nie udało się pobrać wiadomości.':'Failed to load messages.');});
    return()=>{alive=false;};
  },[tab,sess?.id,selDM?.peerId,pl]);
  useEffect(()=>{
    if(!sess?.id)return;
    const sub=subscribeDirectMessages(sess.id,msg=>{
      const peerId=msg.fromUserId===sess.id?msg.toUserId:msg.fromUserId;
      const peerName=msg.fromUserId===sess.id?msg.toUserName:msg.fromUserName;
      setDmMsgsByPeer(prev=>{
        const curr=prev[peerId]||[];
        return {...prev,[peerId]:mergeRealtimeMessages(curr,[msg],300)};
      });
      setDmConvs(prev=>upsertConversationMeta(prev,{
        peerId,
        peerName,
        lastMessageText:msg.text,
        lastMessageAt:msg.createdAt,
        lastFromUserId:msg.fromUserId,
        count:(prev.find(c=>c.peerId===peerId)?.count||0)+1,
      }));
      if(selDM?.peerId===peerId){markPeerRead(peerId,[msg]);}
    });
    return()=>unsubscribeDirectMessages(sub);
  },[sess?.id,selDM?.peerId]);
  useEffect(()=>{
    if(!initialDMUser)return;
    const normalized=normalizeInitialDMUser(initialDMUser);
    setTab('dm');
    if(normalized.starterText)setDmIn(normalized.starterText);
    if(normalized.peerId){
      setSelDM(normalized);
      setDmConvs(prev=>prev.some(c=>c.peerId===normalized.peerId)?prev:[...prev,{peerId:normalized.peerId,peerName:normalized.peerName,lastMessageText:'',lastMessageAt:new Date(0).toISOString(),count:0}]);
    }else if(normalized.peerName){
      const found=dmConvs.find(c=>c.peerName===normalized.peerName);
      if(found)setSelDM(found);
    }
    onConsumeInitialDMUser&&onConsumeInitialDMUser();
  },[initialDMUser,dmConvs,onConsumeInitialDMUser]);
  const channels=[[pl?'🇵🇱 Polska':'🇵🇱 Poland','pl'],[pl?'🌍 Worldwide':'🌍 Worldwide','en']];
  const renderChatText=m=>{
    const txt=String(m?.text||'');
    const parsedRecipeMessage=parseRecipeChatMessage(txt);
    if(!parsedRecipeMessage)return txt;
    const { recipeId, title }=parsedRecipeMessage;
    return <button onClick={()=>onOpenRecipe&&onOpenRecipe(recipeId)} style={{background:'none',border:`1px solid ${C.am}55`,borderRadius:6,padding:'2px 6px',color:C.am,cursor:'pointer',fontSize:11,fontFamily:FB,textAlign:'left'}}>📖 {title}</button>;
  };
  const unreadConversations=countUnreadConversations(dmConvs,dmReadMap,sess?.id);
  const loadOlderDM=async()=>{
    if(!sess?.id||!selDM?.peerId||dmLoadingMore)return;
    const curr=dmMsgsByPeer[selDM.peerId]||[];
    const first=curr[0];
    if(!first?.createdAt){setDmHasMoreByPeer(prev=>({...prev,[selDM.peerId]:false}));return;}
    setDmLoadingMore(true);
    try{
      const older=await getDirectMessages(sess.id,selDM.peerId,{limit:50,before:first.createdAt});
      if(!older.length){setDmHasMoreByPeer(prev=>({...prev,[selDM.peerId]:false}));setDmLoadingMore(false);return;}
      setDmMsgsByPeer(prev=>({...prev,[selDM.peerId]:mergeRealtimeMessages([...(older||[]),...(prev[selDM.peerId]||[])],[],300)}));
      if(older.length<50)setDmHasMoreByPeer(prev=>({...prev,[selDM.peerId]:false}));
    }catch{
      setDmErr(pl?'Nie udało się pobrać starszych wiadomości.':'Failed to load older messages.');
    }
    setDmLoadingMore(false);
  };
  return(
    <div style={isMobile
      ?{
        position:'fixed',
        top:0,
        left:0,
        right:0,
        bottom:`calc(${LAYOUT.navMobileHeight}px + env(safe-area-inset-bottom))`,
        zIndex:1200,
        background:C.card,
        display:'flex',
        flexDirection:'column',
        overflow:'hidden',
      }
      :{position:'fixed',bottom:24,right:24,zIndex:1200,width:360,height:520,background:C.card,border:`1px solid ${C.bd}`,borderRadius:16,boxShadow:'0 8px 40px rgba(0,0,0,0.55)',display:'flex',flexDirection:'column',overflow:'hidden'}}>
      <div style={{background:C.dim,padding:'8px 12px',display:'flex',alignItems:'center',justifyContent:'space-between',flexShrink:0,borderBottom:`1px solid ${C.bd}`}}>
        <div style={{display:'flex',gap:0}}>
          {[[pl?'💬 Czat':'💬 Chat','chat'],[pl?'✉️ PW':'✉️ DM','dm'],[pl?'🚩 Zgłoszenia':'🚩 Reports','rep']].map(([lb,id])=>(
            <button key={id} onClick={()=>setTab(id)} style={{padding:'4px 10px',background:'none',border:'none',borderBottom:`2px solid ${tab===id?C.am:'transparent'}`,color:tab===id?C.am:C.mu,cursor:'pointer',fontSize:11,fontWeight:600,fontFamily:FB,position:'relative'}}>{lb}{id==='dm'&&unreadConversations>0&&<span style={{marginLeft:4,background:C.rd,color:'#fff',borderRadius:10,padding:'0 5px',fontSize:9,fontWeight:700}}>{unreadConversations}</span>}</button>
          ))}
        </div>
        <button onClick={onClose} style={{background:'none',border:'none',color:C.mu,cursor:'pointer',fontSize:18,lineHeight:1,padding:'0 4px'}}>✕</button>
      </div>
      {clearWarning&&<div style={{background:`${C.rd}18`,borderBottom:`1px solid ${C.rd}33`,padding:'5px 10px',fontSize:10,color:C.rd,textAlign:'center',flexShrink:0}}>⚠️ {pl?'Chat zostanie wyczyszczony za 1 minutę':'Chat will be cleared in 1 minute'}</div>}
      {!!clearDoneMsg&&<div style={{background:`${C.gr}14`,borderBottom:`1px solid ${C.gr}33`,padding:'5px 10px',fontSize:10,color:C.gr,textAlign:'center',flexShrink:0}}>{clearDoneMsg}</div>}
      {!!actionMsg?.text&&<div style={{background:actionMsg.type==='err'?`${C.rd}14`:`${C.gr}14`,borderBottom:`1px solid ${actionMsg.type==='err'?C.rd:C.gr}33`,padding:'5px 10px',fontSize:10,color:actionMsg.type==='err'?C.rd:C.gr,textAlign:'center',flexShrink:0}}>{actionMsg.text}</div>}
      {(chatStatus?.mode==='degraded'||dmStatus?.mode==='degraded')&&<div style={{background:`${C.rd}14`,borderBottom:`1px solid ${C.rd}33`,padding:'5px 10px',fontSize:10,color:C.rd,textAlign:'center',flexShrink:0}}>
        {pl?'Tryb awaryjny social: część danych może działać lokalnie/offline.':'Social degraded mode: some data may be local/offline.'}
      </div>}
      {tab==='chat'&&(<>
        <div style={{display:'flex',borderBottom:`1px solid ${C.bd}`,flexShrink:0,padding:'0 8px',background:C.dim,gap:0,overflowX:'auto'}}>
          {channels.map(([lb,id])=><button key={id} onClick={()=>{setChatTab(id);}} style={{padding:'4px 10px',background:'none',border:'none',borderBottom:`2px solid ${chatTab===id?C.am:'transparent'}`,color:chatTab===id?C.am:C.mu,cursor:'pointer',fontSize:10,fontWeight:600,fontFamily:FB,whiteSpace:'nowrap'}}>{lb}</button>)}
        </div>
        <div ref={chatListRef} style={{flex:1,overflowY:'auto',padding:'8px 10px',display:'flex',flexDirection:'column',gap:5}}>
          {chatLoading&&<div style={{textAlign:'center',color:C.mu,padding:'16px 0',fontSize:12}}>⏳</div>}
          {!chatLoading&&chatMsgs.length===0&&<div style={{textAlign:'center',color:C.mu,padding:'24px 0',fontSize:12}}>{pl?'Brak wiadomości':'No messages'}</div>}
          {chatMsgs.filter(m=>!isBlocked(m.userName||m.username)).map(m=>{const name=m.userName||m.username;const isMe=name===sess?.username||m.userId===sess?.id;return(<div key={m.id} style={{display:'flex',flexDirection:isMe?'row-reverse':'row',gap:5,alignItems:'flex-end'}}>
            <span onClick={()=>onViewUser&&!isMe&&onViewUser({id:m.userId,username:name})} onKeyDown={e=>{if((e.key==='Enter'||e.key===' ')&&!isMe&&onViewUser){e.preventDefault();onViewUser({id:m.userId,username:name});}}} role={!isMe&&onViewUser?'button':undefined} tabIndex={!isMe&&onViewUser?0:-1} style={{fontSize:13,flexShrink:0,cursor:!isMe?'pointer':'default'}} title={name}>👤</span>
            <div style={{maxWidth:'76%'}}>
              <div style={{fontSize:10,color:C.mu,marginBottom:1,textAlign:isMe?'right':'left',lineHeight:1.35}}><span onClick={()=>onViewUser&&!isMe&&onViewUser({id:m.userId,username:name})} onKeyDown={e=>{if((e.key==='Enter'||e.key===' ')&&!isMe&&onViewUser){e.preventDefault();onViewUser({id:m.userId,username:name});}}} role={!isMe&&onViewUser?'button':undefined} tabIndex={!isMe&&onViewUser?0:-1} style={{fontWeight:700,color:isMe?C.am:C.bl,cursor:!isMe?'pointer':'default'}}>{name}</span> · {new Date(m.createdAt||m.ts||0).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</div>
              <div style={{background:isMe?`${C.am}22`:C.dim,border:`1px solid ${isMe?C.am+'33':C.bd}`,borderRadius:isMe?'12px 12px 2px 12px':'12px 12px 12px 2px',padding:'6px 9px',fontSize:12,lineHeight:1.5,color:C.tx,wordBreak:'break-word'}}>{renderChatText(m)}</div>
            </div>
          </div>);})}
          <div ref={chatEndRef}/>
        </div>
        {sess?(<div style={{padding:'6px 8px',borderTop:`1px solid ${C.bd}`,flexShrink:0}}>
          {/* PRO: udostępnij przepis */}
          {(()=>{const isElite=sess.tier==='pro'||sess.tier==='family';
            if(!isElite||!pub||pub.length===0)return null;
            const myPub=pub.filter(r=>r.authorId===sess.id).slice(0,20);
            if(myPub.length===0)return null;
            return(<div style={{marginBottom:5}}>
              <button onClick={()=>{
                setShowRecPick(v=>!v);
              }} style={{background:`${C.am}12`,color:C.am,border:`1px solid ${C.am}33`,borderRadius:6,padding:'3px 9px',cursor:'pointer',fontSize:10,fontFamily:FB,fontWeight:600}}>📎 {pl?'Udostępnij przepis':'Share recipe'}</button>
              {showRecPick&&<div style={{background:C.card,border:`1px solid ${C.bd}`,borderRadius:8,padding:'6px',marginTop:4,maxHeight:110,overflowY:'auto',display:'flex',flexDirection:'column',gap:3}}>
                {myPub.map(r=><button key={r.id} onClick={()=>{
                  const payload=`📖 [recipe:${r.id}] ${r.title}`;
                  sendGlobalMessage(sess.id,sess.username,payload,chatTab)
                    .then(sent=>{
                      setActionMsg({type:'ok',text:pl?'Przepis udostępniony.':'Recipe shared.'});
                      if(sent?.local){setChatMsgs(prev=>mergeRealtimeMessages(prev,[{id:sent.id,userId:sent.userId,userName:sent.userName,text:sent.text,createdAt:sent.createdAt}],320));}
                    })
                    .catch(()=>{setActionMsg({type:'err',text:pl?'Nie udało się udostępnić przepisu.':'Failed to share recipe.'});});
                  setShowRecPick(false);
                }} style={{background:'none',border:`1px solid ${C.bd}`,borderRadius:5,padding:'4px 7px',cursor:'pointer',textAlign:'left',fontSize:11,color:C.tx,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>
                  {ME[r.meatType]||'🍽️'} {r.title}
                </button>)}
              </div>}
            </div>);
          })()}
          <div style={{display:'flex',gap:6}}>
            <input value={chatIn} onChange={e=>setChatIn(e.target.value)} onKeyDown={e=>e.key==='Enter'&&sendChat()} placeholder={pl?'Napisz...':'Write...'} maxLength={300} style={{flex:1,background:C.inp,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:7,padding:'6px 8px',fontSize:12,fontFamily:FB,outline:'none'}}/>
            <button onClick={sendChat} disabled={!chatIn.trim()} style={{background:chatIn.trim()?C.am:C.dim,color:chatIn.trim()?'#000':C.mu,border:'none',borderRadius:7,padding:'6px 10px',cursor:chatIn.trim()?'pointer':'not-allowed',fontWeight:700,fontFamily:FB,fontSize:12}}>{pl?'Wyślij':'Send'}</button>
          </div>
        </div>):<div style={{padding:'7px',borderTop:`1px solid ${C.bd}`,textAlign:'center',color:C.mu,fontSize:11}}>{pl?'Zaloguj się, aby pisać':'Log in to chat'}</div>}
      </>)}
      {tab==='rep'&&(()=>{
        const appRepReasons=pl
          ?['Propozycje ulepszeń','Błąd — coś nie działa','Wygląd / UX','Wydajność','Inne']
          :['Improvement ideas','Bug — something broken','Look & UX','Performance','Other'];
        return(<div style={{flex:1,display:'flex',flexDirection:'column',padding:'10px 12px',gap:8,overflowY:'auto'}}>
          {reportSent?(<div style={{textAlign:'center',padding:'20px 0'}}>
            <div style={{fontSize:32,marginBottom:8}}>✅</div>
            <div style={{fontSize:13,color:C.gr,fontWeight:700}}>{pl?'Zgłoszenie wysłane!':'Report sent!'}</div>
            <button onClick={()=>{setReportSent(false);setRepReason(null);setReportTxt('');}} style={{marginTop:10,background:C.dim,color:C.mu,border:`1px solid ${C.bd}`,borderRadius:7,padding:'5px 12px',cursor:'pointer',fontSize:11,fontFamily:FB}}>+ {pl?'Nowe':'New'}</button>
          </div>):!repReason?(<>
            <div style={{fontSize:11,color:C.mu,lineHeight:1.5}}>{pl?'Wybierz powód zgłoszenia. W następnym kroku opiszesz szczegóły.':'Pick a reason. You will describe details in the next step.'}</div>
            <div style={{display:'flex',flexDirection:'column',gap:5}}>
              {appRepReasons.map(r=><button key={r} type="button" onClick={()=>setRepReason(r)} style={{background:C.dim,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:7,padding:'8px 12px',cursor:'pointer',fontSize:12,textAlign:'left',fontFamily:FB}}>{r}</button>)}
            </div>
          </>):(<>
            <div style={{fontSize:11,color:C.mu,lineHeight:1.5}}>{pl?'Opisz problem lub sugestię. Admin odpisze w ciągu 48h.':'Describe an issue or suggestion. Admin will reply within 48h.'}</div>
            <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8,flexWrap:'wrap'}}>
              <span style={{fontSize:11,color:C.am,fontWeight:600}}>{repReason}</span>
              <button type="button" onClick={()=>{setRepReason(null);setReportTxt('');}} style={{background:'none',border:'none',color:C.bl,cursor:'pointer',fontSize:11,fontFamily:FB,textDecoration:'underline'}}>{pl?'← Zmień powód':'← Change reason'}</button>
            </div>
            <textarea value={reportTxt} onChange={e=>setReportTxt(e.target.value)} placeholder={pl?'Opisz problem lub sugestię...':'Describe the issue or suggestion...'} maxLength={500} style={{flex:1,background:C.inp,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:8,padding:'8px 10px',fontSize:12,fontFamily:FB,resize:'none',minHeight:120,outline:'none'}}/>
            <button type="button" disabled={!reportTxt.trim()||!sess} onClick={async()=>{
              if(!reportTxt.trim()||!sess||!repReason)return;
              const payload={type:'suggestion',text:reportTxt.trim(),reason:repReason,targetId:'app',targetName:'KuchniAI',reporterId:sess.id,reporterName:sess.username};
              try{
                const ok=await createReport(payload);
                if(!ok){const rep={id:gId(),...payload,date:new Date().toISOString(),status:'pending'};saveReportsLocal([rep,...getReportsLocal()]);}
              }catch{
                const rep={id:gId(),...payload,date:new Date().toISOString(),status:'pending'};
                saveReportsLocal([rep,...getReportsLocal()]);
              }
              setReportTxt('');
              setRepReason(null);
              setReportSent(true);
            }} style={{background:reportTxt.trim()?C.am:C.dim,color:reportTxt.trim()?'#000':C.mu,border:'none',borderRadius:8,padding:'8px',cursor:reportTxt.trim()?'pointer':'default',fontWeight:700,fontSize:12,fontFamily:FB}}>{pl?'Wyślij':'Send'}</button>
          </>)}
        </div>);
      })()}
      {tab==='dm'&&(<div style={{flex:1,display:'flex',overflow:'hidden'}}>
        <div style={{width:130,flexShrink:0,borderRight:`1px solid ${C.bd}`,overflowY:'auto',background:C.card}}>
          <div style={{padding:'5px 8px 3px',color:C.mu,fontSize:10,textTransform:'uppercase',letterSpacing:'0.07em',lineHeight:1.3}}>{pl?'Rozmowy':'Conversations'}</div>
          {dmLoading&&<div style={{padding:'6px 8px',fontSize:11,color:C.mu}}>⏳</div>}
          {!dmLoading&&dmConvs.length===0&&<div style={{padding:'6px 8px',fontSize:11,color:C.mu}}>{pl?'Brak rozmów':'No conversations'}</div>}
          {dmConvs.map(u=>{const isBlk=isBlocked(u.peerName);const readAt=Number(dmReadMap?.[u.peerId]||0);const hasUnread=u.lastFromUserId!==sess?.id&&new Date(u.lastMessageAt||0).getTime()>readAt;return(<button key={u.peerId||u.peerName} onClick={()=>!isBlk&&setSelDM(u)} style={{display:'flex',alignItems:'center',gap:5,width:'100%',padding:'7px 8px',background:selDM?.peerId===u.peerId?`${C.am}18`:'none',border:'none',borderBottom:`1px solid ${C.bd}`,cursor:isBlk?'not-allowed':'pointer',opacity:isBlk?0.35:1,textAlign:'left'}}>
            <span style={{fontSize:14}}>👤</span>
            <div style={{flex:1,minWidth:0}}><div style={{fontSize:11,color:C.tx,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{u.peerName}{hasUnread&&<span style={{color:C.rd,marginLeft:4}}>•</span>}</div><div style={{fontSize:10,color:C.mu,lineHeight:1.3}}>{u.count||0} {pl?'wiad.':'msgs'}</div></div>
          </button>);})}
        </div>
        {selDM?(<div style={{flex:1,display:'flex',flexDirection:'column',overflow:'hidden'}}>
          <div style={{padding:'6px 10px',borderBottom:`1px solid ${C.bd}`,display:'flex',alignItems:'center',gap:6,flexShrink:0}}>
            <span style={{fontWeight:700,fontSize:12,color:C.tx,flex:1}}>{selDM.peerName}</span>
            <button onClick={()=>toggleBlock(selDM.peerName)} style={{background:isBlocked(selDM.peerName)?`${C.rd}18`:C.dim,color:isBlocked(selDM.peerName)?C.rd:C.mu,border:`1px solid ${isBlocked(selDM.peerName)?C.rd+'33':C.bd}`,borderRadius:5,padding:'2px 7px',cursor:'pointer',fontSize:10,fontFamily:FB,lineHeight:1.2}}>
              {isBlocked(selDM.peerName)?(pl?'Odblokuj':'Unblock'):(pl?'🚫 Blok':'🚫 Block')}
            </button>
          </div>
          {isBlocked(selDM.peerName)?<div style={{flex:1,display:'flex',alignItems:'center',justifyContent:'center',color:C.mu,fontSize:12,flexDirection:'column',gap:6}}><span style={{fontSize:28}}>🚫</span><span>{pl?'Zablokowany':'Blocked'}</span></div>:(<>
            <div ref={dmListRef} style={{flex:1,overflowY:'auto',padding:'8px 10px',display:'flex',flexDirection:'column',gap:4}}>
              {dmHasMoreByPeer[selDM.peerId]&&<button onClick={loadOlderDM} disabled={dmLoadingMore} style={{alignSelf:'center',background:C.dim,color:C.mu,border:`1px solid ${C.bd}`,borderRadius:6,padding:'3px 8px',cursor:dmLoadingMore?'default':'pointer',fontSize:10,fontFamily:FB}}>{dmLoadingMore?(pl?'Ładowanie...':'Loading...'):(pl?'Pokaż starsze':'Load older')}</button>}
              {(dmMsgsByPeer[selDM.peerId]||[]).length===0&&<div style={{textAlign:'center',color:C.mu,fontSize:11,padding:'16px 0'}}>{pl?'Zacznij rozmowę!':'Say hello!'}</div>}
              {(dmMsgsByPeer[selDM.peerId]||[]).map((m,i)=>{const isMe=m.fromUserId===sess?.id;return(<div key={m.id||i} style={{display:'flex',justifyContent:isMe?'flex-end':'flex-start'}}>
                <div style={{background:isMe?`${C.am}22`:C.dim,border:`1px solid ${isMe?C.am+'33':C.bd}`,borderRadius:isMe?'12px 12px 2px 12px':'12px 12px 12px 2px',padding:'6px 9px',maxWidth:'80%',fontSize:12,color:C.tx,wordBreak:'break-word'}}>
                  {m.text}<div style={{fontSize:10,color:C.mu,marginTop:2,textAlign:'right',lineHeight:1.3}}>{new Date(m.ts).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</div>
                </div>
              </div>);})}
              <div ref={dmEndRef}/>
            </div>
            {!!dmErr&&<div style={{padding:'6px 8px',borderTop:`1px solid ${C.bd}`,fontSize:10,color:C.rd,background:`${C.rd}14`}}>{dmErr}</div>}
            <div style={{padding:'6px 8px',borderTop:`1px solid ${C.bd}`,display:'flex',gap:5,flexShrink:0}}>
              <input value={dmIn} onChange={e=>setDmIn(e.target.value)} onKeyDown={e=>e.key==='Enter'&&sendDM()} placeholder={pl?`Do ${selDM.peerName}...`:`To ${selDM.peerName}...`} maxLength={500} style={{flex:1,background:C.inp,color:C.tx,border:`1px solid ${C.bd}`,borderRadius:7,padding:'5px 8px',fontSize:12,fontFamily:FB,outline:'none'}}/>
              <button onClick={sendDM} disabled={!dmIn.trim()} style={{background:dmIn.trim()?C.am:C.dim,color:dmIn.trim()?'#000':C.mu,border:'none',borderRadius:7,padding:'5px 9px',cursor:dmIn.trim()?'pointer':'not-allowed',fontWeight:700,fontFamily:FB,fontSize:12}}>{pl?'Wyślij':'Send'}</button>
            </div>
          </>)}
        </div>):<div style={{flex:1,display:'flex',alignItems:'center',justifyContent:'center',color:C.mu,fontSize:12,flexDirection:'column',gap:5}}><span style={{fontSize:28}}>✉️</span><span>{pl?'Wybierz rozmowę':'Pick a conversation'}</span></div>}
      </div>)}
    </div>
  );
}