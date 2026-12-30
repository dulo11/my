(()=>{const limits=window.yunHobbyLimits={hobbyTitleMax:50,hobbyBodyMax:600,hobbyNicknameMax:24,hobbyCommentMax:300,hobbyReportMax:90};
 const sync=()=>{for(const [selector,key] of [["[name=title]","hobbyTitleMax"],["[name=body]","hobbyBodyMax"],["[name=nickname]","hobbyNicknameMax"],["#post-comment-text","hobbyCommentMax"]]){const e=document.querySelector(selector);if(e)e.maxLength=limits[key];}
 for(const [id,key] of [["title-limit","hobbyTitleMax"],["body-limit","hobbyBodyMax"]]){const e=document.getElementById(id);if(e)e.textContent="1～"+limits[key]+" 字";}
 const count=document.getElementById("char-count");if(count)count.textContent=(document.querySelector("[name=body]")?.value.length||0)+" / "+limits.hobbyBodyMax;
 };sync();fetch("/api/stars?action=config",{cache:"no-store"}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(r=>{for(const k of Object.keys(limits))if(Number.isSafeInteger(r.settings?.[k])&&r.settings[k]>0)limits[k]=r.settings[k];sync();}).catch(()=>{});
})();
