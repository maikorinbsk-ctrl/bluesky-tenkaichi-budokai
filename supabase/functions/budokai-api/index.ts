import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});
const statKeys=["attack","defense","speed","technique","stamina","spirit","luck","special"];
function validStats(s:Record<string,number>){return !!s&&statKeys.every(k=>Number.isInteger(s[k])&&s[k]>=1&&s[k]<=8)&&statKeys.reduce((n,k)=>n+s[k],0)===24}
Deno.serve(async(req)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});if(req.method!=="POST")return json({error:"POST only"},405);
 try{
  const url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");if(!url||!key)throw new Error("Supabaseのサーバー環境変数が設定されていません。");
  const db=createClient(url,key);const body=await req.json();const action=body.action;
  if(action==="search_bluesky"){
   const tag=String(body.tag||"ブルスカ天下一武道会").replace(/^#/ ,"").trim().slice(0,80);const limit=Math.min(Math.max(Number(body.limit)||100,1),100);
   const endpoint=new URL("https://public.api.bsky.app/xrpc/app.bsky.feed.searchPosts");endpoint.searchParams.set("q",`#${tag}`);endpoint.searchParams.set("limit",String(limit));
   const response=await fetch(endpoint);if(!response.ok)throw new Error(`Bluesky検索エラー：${response.status}`);const feed=await response.json();
   const posts=(feed.posts||[]).flatMap((post:any)=>{const author=post.author||{};const images=post.embed?.images||post.embed?.media?.images||[];const image=images[0]?.fullsize||images[0]?.thumb;if(!author.did||!author.handle||!image)return[];return[{did:author.did,handle:author.handle,display_name:author.displayName||author.handle,avatar:author.avatar||null,image,uri:post.uri,cid:post.cid,text:(post.record?.text||"").slice(0,500)}]});
   const dids=posts.map((p:any)=>p.did);let registered:string[]=[];if(dids.length){const {data,error}=await db.from("participants").select("did").in("did",dids);if(error)throw error;registered=(data||[]).map((x:any)=>x.did)}return json({ok:true,posts:posts.map((p:any)=>({...p,registered:registered.includes(p.did)}))});
  }
  if(action==="register_participant"){
   const p=body.participant||{};if(!p.did||!p.handle||!p.image||!p.post_uri||!validStats(p.stats)||!p.special_move)return json({error:"選手情報またはステータスが不正です（8項目・各1〜8・合計24）。"},400);
   const {data:existing}=await db.from("participants").select("id").eq("did",p.did).maybeSingle();if(existing)return json({error:"このBlueskyアカウントは登録済みです。"},409);
   let imageUrl=p.image;try{const img=await fetch(p.image);if(img.ok){const type=img.headers.get("content-type")||"image/jpeg";if(!type.startsWith("image/"))throw new Error("not image");const ext=type.includes("png")?"png":type.includes("webp")?"webp":"jpg";const path=`${crypto.randomUUID()}.${ext}`;const bytes=new Uint8Array(await img.arrayBuffer());const up=await db.storage.from("participant-images").upload(path,bytes,{contentType:type,upsert:false});if(!up.error)imageUrl=db.storage.from("participant-images").getPublicUrl(path).data.publicUrl}}catch(e){console.error("Image copy failed",e)}
   const {data,error}=await db.from("participants").insert({did:p.did,handle:p.handle,display_name:p.display_name||p.handle,avatar_url:p.avatar_url||null,image_url:imageUrl,post_uri:p.post_uri,post_cid:p.post_cid||null,stats:p.stats,special_move:String(p.special_move).slice(0,100)}).select().single();if(error)throw error;return json({ok:true,participant:data});
  }
  if(action==="save_match"){
   const m=body.match||{};if(!m.participant_a||!m.participant_b||!m.winner_id||!['1v1','tag'].includes(m.mode||'1v1')||!Number.isInteger(m.score_a)||!Number.isInteger(m.score_b)||Math.max(m.score_a,m.score_b)!==3||Math.min(m.score_a,m.score_b)>2)return json({error:"対戦結果が不正です。"},400);
   const {data,error}=await db.from("matches").insert(m).select().single();if(error)throw error;return json({ok:true,match:data});
  }
  if(action==="save_tournament"){
   const t=body.tournament||{};if(!t.organizer_id||!t.champion_id||!Array.isArray(t.participant_ids)||t.participant_ids.length<2||!t.results)return json({error:"大会情報が不正です。"},400);
   const {data,error}=await db.from("tournaments").insert(t).select().single();if(error)throw error;return json({ok:true,tournament:data});
  }
  return json({error:"不明な操作です。"},400);
 }catch(e){return json({error:e instanceof Error?e.message:String(e)},500)}
});
