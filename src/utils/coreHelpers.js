export const fmtC=ms=>{
  const s=Math.ceil(ms/1000),m=Math.floor(s/60);
  return m?`${m}m ${s%60}s`:`${s}s`;
};

export const todayStr=()=>new Date().toISOString().slice(0,10);

export const gId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2);

export const avgR=r=>{
  const v=Object.values(r||{});
  return v.length?(v.reduce((a,b)=>a+b,0)/v.length).toFixed(1):null;
};

export const PROF_DEFAULT={avatar:'👨‍🍳',color:'#f59e0b',animation:'none',bio:'',country:'',pinnedBadges:[]};

export const normalizeProfileMeta=raw=>{
  const r=raw&&typeof raw==='object'?raw:{};
  const safePinned=Array.isArray(r.pinnedBadges)?r.pinnedBadges.slice(0,3):[];
  return{
    ...PROF_DEFAULT,
    ...r,
    pinnedBadges:safePinned,
    // Backward compatibility: legacy nickColor key.
    color:r.color||r.nickColor||PROF_DEFAULT.color,
  };
};

export const getBadgeSlots=tier=>({free:1,newsletter:1,basic:2,premium:2,pro:3}[tier]||1);

export const getTier=sess=>sess?.tier||'free';
export const tierOf=(tier,tiers)=>tiers[tier]||tiers.free;

export const unitLabel=(u,lang)=>{
  if(lang!=='en')return u;
  const raw=String(u||'').trim();
  const UN=['g','kg','ml','l','szt','łyżka','łyżeczka','szklanka','garść'];
  const UN_EN=['g','kg','ml','l','pieces','tablespoon','teaspoon','cup','handful'];
  const UNIT_SYNONYMS_EN={
    szt:'pieces',sztuka:'piece',sztuki:'pieces',sztuk:'pieces',pcs:'pieces',pc:'piece',
    'łyżka':'tablespoon','łyzki':'tablespoons','łyżki':'tablespoons','lyzka':'tablespoon','lyzki':'tablespoons',
    'łyżeczka':'teaspoon','łyżeczki':'teaspoons','lyzeczka':'teaspoon','lyzeczki':'teaspoons','tsp':'teaspoon',
    szklanka:'cup',szklanki:'cups',cup:'cup',cups:'cups',
    garsc:'handful','garść':'handful','garści':'handfuls','handful':'handful',
    gram:'g',gramy:'g',gramów:'g',kilogram:'kg',kilogramy:'kg',
    litr:'l',litrów:'l',mililitr:'ml',mililitrów:'ml',
  };
  const i=UN.indexOf(raw);
  if(i>=0)return UN_EN[i];
  const n=raw.toLowerCase();
  return UNIT_SYNONYMS_EN[n]||raw;
};

export const escRx=s=>String(s||'').replace(/[.*+?^${}()|[\]\\]/g,'\\$&');

export const toTitle=s=>String(s||'').replace(/\w\S*/g,w=>w.charAt(0).toUpperCase()+w.slice(1));

export const getRecipeTranslationCacheKey=(recipe,lang)=>{
  const stamp=recipe?.updatedAt||recipe?.createdAt||'na';
  return `kai_recipe_auto_tr:v4:${lang}:${recipe?.id||'no-id'}:${stamp}`;
};

export const applyGlossary=(text,glossary)=>{
  let out=` ${String(text||'').toLowerCase()} `;
  for(const [pl,en] of glossary.sort((a,b)=>b[0].length-a[0].length)){
    out=out.replace(new RegExp(`\\b${escRx(pl)}\\b`,'gi'),en);
  }
  return out.trim().replace(/\s+/g,' ');
};

