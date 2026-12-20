// Use the existing bound spreadsheet and SECRET script property.
function doPost(e){
 const payload=JSON.parse(e.postData.contents);
 const secret=PropertiesService.getScriptProperties().getProperty("SECRET");
 const reply=text=>ContentService.createTextOutput(text);
 if(!secret||payload.secret!==secret)return reply("Forbidden");
 const lock=LockService.getScriptLock();
 lock.waitLock(10000);
 try {
 const ss=SpreadsheetApp.getActiveSpreadsheet();
 const sheet=ss.getSheetByName("Sessions");
 const n=sheet.getLastRow();
 const ids=n>1?sheet.getRange(2,1,n-1,1).getValues().flat():[];
 const props=PropertiesService.getScriptProperties();
 const versions=props.getProperties();
 const seen=new Set(),duplicates=[];
 ids.forEach((id,i)=>{if(id&&seen.has(id))duplicates.push(i+2);seen.add(id)});
 if(payload.audit)return reply(JSON.stringify({duplicates,missingOrStale:payload.expected.filter(s=>!seen.has(s.id)||Number(versions["v."+s.id]||0)<s.version).map(s=>s.id)}));
 const {sessionId:id,version,row}=payload;
 if(!/^[a-f0-9-]{36}$/.test(id)||row.length!==49||row[0]!==id||!Number.isSafeInteger(version))return reply("Invalid");
 if(Number(versions["v."+id]||0)>version)return reply("OK");
 const i=ids.indexOf(id);
 if(i>=0&&ids.lastIndexOf(id)!==i)return reply("Review duplicate rows");
 if(i>=0&&!versions["v."+id]&&!versions.backup){
 const backup=sheet.copyTo(ss).setName("Sessions backup "+Date.now());
 props.setProperty("backup",String(backup.getSheetId()));
 }
 const target=sheet.getRange(i<0?n+1:i+2,1,1,49);
 const formulas=target.getFormulas()[0];
 target.setValues([row.map((v,k)=>formulas[k]||v)]);
 if(payload.details)updateReports(ss,id,payload.details,props);
 SpreadsheetApp.flush();
 props.setProperty("v."+id,String(version));
 return reply("OK");
 }finally{lock.releaseLock()}
}

// Each projection owns a new sheet. Leave existing user-managed tabs alone.
function updateReports(ss,id,details,props){
 const sheetFor=(name,headers)=>{
   let s=ss.getSheetByName(name);
   if(!s){s=ss.insertSheet(name);s.appendRow(headers);props.setProperty("tab."+name,String(s.getSheetId()))}
   if(props.getProperty("tab."+name)!==String(s.getSheetId()))return null;
   return s;
 };
 const index=sheetFor("Session Index",["Session","Browser","UTC day","Status"]);
 if(!index)throw Error("Session Index is already in use");
 const upsert=(s,key,values)=>{
  if(!s)return;
  const found=s.getRange(1,1,s.getLastRow(),1).createTextFinder(key).matchEntireCell(true).findNext();
  s.getRange(found?found.getRow():s.getLastRow()+1,1,1,values.length).setValues([values]);
 };
 const excluded=details.excluded;
 upsert(index,id,[id,details.visitor||"",details.day||"",excluded?"Excluded":"Visitor"]);
 const projects=sheetFor("Project Analytics",["Key","Session","Project","Status"]);
 const conversions=sheetFor("Conversions",["Event","Session","Action","Status"]);
 for(const s of [projects,conversions]){
  if(!s)continue;
  for(const match of s.getRange(1,2,s.getLastRow(),1).createTextFinder(id).matchEntireCell(true).findAll()){
   s.getRange(match.getRow(),4).setValue(excluded?"Excluded":"Visitor");
  }
 }
 for(const path of details.projects||[])upsert(projects,id+path,[id+path,id,path,"Visitor"]);
 for(const [event,action] of details.conversions||[])upsert(conversions,event,[event,id,action,"Visitor"]);
 const exclusions=sheetFor("Excluded Traffic",["Session","Status"]);
 if(excluded||props.getProperty("ex."+id)){
 upsert(exclusions,id,[id,excluded?"Excluded":"Restored"]);
 props.setProperty("ex."+id,"1");
 }
 for(const [name,column] of [["Visitors","B"],["Daily Statistics","C"]]){
  const tab=sheetFor(name,[name,"Sessions"]);
  if(tab&&tab.getLastRow()===1)tab.getRange("A2").setFormula(`=IFERROR(QUERY('Session Index'!A2:D,"select ${column},count(A) where D='Visitor' group by ${column} label ${column} '',count(A) ''",0),"")`);
 }
}
