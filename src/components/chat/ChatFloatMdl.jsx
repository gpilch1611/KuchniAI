import { useCallback, useEffect, useRef, useState } from "react";

import { FB, LAYOUT, ME } from "../../constants.js";
import { getPublicProfilesByUsernames } from "../../lib/api.js";
import { getReportsLocal, saveReportsLocal } from "../../lib/reportsLocal.js";
import {
  createReport,
  getDirectConversations,
  getDirectMessages,
  getGlobalMessages,
  getSocialModuleStatus,
  sendDirectMessage,
  sendGlobalMessage,
  subscribeDirectMessages,
  subscribeGlobalChat,
  unsubscribeDirectMessages,
  unsubscribeGlobalChat,
} from "../../services/social.js";
import {
  getBlocked,
  saveBlocked,
  getDMReadMap,
  saveDMReadMap,
} from "../../storage.js";
import {
  countUnreadConversations,
  gId,
  isElementNearBottom,
  mergeRealtimeMessages,
  normalizeInitialDMUser,
  parseRecipeChatMessage,
  upsertConversationMeta,
} from "../../utils/coreHelpers.js";

export default function ChatFloatMdl({ C, t: _t, lang, sess, pub, onClose, onViewUser, onOpenRecipe, initialDMUser, onConsumeInitialDMUser, isMobile }) {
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
  },[pl]);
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
    }catch{
      setChatStatus(getSocialModuleStatus('global_chat'));
      setActionMsg({type:'err',text:pl?'Nie udało się wysłać wiadomości.':'Failed to send message.'});
      setChatMsgs(prev=>mergeRealtimeMessages(prev,[{id:gId(),userId:sess.id,userName:sess.username,text:txt,createdAt:new Date().toISOString()}],320));
    }};
  const markPeerRead=useCallback((peerId,messages)=>{
    if(!sess?.id||!peerId)return;
    const latest=(messages||[]).filter(m=>m.fromUserId!==sess.id).slice(-1)[0];
    if(!latest?.ts)return;
    setDmReadMap(prev=>{
      const next={...(prev||{}),[peerId]:latest.ts};
      saveDMReadMap(sess.id,next);
      return next;
    });
  },[sess?.id]);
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
    }catch{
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
  },[tab,sess?.id,selDM?.peerId,pl,markPeerRead]);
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
  },[sess?.id,selDM?.peerId,markPeerRead]);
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