const EN_COOKING_NORMALIZATIONS=[
  [/\bcapsium\b/gi,'chili pepper'],
  [/\bcapsicum\b/gi,'chili pepper'],
  [/\bchilli\b/gi,'chili'],
  [/\btable ?spoon\b/gi,'tablespoon'],
  [/\btea ?spoon\b/gi,'teaspoon'],
  [/\bspoonful\b/gi,'spoon'],
  [/\btable-spoon\b/gi,'tablespoon'],
  [/\btea-spoon\b/gi,'teaspoon'],
  [/\bpieceses\b/gi,'pieces'],
  [/\bchile\b/gi,'chili'],
  [/\bpepperoni\b/gi,'pepper'],
  [/\briceem\b/gi,'rice'],
  [/\briceami\b/gi,'rice'],
  [/\bapplem\b/gi,'apple'],
  [/\bvegetablesami\b/gi,'vegetables'],
];

export const normalizeEnglishCookingText=text=>{
  let out=String(text||'');
  for(const [rx,repl] of EN_COOKING_NORMALIZATIONS) out=out.replace(rx,repl);
  return out.replace(/\s+/g,' ').trim();
};

export const normalizePolishCookingText=text=>String(text||'')
  .toLowerCase()
  .replace(/grzybowo[\s-]śmietanow(ym|ego|a|e|y)/gi,'grzybowo-śmietanowy')
  .replace(/\bryżem\b/gi,'ryż')
  .replace(/\bwarzywami\b/gi,'warzywa')
  .replace(/\bjabłkiem\b/gi,'jabłko')
  .replace(/\bmiodow(y|a|e|ym|ego)\b/gi,'miodowy')
  .replace(/\s+/g,' ')
  .trim();

export const isRecipeTranslationShapeValid=data=>(
  !!data &&
  Array.isArray(data.ingredients) &&
  Array.isArray(data.steps) &&
  typeof data.title==='string'
);

export const normalizeInitialDMUser=input=>{
  if(typeof input==='string')return {peerId:null,peerName:input};
  return {peerId:input?.id||null,peerName:input?.username||''};
};

export const normalizeOpenDMUser=input=>(
  typeof input==='string'?{id:null,username:input}:input
);

export const parseRecipeChatMessage=text=>{
  const raw=String(text||'');
  const match=raw.match(/^📖 \[recipe:([^\]]+)\]\s+(.+)$/);
  if(!match)return null;
  return {recipeId:match[1],title:match[2]};
};

export const countUnreadConversations=(conversations,readMap,currentUserId)=>(
  (conversations||[]).filter(c=>{
    const readAt=Number(readMap?.[c.peerId]||0);
    const lastAt=new Date(c.lastMessageAt||0).getTime();
    return c.lastFromUserId!==currentUserId && lastAt>readAt;
  }).length
);

export const toggleArrayValue=(arr,value)=>(
  (arr||[]).includes(value)?(arr||[]).filter(x=>x!==value):[...(arr||[]),value]
);

export const isElementNearBottom=(el,threshold=70)=>{
  if(!el)return true;
  return (el.scrollHeight-el.scrollTop-el.clientHeight)<threshold;
};

export const upsertConversationMeta=(prev,meta)=>{
  const filtered=(prev||[]).filter(c=>c.peerId!==meta?.peerId);
  return [{...meta},...filtered].sort(
    (a,b)=>new Date(b.lastMessageAt||0).getTime()-new Date(a.lastMessageAt||0).getTime()
  );
};

export const getLeagueForLikes=(totalLikes,leagues)=>(
  (leagues||[]).find(l=>totalLikes>=l.min)||(leagues||[])[(leagues||[]).length-1]||null
);

export const getTopRatedRecipes=(recipes,limit=20)=>(
  [...(recipes||[])]
    .filter(r=>Object.keys(r?.ratings||{}).length>=1)
    .sort((a,b)=>(parseFloat(avgR(b?.ratings))||0)-(parseFloat(avgR(a?.ratings))||0))
    .slice(0,limit)
);

