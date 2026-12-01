/* Shared tournament state for separate public and admin pages.
   Browser-local prototype: same origin + same browser only. */
(function(){
  const KEY='tekken-tournament-state-v1';
  function snapshot(){
    return {version:1,updatedAt:new Date().toISOString(),
      n,need,names:[...names],scores:JSON.parse(JSON.stringify(scores)),
      roundSettings:JSON.parse(JSON.stringify(roundSettings)),
      liveMatches:JSON.parse(JSON.stringify(liveMatches)),
      playerPhotos:JSON.parse(JSON.stringify(playerPhotos)),
      playerProfiles:JSON.parse(JSON.stringify(playerProfiles)),
      dummyActive:!!dummyActive,dummyKeys:[...dummyKeys]};
  }
  function load(){
    let saved;try{saved=JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){return false}
    if(!saved||![8,16,32].includes(Number(saved.n))||!Array.isArray(saved.names))return false;
    n=Number(saved.n);need=Number(saved.need)===3?3:2;
    document.getElementById('count').value=String(n);
    document.getElementById('format').value=String(need);
    names=Array.from({length:n},(_,i)=>String(saved.names[i]||'Player '+(i+1)));
    document.getElementById('names').value=names.join('\n');
    scores=saved.scores&&typeof saved.scores==='object'?saved.scores:{};
    roundSettings=saved.roundSettings&&typeof saved.roundSettings==='object'?saved.roundSettings:{};
    liveMatches=saved.liveMatches&&typeof saved.liveMatches==='object'?saved.liveMatches:{};
    playerPhotos=saved.playerPhotos&&typeof saved.playerPhotos==='object'?saved.playerPhotos:{};
    playerProfiles=saved.playerProfiles&&typeof saved.playerProfiles==='object'?saved.playerProfiles:{};
    dummyActive=!!saved.dummyActive;
    dummyKeys=Array.isArray(saved.dummyKeys)?saved.dummyKeys:[];
    document.getElementById('clearDummy').hidden=!dummyActive;
    build();render();return true;
  }
  function save(){
    if(!window.TEKKEN_ADMIN_PAGE||!admin)return;
    try{localStorage.setItem(KEY,JSON.stringify(snapshot()))}
    catch(error){console.warn('Tekken state cannot be saved locally',error)}
  }
  window.TekkenSync={load,save,key:KEY};
  load();
  if(!window.TEKKEN_ADMIN_PAGE){
    window.addEventListener('storage',event=>{
      if(event.key===KEY)load();
      else if(event.key&&event.key.startsWith('tekken-selection-')){
        if(['Player','Character','Map','Stats'].includes(activeTab))renderTabContent(recompute());
      }
    });
    window.addEventListener('focus',()=>load());
  }
})();