export const getTopAuthorsByLikes=(recipes,limit=20)=>{
  const authorMap={};
  (recipes||[]).forEach(r=>{
    const a=r?.authorId||r?.authorName;
    if(!a)return;
    if(!authorMap[a])authorMap[a]={name:r.authorName,id:r.authorId,recipes:0,likes:0,ratings:[]};
    authorMap[a].recipes++;
    authorMap[a].likes+=(r?.likes?.length||0);
    Object.values(r?.ratings||{}).forEach(v=>authorMap[a].ratings.push(v));
  });
  return Object.values(authorMap).sort((a,b)=>b.likes-a.likes).slice(0,limit);
};

export const getTopLikedRecipes=(recipes,limit=20)=>(
  [...(recipes||[])].sort((a,b)=>(b?.likes?.length||0)-(a?.likes?.length||0)).slice(0,limit)
);

export const getLeagueAuthors=(recipes,leagues)=>{
  const likesByAuthor=(recipes||[]).filter(r=>r?.authorId).reduce((acc,r)=>{
    const k=r.authorId;
    acc[k]=(acc[k]||0)+(r?.likes?.length||0);
    return acc;
  },{});
  return Object.entries(likesByAuthor)
    .map(([id,likes])=>{
      const recipe=(recipes||[]).find(x=>x?.authorId===id);
      return {id,name:recipe?.authorName||id,likes,league:getLeagueForLikes(likes,leagues)};
    })
    .sort((a,b)=>b.likes-a.likes);
};

export const formatSecondsToClock=s=>(
  `${Math.floor(s/60).toString().padStart(2,'0')}:${(s%60).toString().padStart(2,'0')}`
);

export const aggregateShoppingItems=(recipes,svcMap)=>{
  const map={};
  (recipes||[]).forEach(r=>{
    const sc=(svcMap?.[r.id]||r.portions||3)/(r.portions||3);
    (r.ingredients||[]).forEach(ig=>{
      const k=`${ig.name}__${ig.unit}`;
      const amount=(map[k]?.amount||0)+ig.amount*sc;
      map[k]={name:ig.name,unit:ig.unit,amount:parseFloat(amount.toFixed(1))};
    });
  });
  return Object.values(map).sort((a,b)=>a.name.localeCompare(b.name));
};

export const getCurrentWeekDates=()=>{
  const d=new Date();
  const day=d.getDay();
  return Array.from({length:7},(_,i)=>{
    const off=i-(day===0?6:day-1);
    const dd=new Date(d);
    dd.setDate(d.getDate()+off);
    return dd.toISOString().slice(0,10);
  });
};

export const getPlannerHistoryStats=hist=>{
  const recipeFreq=(hist||[])
    .flatMap(w=>Object.values(w.plan))
    .flatMap(day=>Object.values(day||{}))
    .filter(Boolean)
    .reduce((acc,id)=>{acc[id]=(acc[id]||0)+1;return acc;},{});
  const topRecipes=Object.entries(recipeFreq).sort((a,b)=>b[1]-a[1]).slice(0,5);
  const dayFreq=(hist||[])
    .flatMap(w=>Object.entries(w.plan))
    .reduce((acc,[date,slots])=>{
      const dow=new Date(date).getDay();
      const cooked=Object.values(slots||{}).filter(Boolean).length;
      acc[dow]=(acc[dow]||0)+cooked;
      return acc;
    },{});
  return {topRecipes,dayFreq};
};

export const createDailyNutrition=date=>({date,cal:0,prot:0,carb:0,fat:0});

export const shouldArchiveDailyNutrition=day=>(
  !!(day?.cal||day?.prot||day?.carb||day?.fat)
);

export const getRecipeTitleForLanguage=(recipe,lang,cachedTitle='')=>{
  if(lang!=='en')return recipe?.title||'';
  return cachedTitle||recipe?.titleEN||recipe?.title||'';
};

export const canAddFavoriteByTier=(sess,favs,tiers)=>(
  (favs?.length||0)<(tierOf(getTier(sess),tiers)?.favLim||0)
);

export const buildUpdatedGamificationState=(currentGam,today,badges)=>{
  const g=currentGam||{};
  if(g.lastCook===today)return g;
  const prev=g.lastCook?new Date(g.lastCook):null;
  const diff=prev?Math.floor((new Date(today)-prev)/86400000):999;
  const newStreak=diff===1?(g.streak||0)+1:1;
  const next={...g,streak:newStreak,lastCook:today,totalCooked:(g.totalCooked||0)+1};
  const gained=(badges||[])
    .filter(b=>b.cond(next)&&!(g.badges||[]).includes(b.id))
    .map(b=>b.id);
  next.badges=[...(g.badges||[]),...gained];
  return next;
};

export const mergePantryItem=(pantry,name,amount,unit,createId)=>(
  (pantry||[]).some(x=>x.name.toLowerCase()===String(name||'').toLowerCase())
    ? (pantry||[]).map(x=>{
        if(x.name.toLowerCase()!==String(name||'').toLowerCase())return x;
        return {...x,amount:(x.amount||0)+amount,status:x.status==='out'?'low':x.status};
      })
    : [...(pantry||[]),{id:createId(),name,amount,unit,status:'have'}]
);

export const deductRecipeFromPantry=(pantry,recipe,scale=1)=>{
  let next=[...(pantry||[])];
  (recipe?.ingredients||[]).forEach(ig=>{
    const amt=(ig?.amount||0)*scale;
    next=next.map(x=>{
      if(x.name.toLowerCase()!==String(ig?.name||'').toLowerCase())return x;
      const newAmount=Math.max(0,(x.amount||0)-amt);
      return{
        ...x,
        amount:newAmount,
        status:newAmount<=0?'out':newAmount<amt*0.5?'low':'have',
      };
    });
  });
  return next;
};

export const getEarnedBadges=(allBadges,gam)=>(
  (allBadges||[]).filter(b=>(gam?.badges||[]).includes(b.id))
);

export const getLockedBadges=(allBadges,gam)=>(
  (allBadges||[]).filter(b=>!(gam?.badges||[]).includes(b.id))
);

export const isBadgeEarned=(gam,badgeId)=>(
  (gam?.badges||[]).includes(badgeId)
);

export const buildAuthorsLikesLeaderboard=(recipes,limit=10)=>{
  const authors={};
  (recipes||[]).forEach(r=>{
    const authorName=r?.authorName||'?';
    if(!authors[authorName])authors[authorName]={name:authorName,recipes:0,likes:0};
    authors[authorName].recipes++;
    authors[authorName].likes+=(r?.likes?.length||0);
  });
  return Object.values(authors).sort((a,b)=>b.likes-a.likes).slice(0,limit);
};

export const findBadgeById=(allBadges,badgeId)=>(
  (allBadges||[]).find(b=>b.id===badgeId)
);

export const getReportStateSortScore=(stateId,sla)=>(
  stateId==='await_admin'
    ? (sla?.isUrgent?-2:sla?.isWarn?-1:0)
    : stateId==='new'
      ? 1
      : stateId==='await_user'
        ? 2
        : stateId==='resolved'
          ? 4
          : 3
);

export const getRankingMedalStyle=(C,i)=>({
  background:i===0?`${C.am}22`:i===1?`${C.mu}22`:i===2?'#cd7f3222':'transparent',
  border:`1px solid ${i===0?C.am+'44':i===1?C.mu+'44':i===2?'#cd7f3244':C.bd}`,
  borderRadius:8,
  padding:'8px 12px',
  display:'flex',
  alignItems:'center',
  gap:10,
  marginBottom:5,
});

export const getTabButtonStyle=(C,isActive,padding='8px 14px',fontSize=12)=>({
  padding,
  background:'none',
  border:'none',
  borderBottom:`2px solid ${isActive?C.am:'transparent'}`,
  color:isActive?C.am:C.mu,
  cursor:'pointer',
  fontSize,
  fontWeight:600,
  fontFamily:"'DM Sans',system-ui,sans-serif",
  whiteSpace:'nowrap',
});
