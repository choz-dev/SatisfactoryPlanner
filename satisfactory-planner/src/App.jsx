import { useState, useRef, useCallback, useEffect, useLayoutEffect, useMemo } from "react";
import { Analytics } from "@vercel/analytics/react";
import {
  GRID, CELL, TOPBAR, BUILDINGS, BUILDING_MAP, CATS, CAT_ICON,
  BELT_TIERS, ZONE_PRESETS, FLOOR_OPTIONS, TRANSPORT_TYPES, BUILDING_ROLES,
  clamp, normalizeRotation, getRotatedSize,
  formatRate, formatPower,
  normalizeRecipeDataset,
  seedIdCounters, nextZoneId, nextBuildingId, nextConnectionId,
  normalizeBuilding, normalizeConnection, normalizeLayout,
  getEffectiveRecipeRates, getEffectivePower,
  buildingsCollide, isConnectionOverCapacity, getConnectionWarnings, getBuildingWarnings,
  exportLayout, importLayoutFile, mergeLayouts,
  buildProductionSummary, downloadNormalizedRecipes,
} from "./plannerUtils.js";

// ─── MODULE-LEVEL SAVED LAYOUT ───────────────────────────────────────────────
// Read localStorage once when the module loads so we can use lazy useState.
let _savedLayout = null;
try {
  const raw = localStorage.getItem("sfplanner_layout");
  if (raw) {
    const data = JSON.parse(raw);
    if (data?.version && data?.buildings) {
      _savedLayout = normalizeLayout(data);
      seedIdCounters(_savedLayout.zones, _savedLayout.buildings, _savedLayout.connections);
    }
  }
} catch { /* ignore malformed saved data */ }

// ─── ZONE HANDLES ─────────────────────────────────────────────────────────────
const ZONE_HANDLES=[
  {id:"nw",cx:0,  cy:0,  cursor:"nw-resize"},{id:"n",cx:.5,cy:0,  cursor:"n-resize" },
  {id:"ne",cx:1,  cy:0,  cursor:"ne-resize"},{id:"e",cx:1, cy:.5, cursor:"e-resize" },
  {id:"se",cx:1,  cy:1,  cursor:"se-resize"},{id:"s",cx:.5,cy:1,  cursor:"s-resize" },
  {id:"sw",cx:0,  cy:1,  cursor:"sw-resize"},{id:"w",cx:0, cy:.5, cursor:"w-resize" },
];
const HR=4;

// ─── ZONE RECT ────────────────────────────────────────────────────────────────
function ZoneRect({zone,selected,tool,onClick,onMouseDown,onResizeHandleDown}){
  const px=zone.x*CELL,py=zone.y*CELL,pw=zone.w*CELL,ph=zone.h*CELL;
  const isSel=selected===zone.id,showH=isSel&&tool==="zone";
  return(
    <g onClick={e=>{e.stopPropagation();onClick(zone.id);}}>
      <rect x={px} y={py} width={pw} height={ph} fill={zone.color} opacity={.18}
        stroke={isSel?"#fff":zone.color} strokeWidth={isSel?2:1.5}
        strokeDasharray={isSel?"6 3":undefined} rx={2}
        onMouseDown={e=>{e.stopPropagation();onMouseDown(e,zone.id);}}
        style={{cursor:tool==="zone"?"move":"default"}}/>
      {pw>24&&ph>14&&<>
        <rect x={px+2} y={py+2} width={Math.min(pw-4,zone.name.length*7+8)} height={14} rx={2} fill={zone.color} opacity={.7} style={{pointerEvents:"none"}}/>
        <text x={px+6} y={py+12} fill="#fff" fontSize={9} fontWeight="700" fontFamily="'Share Tech Mono',monospace" style={{pointerEvents:"none",userSelect:"none"}}>{zone.name}</text>
      </>}
      {pw>30&&ph>24&&<text x={px+pw-4} y={py+ph-4} fill={zone.color} fontSize={7} textAnchor="end" fontFamily="'Share Tech Mono',monospace" style={{pointerEvents:"none",userSelect:"none"}} opacity={.7}>{zone.w}×{zone.h}fd</text>}
      {showH&&ZONE_HANDLES.map(h=>(
        <rect key={h.id} x={px+pw*h.cx-HR} y={py+ph*h.cy-HR} width={HR*2} height={HR*2} rx={1}
          fill="#0d1526" stroke="#fff" strokeWidth={1.5} style={{cursor:h.cursor}}
          onMouseDown={e=>{e.stopPropagation();onResizeHandleDown(e,zone.id,h.id);}}/>
      ))}
    </g>
  );
}

// ─── BUILDING RECT ────────────────────────────────────────────────────────────
function BuildingRect({placed,def,selected,connectingFrom,tool,onMouseDown,onContextMenu,recipeMap,itemMap}){
  const size=getRotatedSize(placed);
  const pw=size.w*CELL, ph=size.h*CELL;
  const px=placed.x*CELL, py=placed.y*CELL;
  const isSel=selected===placed.id, isSrc=connectingFrom===placed.id;
  const recipe=placed.recipeId&&recipeMap?recipeMap[placed.recipeId]:null;
  const displayLabel=placed.label||(recipe?recipe.name:def.name);
  const effPower=getEffectivePower(placed);
  const disabled=placed.enabled===false;
  const cursor=tool==="delete"||tool==="connect"?"crosshair":"grab";
  return(
    <g transform={`translate(${px},${py})`}
      onMouseDown={e=>{e.stopPropagation();onMouseDown(e,placed.id);}}
      onContextMenu={e=>{e.preventDefault();e.stopPropagation();onContextMenu(placed.id);}}
      style={{cursor}}>
      <rect x={2} y={2} width={pw} height={ph} rx={2} fill="#000" opacity={.4}/>
      <rect width={pw} height={ph} rx={2}
        fill={def.color} opacity={disabled?.35:.88}
        stroke={isSrc?"#fbbf24":isSel?"#fff":"rgba(255,255,255,0.18)"}
        strokeWidth={isSrc||isSel?2:.8}/>
      <rect width={pw} height={3} rx={1} fill="rgba(255,255,255,0.28)"/>
      {pw>=10&&ph>=10&&(
        <text x={pw/2} y={ph/2+(effPower!==0&&ph>20?-5:0)} textAnchor="middle" dominantBaseline="middle"
          fill={disabled?"rgba(255,255,255,0.3)":"#fff"} fontWeight="700"
          fontSize={clamp(5.5,5.5,Math.min(9,pw/(Math.max(displayLabel.length,1)*0.58)))}
          fontFamily="'Share Tech Mono',monospace" style={{pointerEvents:"none",userSelect:"none"}}>
          {displayLabel}
        </text>
      )}
      {recipe?.alternate&&pw>12&&<text x={3} y={ph-3} fill="#fbbf24" fontSize={5} fontFamily="'Share Tech Mono',monospace" style={{pointerEvents:"none"}}>ALT</text>}
      {(placed.clockSpeed??100)!==100&&ph>14&&pw>12&&(
        <text x={pw-2} y={11} textAnchor="end" fill="#a78bfa" fontSize={4.5} fontFamily="'Share Tech Mono',monospace" style={{pointerEvents:"none"}}>{placed.clockSpeed}%</text>
      )}
      {(placed.floor??0)!==0&&pw>10&&(
        <text x={pw/2} y={ph-2} textAnchor="middle" fill="rgba(255,255,255,0.35)" fontSize={4.5} fontFamily="'Share Tech Mono',monospace" style={{pointerEvents:"none"}}>F{placed.floor}</text>
      )}
      {effPower!==0&&ph>=22&&pw>=10&&(
        <text x={pw/2} y={ph/2+7} textAnchor="middle" dominantBaseline="middle"
          fill={effPower>0?"#86efac":"rgba(255,180,180,0.75)"} fontSize={5.5}
          fontFamily="'Share Tech Mono',monospace" style={{pointerEvents:"none",userSelect:"none"}}>
          {effPower>0?"+":`${parseFloat(effPower.toFixed(1))}`}MW
        </text>
      )}
      {disabled&&<>
        <line x1={4} y1={4} x2={pw-4} y2={ph-4} stroke="#ef4444" strokeWidth={1.5} opacity={.5}/>
        <line x1={pw-4} y1={4} x2={4} y2={ph-4} stroke="#ef4444" strokeWidth={1.5} opacity={.5}/>
      </>}
      {placed.itemId&&itemMap&&itemMap[placed.itemId]&&pw>14&&ph>14&&placed.recipeId===null&&(
        <text x={pw/2} y={ph-2} textAnchor="middle" fill="rgba(100,200,255,0.7)" fontSize={4.5} fontFamily="'Share Tech Mono',monospace" style={{pointerEvents:"none"}}>{itemMap[placed.itemId].name}</text>
      )}
    </g>
  );
}

// ─── BELT LINE ───────────────────────────────────────────────────────────��────
function BeltLine({conn,fromB,toB,selected,beltDef,onClick,itemMap}){
  const fromSz=getRotatedSize(fromB), toSz=getRotatedSize(toB);
  const x1=(fromB.x+fromSz.w/2)*CELL, y1=(fromB.y+fromSz.h/2)*CELL;
  const x2=(toB.x+toSz.w/2)*CELL,   y2=(toB.y+toSz.h/2)*CELL;
  const dx=x2-x1;
  const d=`M${x1},${y1} C${x1+dx*.4},${y1} ${x2-dx*.4},${y2} ${x2},${y2}`;
  const overCap=isConnectionOverCapacity(conn);
  const col=overCap?"#ef4444":(beltDef?.color||"#f59e0b");
  const transportIcon=conn.transportType==="lift"?"↕":conn.transportType==="pipe"?"≋":conn.transportType==="rail"?"⊟":"";
  const itemName=conn.itemId&&itemMap?itemMap[conn.itemId]?.name:null;
  const midLabel=itemName
    ?`${transportIcon}${itemName}${conn.rate?" — "+formatRate(conn.rate)+"/min":""}${beltDef?" — "+beltDef.name:""}`
    :beltDef?`${transportIcon}${beltDef.name} ${beltDef.speed}/m`
    :transportIcon||null;
  return(
    <g onClick={e=>{e.stopPropagation();onClick();}} style={{cursor:"pointer"}}>
      <path d={d} fill="none" stroke="transparent" strokeWidth={14}/>
      <path d={d} fill="none" stroke={selected?"#fff":col} strokeWidth={selected?3:2}
        strokeDasharray={selected?"5 3":undefined} opacity={.9} markerEnd="url(#arrow)"/>
      {midLabel&&<text x={(x1+x2)/2} y={(y1+y2)/2-7} textAnchor="middle"
        fill={col} fontSize={7} fontFamily="'Share Tech Mono',monospace" style={{pointerEvents:"none"}}>{midLabel}</text>}
    </g>
  );
}

// Cross-floor connection marker
function CrossFloorMarker({b,direction}){
  const sz=getRotatedSize(b);
  const cx=(b.x+sz.w/2)*CELL, cy=(b.y+sz.h/2)*CELL;
  return(
    <g style={{pointerEvents:"none"}}>
      <circle cx={cx} cy={cy} r={7} fill="#312e81" stroke="#818cf8" strokeWidth={1.5} opacity={.85}/>
      <text x={cx} y={cy+3} textAnchor="middle" fill="#818cf8" fontSize={8} fontFamily="'Share Tech Mono',monospace">{direction>0?"↑":"↓"}</text>
    </g>
  );
}

// ─── PAINT PREVIEW ───────────────────────────────────────────────────────────
function PaintPreview({paint,color}){
  if(!paint?.active) return null;
  const x=Math.min(paint.x0,paint.x1)*CELL, y=Math.min(paint.y0,paint.y1)*CELL;
  const w=(Math.abs(paint.x1-paint.x0)+1)*CELL, h=(Math.abs(paint.y1-paint.y0)+1)*CELL;
  return<rect x={x} y={y} width={w} height={h} fill={color} opacity={.25} stroke={color} strokeWidth={1.5} strokeDasharray="4 2" rx={2} style={{pointerEvents:"none"}}/>;
}

// ─── ZONE MODAL ──────────────────────────────────────────────────────────────
function ZoneModal({draft,onConfirm,onCancel}){
  const [name,setName]=useState(draft?.name||"New Zone");
  const [color,setColor]=useState(draft?.color||"#3b82f6");
  if(!draft) return null;
  return(
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.65)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:1000}}>
      <div style={{background:"#0d1526",border:"1px solid #1e3a5f",borderRadius:8,padding:24,width:300}}>
        <div style={{fontFamily:"Orbitron",fontSize:13,fontWeight:700,color:"#f97316",marginBottom:16}}>NAME THIS ZONE</div>
        <input value={name} onChange={e=>setName(e.target.value)} autoFocus
          style={{width:"100%",background:"#0a0f1a",border:"1px solid #1e3a5f",borderRadius:4,padding:"6px 10px",color:"#e2e8f0",fontSize:11,fontFamily:"'Share Tech Mono',monospace",boxSizing:"border-box",marginBottom:12,outline:"none"}}/>
        <div style={{marginBottom:12}}>
          <div style={{fontSize:9,color:"#475569",marginBottom:6}}>PRESETS</div>
          <div style={{display:"flex",flexWrap:"wrap",gap:4}}>
            {ZONE_PRESETS.map(z=>(
              <button key={z.name} onClick={()=>{setName(z.name);setColor(z.color);}}
                style={{padding:"3px 7px",background:z.color+"33",border:`1px solid ${z.color}`,borderRadius:3,color:z.color,fontSize:8,cursor:"pointer",fontFamily:"inherit"}}>{z.name}</button>
            ))}
          </div>
        </div>
        <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:16}}>
          <div style={{fontSize:9,color:"#475569"}}>COLOR</div>
          <input type="color" value={color} onChange={e=>setColor(e.target.value)} style={{width:36,height:24,border:"none",background:"none",cursor:"pointer",padding:0}}/>
          <div style={{width:20,height:20,borderRadius:3,background:color}}/>
        </div>
        <div style={{display:"flex",gap:8,justifyContent:"flex-end"}}>
          <button onClick={onCancel} style={{padding:"5px 14px",background:"transparent",border:"1px solid #334155",borderRadius:4,color:"#64748b",fontSize:9,cursor:"pointer",fontFamily:"inherit"}}>CANCEL</button>
          <button onClick={()=>onConfirm(name.trim()||"Zone",color)} style={{padding:"5px 14px",background:"#f97316",border:"none",borderRadius:4,color:"#fff",fontSize:9,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>CREATE</button>
        </div>
      </div>
    </div>
  );
}

// ─── CONNECTION PICKER MODAL ──────────────────────────────────────────────────
function ConnectionPicker({onPick,onCancel}){
  const [transportType,setTransportType]=useState("belt");
  const [beltId,setBeltId]=useState("mk1");
  return(
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.65)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:1000}}>
      <div style={{background:"#0d1526",border:"1px solid #1e3a5f",borderRadius:8,padding:20,width:280}}>
        <div style={{fontFamily:"Orbitron",fontSize:12,fontWeight:700,color:"#f59e0b",marginBottom:14}}>NEW CONNECTION</div>
        <div style={{marginBottom:12}}>
          <div style={{fontSize:8,color:"#475569",marginBottom:5}}>TRANSPORT TYPE</div>
          <div style={{display:"flex",gap:4,flexWrap:"wrap"}}>
            {TRANSPORT_TYPES.map(t=>(
              <button key={t} onClick={()=>setTransportType(t)}
                style={{padding:"3px 8px",background:transportType===t?"#1e3a5f33":"transparent",border:`1px solid ${transportType===t?"#60a5fa":"#1e3a5f"}`,borderRadius:3,color:transportType===t?"#60a5fa":"#475569",fontSize:8,cursor:"pointer",fontFamily:"inherit",textTransform:"uppercase"}}>{t}</button>
            ))}
          </div>
        </div>
        {(transportType==="belt"||transportType==="lift")&&<>
          <div style={{fontSize:8,color:"#475569",marginBottom:5}}>BELT TIER</div>
          {BELT_TIERS.map(b=>(
            <button key={b.id} onClick={()=>setBeltId(b.id)}
              style={{display:"block",width:"100%",padding:"6px 12px",marginBottom:3,background:beltId===b.id?b.color+"33":"transparent",border:`1px solid ${beltId===b.id?b.color:b.color+"44"}`,borderRadius:4,color:b.color,fontSize:10,cursor:"pointer",fontFamily:"'Share Tech Mono',monospace",textAlign:"left"}}>
              {b.name} — {b.speed} items/min
            </button>
          ))}
        </>}
        <div style={{display:"flex",gap:8,marginTop:12}}>
          <button onClick={onCancel} style={{flex:1,padding:"5px 0",background:"transparent",border:"1px solid #334155",borderRadius:4,color:"#64748b",fontSize:9,cursor:"pointer",fontFamily:"inherit"}}>CANCEL</button>
          <button onClick={()=>onPick({transportType,beltId})} style={{flex:1,padding:"5px 0",background:"#f59e0b",border:"none",borderRadius:4,color:"#000",fontSize:9,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>ADD</button>
        </div>
      </div>
    </div>
  );
}

// ─── SELECTED BUILDING PANEL ──────────────────────────────────────────────────
function BuildingPanel({building,def,recipeData,zones,buildings,onUpdate,onDelete,onRotate,rotateWarning}){
  const [recipSearch,setRecipSearch]=useState("");
  const [recipeFilter,setRecipeFilter]=useState("all"); // all|standard|alternate

  const recipeMap   = recipeData?.recipeMap   || {};
  const itemMap     = recipeData?.itemMap     || {};

  const machineRecipes = useMemo(()=>{
    const rByMachine = recipeData?.recipesByMachine || {};
    const list = rByMachine[building.defId] || [];
    return list.filter(r=>r.recipeType==="production");
  },[recipeData,building.defId]);

  const filteredRecipes = useMemo(()=>{
    return machineRecipes
      .filter(r=>{
        if(recipeFilter==="standard"&&r.alternate) return false;
        if(recipeFilter==="alternate"&&!r.alternate) return false;
        if(recipSearch&&!r.name.toLowerCase().includes(recipSearch.toLowerCase())) return false;
        return true;
      })
      .sort((a,b)=>{
        if(a.alternate!==b.alternate) return a.alternate?1:-1;
        return a.name.localeCompare(b.name);
      });
  },[machineRecipes,recipeFilter,recipSearch]);

  const rates = getEffectiveRecipeRates(building, recipeMap);
  const effPower = getEffectivePower(building);
  const warnings = getBuildingWarnings(building, recipeMap);

  const hasMachineRecipes = machineRecipes.length > 0;
  const isProd = def.cat==="Production";
  const isStorage = def.cat==="Storage";
  const isTrain   = building.defId==="CargoPlatform"||building.defId==="FluidPlatform";
  const isSplitter= building.defId==="SmartSplitter"||building.defId==="Splitter";
  const isMerger  = building.defId==="PriorityMerger"||building.defId==="Merger";

  function field(label,val,color){
    return(
      <div key={label} style={{background:"#060c17",borderRadius:3,padding:"4px 7px",border:"1px solid #0f2040"}}>
        <div style={{fontSize:6.5,color:"#334155"}}>{label}</div>
        <div style={{fontSize:10,color:color||"#cbd5e1",marginTop:1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{val}</div>
      </div>
    );
  }

  return(
    <div style={{position:"absolute",bottom:12,right:12,width:230,maxHeight:"calc(100vh - 80px)",overflowY:"auto",background:"#09101fee",border:"1px solid #0f2040",borderRadius:6,padding:12,backdropFilter:"blur(8px)",fontSize:9}}>
      {/* Header */}
      <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:10}}>
        <div style={{width:30,height:30,borderRadius:4,background:def.color+"28",border:`2px solid ${def.color}`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:14,flexShrink:0}}>{CAT_ICON[def.cat]||"🏭"}</div>
        <div style={{flex:1,minWidth:0}}>
          <div style={{fontSize:10,fontWeight:700,color:"#fff",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{def.name}</div>
          <div style={{fontSize:7,color:"#334155"}}>{def.cat} · ID: {building.id}</div>
        </div>
        <button onClick={onDelete} style={{background:"#ef444422",border:"1px solid #ef444455",borderRadius:3,color:"#ef4444",fontSize:9,padding:"3px 7px",cursor:"pointer",fontFamily:"inherit",flexShrink:0}}>DEL</button>
      </div>

      {/* Warnings */}
      {warnings.length>0&&<div style={{marginBottom:8}}>
        {warnings.map((w,i)=><div key={i} style={{padding:"3px 6px",background:"#ef444415",border:"1px solid #ef444433",borderRadius:3,color:"#fca5a5",fontSize:7.5,marginBottom:2}}>⚠ {w}</div>)}
      </div>}

      {rotateWarning&&<div style={{padding:"3px 6px",background:"#f59e0b15",border:"1px solid #f59e0b33",borderRadius:3,color:"#fde68a",fontSize:7.5,marginBottom:8}}>⚠ {rotateWarning}</div>}

      {/* Label */}
      <div style={{marginBottom:8}}>
        <div style={{fontSize:7,color:"#334155",marginBottom:3}}>CUSTOM LABEL</div>
        <input value={building.label||""} onChange={e=>onUpdate({label:e.target.value||null})} placeholder="(use recipe/building name)"
          style={{width:"100%",background:"#060c17",border:"1px solid #0f2040",borderRadius:3,padding:"4px 8px",color:"#e2e8f0",fontSize:9,fontFamily:"inherit",outline:"none",boxSizing:"border-box"}}/>
      </div>

      {/* Info grid */}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:4,marginBottom:8}}>
        {field("POSITION",`${building.x}, ${building.y}`)}
        {field("FLOOR",FLOOR_OPTIONS.find(f=>f.id===(building.floor??0))?.name||`F${building.floor??0}`)}
        {field("FOOTPRINT",`${getRotatedSize(building).w}×${getRotatedSize(building).h} fd`)}
        {field("ROTATION",`${building.rotation??0}°`)}
        {effPower!==0&&field("POWER",formatPower(effPower),effPower>0?"#86efac":"#fca5a5")}
      </div>

      {/* Rotation */}
      <div style={{display:"flex",gap:4,marginBottom:8}}>
        <button onClick={onRotate} style={{flex:1,padding:"4px 0",background:"#1e3a5f22",border:"1px solid #1e3a5f",borderRadius:3,color:"#60a5fa",fontSize:8,cursor:"pointer",fontFamily:"inherit"}}>[R] ROTATE 90°</button>
        <select value={building.floor??0} onChange={e=>onUpdate({floor:parseInt(e.target.value)})}
          style={{flex:1,background:"#060c17",border:"1px solid #0f2040",borderRadius:3,padding:"4px 6px",color:"#e2e8f0",fontSize:8,fontFamily:"inherit",cursor:"pointer"}}>
          {FLOOR_OPTIONS.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}
        </select>
      </div>

      {/* Recipe section */}
      {hasMachineRecipes&&<>
        <div style={{fontSize:7,color:"#334155",marginBottom:4}}>RECIPE</div>
        <div style={{display:"flex",gap:3,marginBottom:5}}>
          {["all","standard","alternate"].map(f=>(
            <button key={f} onClick={()=>setRecipeFilter(f)}
              style={{flex:1,padding:"2px 0",background:recipeFilter===f?"#1e3a5f":"transparent",border:`1px solid ${recipeFilter===f?"#60a5fa":"#1e3a5f"}`,borderRadius:2,color:recipeFilter===f?"#60a5fa":"#334155",fontSize:7,cursor:"pointer",fontFamily:"inherit",textTransform:"uppercase"}}>{f}</button>
          ))}
        </div>
        <input value={recipSearch} onChange={e=>setRecipSearch(e.target.value)} placeholder="Search recipes..."
          style={{width:"100%",background:"#060c17",border:"1px solid #0f2040",borderRadius:3,padding:"4px 8px",color:"#e2e8f0",fontSize:8,fontFamily:"inherit",outline:"none",boxSizing:"border-box",marginBottom:5}}/>
        <div style={{maxHeight:120,overflowY:"auto",marginBottom:6}}>
          <button onClick={()=>onUpdate({recipeId:null})}
            style={{display:"block",width:"100%",padding:"4px 8px",marginBottom:2,background:!building.recipeId?"#334155":"transparent",border:`1px solid ${!building.recipeId?"#64748b":"#0f2040"}`,borderRadius:3,color:"#64748b",fontSize:7.5,cursor:"pointer",fontFamily:"inherit",textAlign:"left"}}>
            — None —
          </button>
          {filteredRecipes.map(r=>(
            <button key={r.id} onClick={()=>onUpdate({recipeId:r.id})}
              style={{display:"block",width:"100%",padding:"4px 8px",marginBottom:2,background:building.recipeId===r.id?"#1e3a5f33":"transparent",border:`1px solid ${building.recipeId===r.id?"#60a5fa":"#0f2040"}`,borderRadius:3,color:building.recipeId===r.id?"#60a5fa":"#94a3b8",fontSize:7.5,cursor:"pointer",fontFamily:"inherit",textAlign:"left"}}>
              {r.alternate&&<span style={{color:"#fbbf24",marginRight:4}}>[ALT]</span>}{r.name}
            </button>
          ))}
          {!recipeData&&<div style={{color:"#ef4444",fontSize:7.5,padding:"4px 8px"}}>Recipe data unavailable</div>}
        </div>
      </>}

      {/* Clock speed */}
      {isProd&&<>
        <div style={{fontSize:7,color:"#334155",marginBottom:4}}>CLOCK SPEED</div>
        <div style={{display:"flex",gap:4,alignItems:"center",marginBottom:4}}>
          <button onClick={()=>onUpdate({clockSpeed:Math.max(1,(building.clockSpeed??100)-5)})} style={btnStyle}>−</button>
          <input type="number" min={1} max={250} value={building.clockSpeed??100}
            onChange={e=>{const v=clamp(parseInt(e.target.value)||1,1,250);onUpdate({clockSpeed:v});}}
            style={{flex:1,background:"#060c17",border:"1px solid #0f2040",borderRadius:3,padding:"3px 6px",color:"#a78bfa",fontSize:10,fontFamily:"inherit",outline:"none",textAlign:"center"}}/>
          <span style={{color:"#475569",fontSize:9}}>%</span>
          <button onClick={()=>onUpdate({clockSpeed:Math.min(250,(building.clockSpeed??100)+5)})} style={btnStyle}>+</button>
          <button onClick={()=>onUpdate({clockSpeed:100})} style={{...btnStyle,color:"#64748b"}}>↺</button>
        </div>
        <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:8}}>
          <label style={{display:"flex",alignItems:"center",gap:5,cursor:"pointer",fontSize:8,color:"#475569"}}>
            <input type="checkbox" checked={building.enabled!==false} onChange={e=>onUpdate({enabled:e.target.checked})} style={{cursor:"pointer"}}/>
            ENABLED
          </label>
        </div>
      </>}

      {/* Effective rates */}
      {rates&&(rates.ingredients.length>0||rates.products.length>0)&&<>
        <div style={{fontSize:7,color:"#334155",marginBottom:4}}>EFFECTIVE RATES @ {building.clockSpeed??100}%</div>
        {rates.products.length>0&&<>
          <div style={{fontSize:6.5,color:"#22c55e",marginBottom:2}}>▶ OUTPUT</div>
          {rates.products.map(p=>(
            <div key={p.itemId} style={{display:"flex",justifyContent:"space-between",fontSize:7.5,color:"#94a3b8",marginBottom:2,padding:"2px 6px",background:"#060c17",borderRadius:2}}>
              <span>{itemMap[p.itemId]?.name||p.itemId}</span>
              <span style={{color:"#22c55e"}}>{formatRate(p.effectiveRatePerMinute)}/min</span>
            </div>
          ))}
        </>}
        {rates.ingredients.length>0&&<>
          <div style={{fontSize:6.5,color:"#ef4444",marginBottom:2,marginTop:4}}>◀ INPUT</div>
          {rates.ingredients.map(i=>(
            <div key={i.itemId} style={{display:"flex",justifyContent:"space-between",fontSize:7.5,color:"#94a3b8",marginBottom:2,padding:"2px 6px",background:"#060c17",borderRadius:2}}>
              <span>{itemMap[i.itemId]?.name||i.itemId}</span>
              <span style={{color:"#ef4444"}}>{formatRate(i.effectiveRatePerMinute)}/min</span>
            </div>
          ))}
        </>}
        {rates.effectiveDurationSeconds&&<div style={{fontSize:7,color:"#475569",marginTop:4}}>Cycle: {parseFloat(rates.effectiveDurationSeconds.toFixed(2))}s</div>}
        <div style={{height:1,background:"#0f2040",margin:"8px 0"}}/>
      </>}

      {/* Zone assignment */}
      <div style={{marginBottom:8}}>
        <div style={{fontSize:7,color:"#334155",marginBottom:3}}>ZONE</div>
        <select value={building.zoneId||""} onChange={e=>onUpdate({zoneId:e.target.value||null})}
          style={{width:"100%",background:"#060c17",border:"1px solid #0f2040",borderRadius:3,padding:"4px 6px",color:"#e2e8f0",fontSize:8,fontFamily:"inherit",cursor:"pointer"}}>
          <option value="">— None —</option>
          {zones.map(z=><option key={z.id} value={z.id}>{z.name}</option>)}
        </select>
      </div>

      {/* Module + Role */}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:4,marginBottom:8}}>
        <div>
          <div style={{fontSize:7,color:"#334155",marginBottom:3}}>MODULE</div>
          <input value={building.moduleId||""} onChange={e=>onUpdate({moduleId:e.target.value||null})} placeholder="module-id"
            style={{width:"100%",background:"#060c17",border:"1px solid #0f2040",borderRadius:3,padding:"4px 6px",color:"#e2e8f0",fontSize:8,fontFamily:"inherit",outline:"none",boxSizing:"border-box"}}/>
        </div>
        <div>
          <div style={{fontSize:7,color:"#334155",marginBottom:3}}>ROLE</div>
          <select value={building.role||""} onChange={e=>onUpdate({role:e.target.value||null})}
            style={{width:"100%",background:"#060c17",border:"1px solid #0f2040",borderRadius:3,padding:"4px 6px",color:"#e2e8f0",fontSize:8,fontFamily:"inherit",cursor:"pointer"}}>
            <option value="">— None —</option>
            {BUILDING_ROLES.map(r=><option key={r} value={r}>{r}</option>)}
          </select>
        </div>
      </div>

      {/* Storage item assignment */}
      {(isStorage||isTrain)&&<div style={{marginBottom:8}}>
        <div style={{fontSize:7,color:"#334155",marginBottom:3}}>ASSIGNED ITEM</div>
        <input value={building.itemId||""} onChange={e=>onUpdate({itemId:e.target.value||null})} placeholder="Desc_ItemClass_C"
          style={{width:"100%",background:"#060c17",border:"1px solid #0f2040",borderRadius:3,padding:"4px 6px",color:"#e2e8f0",fontSize:8,fontFamily:"inherit",outline:"none",boxSizing:"border-box"}}/>
        {building.itemId&&recipeData?.itemMap&&recipeData.itemMap[building.itemId]&&
          <div style={{fontSize:7,color:"#38bdf8",marginTop:2}}>→ {recipeData.itemMap[building.itemId].name}</div>}
      </div>}

      {/* Train config */}
      {isTrain&&<TrainConfig config={building.config} onChange={cfg=>onUpdate({config:cfg})} buildings={buildings}/>}

      {/* Splitter config */}
      {isSplitter&&<SplitterConfig config={building.config} onChange={cfg=>onUpdate({config:cfg})}/>}

      {/* Merger config */}
      {isMerger&&<MergerConfig config={building.config} onChange={cfg=>onUpdate({config:cfg})}/>}

      <div style={{fontSize:7,color:"#1e3a5f",marginTop:6}}>DEL remove · drag move · R rotate · right-click delete</div>
    </div>
  );
}

const btnStyle={padding:"3px 8px",background:"#0f2040",border:"1px solid #1e3a5f",borderRadius:3,color:"#60a5fa",fontSize:10,cursor:"pointer",fontFamily:"inherit"};

function TrainConfig({config,onChange,buildings}){
  const cfg={stationId:null,carIndex:0,mode:"load",itemId:null,...(config||{})};
  const stations=buildings.filter(b=>b.defId==="TrainStation");
  return<>
    <div style={{fontSize:7,color:"#818cf8",marginBottom:4}}>TRAIN PLATFORM CONFIG</div>
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:4,marginBottom:8}}>
      <div>
        <div style={{fontSize:6.5,color:"#334155",marginBottom:2}}>STATION</div>
        <select value={cfg.stationId||""} onChange={e=>onChange({...cfg,stationId:e.target.value||null})}
          style={{width:"100%",background:"#060c17",border:"1px solid #0f2040",borderRadius:3,padding:"3px 5px",color:"#e2e8f0",fontSize:7.5,fontFamily:"inherit"}}>
          <option value="">—</option>{stations.map(s=><option key={s.id} value={s.id}>{s.label||s.id}</option>)}
        </select>
      </div>
      <div>
        <div style={{fontSize:6.5,color:"#334155",marginBottom:2}}>CAR#</div>
        <input type="number" min={0} value={cfg.carIndex} onChange={e=>onChange({...cfg,carIndex:parseInt(e.target.value)||0})}
          style={{width:"100%",background:"#060c17",border:"1px solid #0f2040",borderRadius:3,padding:"3px 5px",color:"#e2e8f0",fontSize:8,fontFamily:"inherit",outline:"none"}}/>
      </div>
      <div>
        <div style={{fontSize:6.5,color:"#334155",marginBottom:2}}>MODE</div>
        <select value={cfg.mode} onChange={e=>onChange({...cfg,mode:e.target.value})}
          style={{width:"100%",background:"#060c17",border:"1px solid #0f2040",borderRadius:3,padding:"3px 5px",color:"#e2e8f0",fontSize:7.5,fontFamily:"inherit"}}>
          <option value="load">Load</option><option value="unload">Unload</option>
        </select>
      </div>
      <div>
        <div style={{fontSize:6.5,color:"#334155",marginBottom:2}}>ITEM</div>
        <input value={cfg.itemId||""} onChange={e=>onChange({...cfg,itemId:e.target.value||null})} placeholder="Desc_..."
          style={{width:"100%",background:"#060c17",border:"1px solid #0f2040",borderRadius:3,padding:"3px 5px",color:"#e2e8f0",fontSize:7.5,fontFamily:"inherit",outline:"none"}}/>
      </div>
    </div>
  </>;
}

function SplitterConfig({config,onChange}){
  const cfg={left:{rule:"Any"},center:{rule:"Any"},right:{rule:"Overflow"},...(config||{})};
  const rules=["Any","None","Overflow","Item"];
  return<>
    <div style={{fontSize:7,color:"#d97706",marginBottom:4}}>SMART SPLITTER OUTPUTS</div>
    {["left","center","right"].map(port=>(
      <div key={port} style={{display:"flex",alignItems:"center",gap:6,marginBottom:4}}>
        <span style={{fontSize:7.5,color:"#475569",width:40,textTransform:"uppercase"}}>{port}</span>
        <select value={cfg[port]?.rule||"Any"} onChange={e=>onChange({...cfg,[port]:{...cfg[port],rule:e.target.value}})}
          style={{flex:1,background:"#060c17",border:"1px solid #0f2040",borderRadius:3,padding:"3px 5px",color:"#e2e8f0",fontSize:7.5,fontFamily:"inherit"}}>
          {rules.map(r=><option key={r} value={r}>{r}</option>)}
        </select>
      </div>
    ))}
  </>;
}

function MergerConfig({config,onChange}){
  const cfg={priorityInput:1,...(config||{})};
  return<>
    <div style={{fontSize:7,color:"#d97706",marginBottom:4}}>PRIORITY MERGER</div>
    <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:8}}>
      <span style={{fontSize:7.5,color:"#475569"}}>Priority Input</span>
      <select value={cfg.priorityInput} onChange={e=>onChange({...cfg,priorityInput:parseInt(e.target.value)})}
        style={{flex:1,background:"#060c17",border:"1px solid #0f2040",borderRadius:3,padding:"3px 5px",color:"#e2e8f0",fontSize:7.5,fontFamily:"inherit"}}>
        {[1,2,3].map(n=><option key={n} value={n}>Input {n}</option>)}
      </select>
    </div>
  </>;
}

// ─── SELECTED CONNECTION PANEL ────────────────────────────────────────────────
function ConnectionPanel({conn,buildings,recipeData,onUpdate,onDelete}){
  const itemMap=recipeData?.itemMap||{};
  const src=buildings.find(b=>b.id===conn.from);
  const tgt=buildings.find(b=>b.id===conn.to);
  const srcDef=src?BUILDING_MAP[src.defId]:null;
  const tgtDef=tgt?BUILDING_MAP[tgt.defId]:null;
  const belt=BELT_TIERS.find(b=>b.id===conn.beltId);
  const warns=getConnectionWarnings(conn,buildings,itemMap);
  const overCap=isConnectionOverCapacity(conn);
  const isCrossFloor=src&&tgt&&(src.floor??0)!==(tgt.floor??0);
  return(
    <div style={{position:"absolute",bottom:12,right:12,width:220,background:"#09101fee",border:`1px solid ${overCap?"#ef444488":"#f59e0b44"}`,borderRadius:6,padding:12,backdropFilter:"blur(8px)",fontSize:9}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
        <div style={{fontSize:9,color:"#f59e0b",fontWeight:700}}>⚡ CONNECTION</div>
        <button onClick={onDelete} style={{background:"#ef444422",border:"1px solid #ef444455",borderRadius:3,color:"#ef4444",fontSize:9,padding:"2px 7px",cursor:"pointer",fontFamily:"inherit"}}>DEL</button>
      </div>
      {warns.map((w,i)=><div key={i} style={{padding:"3px 6px",background:"#ef444415",border:"1px solid #ef444433",borderRadius:3,color:"#fca5a5",fontSize:7.5,marginBottom:4}}>⚠ {w}</div>)}
      <div style={{fontSize:8,color:"#cbd5e1",marginBottom:8}}>{srcDef?.name||"?"} → {tgtDef?.name||"?"}</div>
      {isCrossFloor&&<div style={{fontSize:7.5,color:"#818cf8",marginBottom:6}}>Cross-floor: F{src?.floor??0} → F{tgt?.floor??0}</div>}
      <div style={{display:"grid",gap:5,marginBottom:8}}>
        <div>
          <div style={{fontSize:7,color:"#334155",marginBottom:2}}>TRANSPORT</div>
          <select value={conn.transportType||"belt"} onChange={e=>onUpdate({transportType:e.target.value})}
            style={{width:"100%",background:"#060c17",border:"1px solid #0f2040",borderRadius:3,padding:"3px 6px",color:"#e2e8f0",fontSize:8,fontFamily:"inherit"}}>
            {TRANSPORT_TYPES.map(t=><option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        {(conn.transportType==="belt"||conn.transportType==="lift")&&<div>
          <div style={{fontSize:7,color:"#334155",marginBottom:2}}>BELT TIER</div>
          <select value={conn.beltId||"mk1"} onChange={e=>onUpdate({beltId:e.target.value})}
            style={{width:"100%",background:"#060c17",border:"1px solid #0f2040",borderRadius:3,padding:"3px 6px",color:belt?.color||"#e2e8f0",fontSize:8,fontFamily:"inherit"}}>
            {BELT_TIERS.map(b=><option key={b.id} value={b.id}>{b.name} ({b.speed}/min)</option>)}
          </select>
        </div>}
        <div>
          <div style={{fontSize:7,color:"#334155",marginBottom:2}}>ITEM (optional)</div>
          <input value={conn.itemId||""} onChange={e=>onUpdate({itemId:e.target.value||null})} placeholder="Desc_ItemClass_C"
            style={{width:"100%",background:"#060c17",border:"1px solid #0f2040",borderRadius:3,padding:"3px 6px",color:"#e2e8f0",fontSize:8,fontFamily:"inherit",outline:"none",boxSizing:"border-box"}}/>
          {conn.itemId&&itemMap[conn.itemId]&&<div style={{fontSize:7,color:"#38bdf8",marginTop:1}}>→ {itemMap[conn.itemId].name}</div>}
        </div>
        <div>
          <div style={{fontSize:7,color:"#334155",marginBottom:2}}>RATE (/min, optional)</div>
          <input type="number" min={0} value={conn.rate??""} onChange={e=>onUpdate({rate:e.target.value===""?null:parseFloat(e.target.value)})}
            placeholder="—"
            style={{width:"100%",background:"#060c17",border:`1px solid ${overCap?"#ef444488":"#0f2040"}`,borderRadius:3,padding:"3px 6px",color:overCap?"#fca5a5":"#e2e8f0",fontSize:8,fontFamily:"inherit",outline:"none",boxSizing:"border-box"}}/>
          {overCap&&belt&&<div style={{fontSize:7,color:"#ef4444",marginTop:1}}>Max: {belt.speed}/min ({belt.name})</div>}
        </div>
        <div>
          <div style={{fontSize:7,color:"#334155",marginBottom:2}}>SOURCE PORT</div>
          <input value={conn.fromPort||""} onChange={e=>onUpdate({fromPort:e.target.value||null})} placeholder="output"
            style={{width:"100%",background:"#060c17",border:"1px solid #0f2040",borderRadius:3,padding:"3px 6px",color:"#e2e8f0",fontSize:8,fontFamily:"inherit",outline:"none",boxSizing:"border-box"}}/>
        </div>
        <div>
          <div style={{fontSize:7,color:"#334155",marginBottom:2}}>TARGET PORT</div>
          <input value={conn.toPort||""} onChange={e=>onUpdate({toPort:e.target.value||null})} placeholder="input"
            style={{width:"100%",background:"#060c17",border:"1px solid #0f2040",borderRadius:3,padding:"3px 6px",color:"#e2e8f0",fontSize:8,fontFamily:"inherit",outline:"none",boxSizing:"border-box"}}/>
        </div>
      </div>
    </div>
  );
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function App(){
  const fileInputRef=useRef(null);
  const svgRef=useRef(null);
  const stateRef=useRef({});
  const draggedDefIdRef=useRef(null); // tracks defId during drag-over

  const [zones,setZones]=useState(()=>_savedLayout?.zones||[]);
  const [buildings,setBuildings]=useState(()=>_savedLayout?.buildings||[]);
  const [connections,setConnections]=useState(()=>_savedLayout?.connections||[]);
  const [activeFloor,setActiveFloor]=useState(()=>_savedLayout?.activeFloor??0);

  const [recipeData,setRecipeData]=useState(null);
  const [recipeLoadError,setRecipeLoadError]=useState(null);

  const [tool,setTool]=useState("zone");
  const [selZone,setSelZone]=useState(null);
  const [selBuilding,setSelBuilding]=useState(null);
  const [selConn,setSelConn]=useState(null);

  const [paint,setPaint]=useState(null);
  const [zoneDraft,setZoneDraft]=useState(null);
  const paintColor="#3b82f6";

  const [connectSrc,setConnectSrc]=useState(null);
  const [pendingConn,setPendingConn]=useState(null);

  const [dragB,setDragB]=useState(null);
  const [dragZ,setDragZ]=useState(null);
  const [resizeZ,setResizeZ]=useState(null);
  const [panning,setPanning]=useState(null);
  const [viewport,setViewport]=useState({x:8,y:8,zoom:1});
  const [ghostDrop,setGhostDrop]=useState(null);

  const [search,setSearch]=useState("");
  const [filterCat,setFilterCat]=useState("All");
  const [palTab,setPalTab]=useState("buildings");

  const [rotateWarning,setRotateWarning]=useState(null);

  // Keep stateRef current — useLayoutEffect so it's set before any DOM events fire
  useLayoutEffect(()=>{
    stateRef.current={tool,connectSrc,buildings,zones,connections,viewport,activeFloor,selBuilding,selZone,selConn};
  });

  // ── Load Recipes.json once ─────────────────────────────────────────────────
  useEffect(()=>{
    fetch("/data/Recipes.json")
      .then(r=>{ if(!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then(raw=>{
        setRecipeData(normalizeRecipeDataset(raw));
      })
      .catch(err=>{
        setRecipeLoadError(err.message);
      });
  },[]);

  // ── localStorage autosave ─────────────────────────────────────────────────
  useEffect(()=>{
    try{
      localStorage.setItem("sfplanner_layout",JSON.stringify({
        version:2,activeFloor,
        recipeDataSource:{fileName:"Recipes.json"},
        zones,buildings,connections,
      }));
    }catch{ /* ignore quota errors */ }
  },[zones,buildings,connections,activeFloor]);

  // ── Coord helpers ──────────────────────────────────────────────────────────
  const toSVG=useCallback((cx,cy)=>{
    const r=svgRef.current?.getBoundingClientRect(); if(!r) return{x:0,y:0};
    const{x,y,zoom}=stateRef.current.viewport;
    return{x:(cx-r.left-x)/zoom, y:(cy-r.top-y-TOPBAR)/zoom};
  },[]);

  const toGrid=useCallback((cx,cy)=>{
    const{x,y}=toSVG(cx,cy);
    return{gx:Math.floor(x/CELL),gy:Math.floor(y/CELL)};
  },[toSVG]);

  // ── Palette drop ──────────────────────────────────────────────────────────
  const onDragStart=(e,defId)=>{
    e.dataTransfer.setData("defId",defId);
    e.dataTransfer.effectAllowed="copy";
    draggedDefIdRef.current=defId; // store for dragover ghost
  };

  const onCanvasDragOver=useCallback(e=>{
    e.preventDefault();
    const{gx,gy}=toGrid(e.clientX,e.clientY);
    const defId=draggedDefIdRef.current;
    const def=defId?BUILDING_MAP[defId]:null;
    const floor=stateRef.current.activeFloor;
    if(def){
      const nx=clamp(gx,0,GRID-def.w), ny=clamp(gy,0,GRID-def.h);
      const sz=getRotatedSize({defId,rotation:0});
      const valid=!buildingsCollide(stateRef.current.buildings,null,floor,nx,ny,sz.w,sz.h);
      setGhostDrop({gx:nx,gy:ny,defId,valid,w:sz.w,h:sz.h});
    }else{
      setGhostDrop({gx:clamp(gx,0,GRID-1),gy:clamp(gy,0,GRID-1),defId:null,valid:true,w:1,h:1});
    }
  },[toGrid]);

  const onCanvasDrop=useCallback(e=>{
    e.preventDefault();
    const defId=e.dataTransfer.getData("defId");
    const def=BUILDING_MAP[defId]; if(!def){setGhostDrop(null);draggedDefIdRef.current=null;return;}
    const{gx,gy}=toGrid(e.clientX,e.clientY);
    const floor=stateRef.current.activeFloor;
    const nx=clamp(gx,0,GRID-def.w), ny=clamp(gy,0,GRID-def.h);
    const sz=getRotatedSize({defId,rotation:0});
    if(!buildingsCollide(stateRef.current.buildings,null,floor,nx,ny,sz.w,sz.h)){
      const id=nextBuildingId();
      const nb=normalizeBuilding({id,defId,x:nx,y:ny,floor,rotation:0});
      setBuildings(p=>[...p,nb]);
      setSelBuilding(id); setSelZone(null); setSelConn(null);
    }
    setGhostDrop(null);
    draggedDefIdRef.current=null;
  },[toGrid]);

  // ── Building mouse down ────────────────────────────────────────────────────
  const onBuildingDown=useCallback((e,id)=>{
    const{tool,connectSrc,buildings}=stateRef.current;
    setSelZone(null); setSelConn(null);
    if(tool==="delete"){
      setBuildings(p=>p.filter(b=>b.id!==id));
      setConnections(p=>p.filter(c=>c.from!==id&&c.to!==id));
      setSelBuilding(null); return;
    }
    if(tool==="connect"){
      if(!connectSrc){ setConnectSrc(id); }
      else if(connectSrc!==id){ setPendingConn({from:connectSrc,to:id}); setConnectSrc(null); }
      else{ setConnectSrc(null); }
      return;
    }
    if(tool==="select"||tool==="place"){
      setSelBuilding(id);
      const b=buildings.find(x=>x.id===id); if(!b) return;
      setDragB({id,startSVG:toSVG(e.clientX,e.clientY),startPos:{x:b.x,y:b.y}});
    }
  },[toSVG]);

  const onBuildingCtx=useCallback(id=>{
    setBuildings(p=>p.filter(b=>b.id!==id));
    setConnections(p=>p.filter(c=>c.from!==id&&c.to!==id));
    setSelBuilding(s=>s===id?null:s);
  },[]);

  // ── Rotate selected building ───────────────────────────────────────────────
  const rotateBuilding=useCallback((id)=>{
    setRotateWarning(null);
    setBuildings(prev=>{
      const b=prev.find(x=>x.id===id); if(!b) return prev;
      const newRot=normalizeRotation((b.rotation??0)+90);
      const testB={...b,rotation:newRot};
      const sz=getRotatedSize(testB);
      if(b.x+sz.w>GRID||b.y+sz.h>GRID){
        setRotateWarning("Rotation exceeds grid bounds"); return prev;
      }
      if(buildingsCollide(prev,id,b.floor??0,b.x,b.y,sz.w,sz.h)){
        setRotateWarning("Rotation blocked by collision"); return prev;
      }
      return prev.map(x=>x.id===id?{...x,rotation:newRot}:x);
    });
  },[]);

  // ── Zone mouse down ────────────────────────────────────────────────────────
  const deleteZone=useCallback((id)=>{
    setZones(p=>p.filter(z=>z.id!==id));
    setBuildings(p=>p.map(b=>b.zoneId===id?{...b,zoneId:null}:b));
    setSelZone(s=>s===id?null:s);
  },[]);

  const onZoneDown=useCallback((e,id)=>{
    const{tool}=stateRef.current;
    if(tool==="delete"){deleteZone(id);return;}
    if(tool==="zone"){
      setSelZone(id);setSelBuilding(null);setSelConn(null);
      const sv=toSVG(e.clientX,e.clientY);
      const z=stateRef.current.zones.find(x=>x.id===id);
      if(z) setDragZ({id,startSVG:sv,startPos:{x:z.x,y:z.y}});
    }
  },[toSVG,deleteZone]);

  const onResizeHandleDown=useCallback((e,id,handle)=>{
    const z=stateRef.current.zones.find(x=>x.id===id); if(!z) return;
    setResizeZ({id,handle,startSVG:toSVG(e.clientX,e.clientY),startZone:{x:z.x,y:z.y,w:z.w,h:z.h}});
    setSelZone(id);
  },[toSVG]);

  const onSVGDown=useCallback(e=>{
    const{tool,viewport}=stateRef.current;
    if(e.button===1||(e.button===0&&e.altKey)){
      e.preventDefault();
      setPanning({sx:e.clientX,sy:e.clientY,vx:viewport.x,vy:viewport.y,moved:false}); return;
    }
    if(e.button!==0) return;
    if(tool==="zone"){
      const{gx,gy}=toGrid(e.clientX,e.clientY);
      const x0=clamp(gx,0,GRID-1),y0=clamp(gy,0,GRID-1);
      setPaint({x0,y0,x1:x0,y1:y0,active:true}); return;
    }
    setPanning({sx:e.clientX,sy:e.clientY,vx:viewport.x,vy:viewport.y,moved:false,isCanvasPan:true});
  },[toGrid]);

  const onSVGMove=useCallback(e=>{
    if(panning){
      const dx=e.clientX-panning.sx,dy=e.clientY-panning.sy;
      if(Math.abs(dx)>2||Math.abs(dy)>2){
        setPanning(p=>({...p,moved:true}));
        setViewport(v=>({...v,x:panning.vx+dx,y:panning.vy+dy}));
      }
    }
    if(paint?.active){
      const{gx,gy}=toGrid(e.clientX,e.clientY);
      setPaint(p=>({...p,x1:clamp(gx,0,GRID-1),y1:clamp(gy,0,GRID-1)}));
    }
    if(dragB){
      const sv=toSVG(e.clientX,e.clientY);
      const b=stateRef.current.buildings.find(x=>x.id===dragB.id); if(!b) return;
      const sz=getRotatedSize(b);
      const dx=(sv.x-dragB.startSVG.x)/CELL,dy=(sv.y-dragB.startSVG.y)/CELL;
      const nx=clamp(Math.round(dragB.startPos.x+dx),0,GRID-sz.w);
      const ny=clamp(Math.round(dragB.startPos.y+dy),0,GRID-sz.h);
      if(!buildingsCollide(stateRef.current.buildings,dragB.id,b.floor??0,nx,ny,sz.w,sz.h))
        setBuildings(p=>p.map(x=>x.id===dragB.id?{...x,x:nx,y:ny}:x));
    }
    if(resizeZ){
      const sv=toSVG(e.clientX,e.clientY);
      const{handle,startSVG,startZone}=resizeZ;
      const dx=Math.round((sv.x-startSVG.x)/CELL),dy=Math.round((sv.y-startSVG.y)/CELL);
      let{x,y,w,h}=startZone;
      if(handle.includes("n")){const ny=clamp(y+dy,0,y+h-1);h=h-(ny-y);y=ny;}
      if(handle.includes("s")){h=clamp(h+dy,1,GRID-y);}
      if(handle.includes("w")){const nx=clamp(x+dx,0,x+w-1);w=w-(nx-x);x=nx;}
      if(handle.includes("e")){w=clamp(w+dx,1,GRID-x);}
      setZones(p=>p.map(z=>z.id===resizeZ.id?{...z,x,y,w,h}:z));
    }
    if(dragZ){
      const sv=toSVG(e.clientX,e.clientY);
      const z=stateRef.current.zones.find(x=>x.id===dragZ.id); if(!z) return;
      const dx=(sv.x-dragZ.startSVG.x)/CELL,dy=(sv.y-dragZ.startSVG.y)/CELL;
      setZones(p=>p.map(x=>x.id===dragZ.id?{...x,x:clamp(Math.round(dragZ.startPos.x+dx),0,GRID-z.w),y:clamp(Math.round(dragZ.startPos.y+dy),0,GRID-z.h)}:x));
    }
  },[panning,paint,dragB,dragZ,resizeZ,toGrid,toSVG]);

  const onSVGUp=useCallback(()=>{
    if(panning?.isCanvasPan&&!panning?.moved){
      const{tool}=stateRef.current;
      if(tool==="connect") setConnectSrc(null);
      else{setSelBuilding(null);setSelZone(null);setSelConn(null);}
    }
    setPanning(null);setDragB(null);setDragZ(null);setResizeZ(null);
    if(paint?.active){
      const x=Math.min(paint.x0,paint.x1),y=Math.min(paint.y0,paint.y1);
      const w=Math.abs(paint.x1-paint.x0)+1,h=Math.abs(paint.y1-paint.y0)+1;
      if(w>=2||h>=2) setZoneDraft({x,y,w,h});
      setPaint(null);
    }
  },[paint,panning]);

  const onWheel=useCallback(e=>{
    e.preventDefault();
    const f=e.deltaY>0?0.88:1.14;
    const r=svgRef.current?.getBoundingClientRect(); if(!r) return;
    const mx=e.clientX-r.left,my=e.clientY-r.top;
    setViewport(v=>{
      const z=clamp(v.zoom*f,0.12,5);
      const s=z/v.zoom;
      return{zoom:z,x:mx-(mx-v.x)*s,y:my-(my-v.y)*s};
    });
  },[]);

  useEffect(()=>{
    const el=svgRef.current; if(!el) return;
    el.addEventListener("wheel",onWheel,{passive:false});
    return()=>el.removeEventListener("wheel",onWheel);
  },[onWheel]);

  // ── Keyboard ──────────────────────────────────────────────────────────────
  useEffect(()=>{
    const h=e=>{
      const tag=e.target.tagName.toLowerCase();
      if(tag==="input"||tag==="select"||tag==="textarea"||e.target.isContentEditable) return;
      const k=e.key;
      if(k==="Escape"){setConnectSrc(null);setPaint(null);setZoneDraft(null);setPendingConn(null);}
      if(k==="1") setTool("zone");
      if(k==="2") setTool("place");
      if(k==="3") setTool("connect");
      if(k==="4") setTool("select");
      if(k==="5") setTool("delete");
      if(k==="r"||k==="R"){
        const{selBuilding}=stateRef.current;
        if(selBuilding) rotateBuilding(selBuilding);
      }
      if(k==="Delete"||k==="Backspace"){
        const{selConn,selBuilding,selZone}=stateRef.current;
        if(selConn){setConnections(p=>p.filter(c=>c.id!==selConn));setSelConn(null);}
        else if(selBuilding){setBuildings(p=>p.filter(b=>b.id!==selBuilding));setConnections(p=>p.filter(c=>c.from!==selBuilding&&c.to!==selBuilding));setSelBuilding(null);}
        else if(selZone){deleteZone(selZone);}
      }
      if(k==="PageUp"){
        const cur=stateRef.current.activeFloor;
        const idx=FLOOR_OPTIONS.findIndex(f=>f.id===cur);
        if(idx<FLOOR_OPTIONS.length-1) setActiveFloor(FLOOR_OPTIONS[idx+1].id);
      }
      if(k==="PageDown"){
        const cur=stateRef.current.activeFloor;
        const idx=FLOOR_OPTIONS.findIndex(f=>f.id===cur);
        if(idx>0) setActiveFloor(FLOOR_OPTIONS[idx-1].id);
      }
    };
    window.addEventListener("keydown",h);
    return()=>window.removeEventListener("keydown",h);
  },[rotateBuilding,deleteZone]);

  // ── Zone modal confirm ────────────────────────────────────────────────────
  const confirmZone=useCallback((name,color)=>{
    if(!zoneDraft) return;
    const id=nextZoneId();
    setZones(p=>[...p,{id,name,color,...zoneDraft}]);
    setZoneDraft(null);
  },[zoneDraft]);

  // ── Connection pick ───────────────────────────────────────────────────────
  const pickConn=useCallback(({transportType,beltId})=>{
    if(!pendingConn) return;
    const exists=stateRef.current.connections.some(c=>c.from===pendingConn.from&&c.to===pendingConn.to);
    if(!exists){
      const id=nextConnectionId();
      setConnections(p=>[...p,normalizeConnection({id,from:pendingConn.from,to:pendingConn.to,transportType,beltId})]);
    }
    setPendingConn(null);
  },[pendingConn]);

  // ── Building update helper ────────────────────────────────────────────────
  const updateBuilding=useCallback((id,patch)=>{
    setBuildings(p=>p.map(b=>b.id===id?{...b,...patch}:b));
  },[]);

  const updateConnection=useCallback((id,patch)=>{
    setConnections(p=>p.map(c=>c.id===id?{...c,...patch}:c));
  },[]);

  // ── Stats ─────────────────────────────────────────────────────────────────
  // Stable empty fallbacks so useMemo deps don't change on every render
  const recipeMap=useMemo(()=>recipeData?.recipeMap||{},[recipeData]);
  const itemMap  =useMemo(()=>recipeData?.itemMap  ||{},[recipeData]);

  const activeFloorBuildings=useMemo(()=>buildings.filter(b=>(b.floor??0)===activeFloor),[buildings,activeFloor]);

  const zoneStats=useMemo(()=>zones.map(z=>{
    const inZone=buildings.filter(b=>{
      if(b.zoneId===z.id) return true;
      const sz=getRotatedSize(b);
      return b.x>=z.x&&b.y>=z.y&&b.x+sz.w<=z.x+z.w&&b.y+sz.h<=z.y+z.h;
    });
    const power=inZone.reduce((s,b)=>s+getEffectivePower(b),0);
    const usedArea=inZone.reduce((s,b)=>{const sz=getRotatedSize(b);return s+sz.w*sz.h;},0);
    return{zone:z,count:inZone.length,power,area:z.w*z.h,used:usedArea};
  }),[zones,buildings]);

  const totalPower=useMemo(()=>buildings.reduce((s,b)=>s+getEffectivePower(b),0),[buildings]);
  const floorPower=useMemo(()=>activeFloorBuildings.reduce((s,b)=>s+getEffectivePower(b),0),[activeFloorBuildings]);

  const overCapConns=useMemo(()=>connections.filter(isConnectionOverCapacity),[connections]);
  const missingRecipes=useMemo(()=>buildings.filter(b=>{
    const def=BUILDING_MAP[b.defId]; if(!def||def.cat!=="Production") return false;
    return !b.recipeId;
  }),[buildings]);
  const invalidAssignments=useMemo(()=>buildings.filter(b=>{
    if(!b.recipeId||!recipeMap) return false;
    const r=recipeMap[b.recipeId]; if(!r) return false;
    return !r.machineDefIds.includes(b.defId);
  }),[buildings,recipeMap]);

  // Production summary
  const productionSummary=useMemo(()=>buildProductionSummary(buildings,recipeMap),[buildings,recipeMap]);
  // floorProductionSummary available for future floor-scoped production view

  const filteredDefs=useMemo(()=>BUILDINGS.filter(b=>{
    const mc=filterCat==="All"||b.cat===filterCat;
    const ms=!search||b.name.toLowerCase().includes(search.toLowerCase());
    return mc&&ms;
  }),[filterCat,search]);

  // Selected entity data
  const selBData=selBuilding?buildings.find(b=>b.id===selBuilding):null;
  const selBDef =selBData?BUILDING_MAP[selBData.defId]:null;
  const selZData=selZone?zones.find(z=>z.id===selZone):null;
  const selZStat=selZData?zoneStats.find(s=>s.zone.id===selZone):null;
  const selCData=selConn?connections.find(c=>c.id===selConn):null;

  const toolHints={
    zone:    paint?.active?"Release to finish zone":"Click & drag to draw a zone rectangle",
    place:   "Drag from palette to place · Drag canvas to pan",
    connect: connectSrc?"▶ Click target building · ESC to cancel":"Click source building",
    select:  "Click to select · Drag to move · Drag canvas to pan",
    delete:  "Click building or zone to delete",
  };
  const TOOLS=[
    {id:"zone",   label:"ZONES",  key:"1",col:"#3b82f6"},
    {id:"place",  label:"PLACE",  key:"2",col:"#22c55e"},
    {id:"connect",label:"BELT",   key:"3",col:"#f59e0b"},
    {id:"select", label:"SELECT", key:"4",col:"#a78bfa"},
    {id:"delete", label:"DELETE", key:"5",col:"#ef4444"},
  ];

  // Cross-floor connection markers for active floor
  const crossFloorMarkers=useMemo(()=>{
    const markers=[];
    for(const conn of connections){
      const src=buildings.find(b=>b.id===conn.from);
      const tgt=buildings.find(b=>b.id===conn.to);
      if(!src||!tgt) continue;
      const sf=src.floor??0, tf=tgt.floor??0;
      if(sf===tf) continue;
      if(sf===activeFloor) markers.push({b:src,direction:tf-sf});
      if(tf===activeFloor) markers.push({b:tgt,direction:sf-tf});
    }
    return markers;
  },[connections,buildings,activeFloor]);

  // ─── RENDER ───────────────────────────────────────────────────────────────
  return(
    <div style={{display:"flex",height:"100vh",background:"#07090f",color:"#e2e8f0",fontFamily:"'Share Tech Mono',monospace",overflow:"hidden"}}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Share+Tech+Mono&family=Orbitron:wght@600;700;900&display=swap');
        ::-webkit-scrollbar{width:4px}::-webkit-scrollbar-track{background:#0a0f1a}::-webkit-scrollbar-thumb{background:#1e3a5f;border-radius:2px}
        .bitem{transition:.1s;cursor:grab;border:1px solid rgba(255,255,255,.06)}
        .bitem:hover{background:rgba(255,255,255,.06)!important;border-color:rgba(255,255,255,.18)!important;transform:translateX(2px)}
        .tb{transition:.12s;font-family:'Share Tech Mono',monospace;cursor:pointer}
        .tb:hover{filter:brightness(1.3)}
        .ctab{transition:.1s;cursor:pointer}
        .ctab:hover{background:rgba(255,255,255,.07)!important}
        @keyframes blink{0%,100%{opacity:1}50%{opacity:.35}}
      `}</style>

      {/* ═══ SIDEBAR ═══ */}
      <div style={{width:252,background:"#09101f",borderRight:"1px solid #0f2040",display:"flex",flexDirection:"column",flexShrink:0}}>
        {/* Header */}
        <div style={{padding:"12px 14px 8px",borderBottom:"1px solid #0f2040"}}>
          <div style={{fontFamily:"Orbitron",fontSize:9,fontWeight:900,color:"#f97316",letterSpacing:3}}>FICSIT Inc.</div>
          <div style={{fontFamily:"Orbitron",fontSize:16,fontWeight:700,color:"#fff",lineHeight:1.2}}>Factory Planner</div>
          <div style={{fontSize:7.5,color:"#334155",marginTop:1}}>75×75 Foundation Platform · v2</div>
          {recipeLoadError&&<div style={{fontSize:7,color:"#ef4444",marginTop:3}}>⚠ Recipes: {recipeLoadError}</div>}
          {recipeData&&<div style={{fontSize:7,color:"#22c55e33",marginTop:1}}>✓ {recipeData.diagnostics.productionCount} production recipes loaded</div>}
        </div>

        {/* Tools */}
        <div style={{display:"flex",gap:3,padding:"6px 8px 4px"}}>
          {TOOLS.map(t=>(
            <button key={t.id} className="tb" onClick={()=>{setTool(t.id);setConnectSrc(null);}}
              style={{flex:1,padding:"4px 1px",background:tool===t.id?t.col+"25":"transparent",
                border:`1px solid ${tool===t.id?t.col:"#1a2a3a"}`,borderRadius:3,
                color:tool===t.id?t.col:"#334155",fontSize:7,fontWeight:700,
                boxShadow:tool===t.id?`0 0 8px ${t.col}44`:"none",letterSpacing:.5}}>
              [{t.key}]<br/>{t.label}
            </button>
          ))}
        </div>

        {/* Hint */}
        <div style={{padding:"0 10px 4px"}}>
          <div style={{fontSize:7.5,color:tool==="connect"&&connectSrc?"#fde68a":"#334155",
            background:tool==="connect"&&connectSrc?"#f59e0b11":"transparent",
            border:tool==="connect"&&connectSrc?"1px solid #f59e0b33":"1px solid transparent",
            borderRadius:3,padding:"2px 6px"}}>
            {toolHints[tool]}
          </div>
        </div>

        {/* Floor selector */}
        <div style={{padding:"4px 8px",borderBottom:"1px solid #0f2040",display:"flex",alignItems:"center",gap:6}}>
          <span style={{fontSize:7,color:"#334155",whiteSpace:"nowrap"}}>FLOOR</span>
          <select value={activeFloor} onChange={e=>setActiveFloor(parseInt(e.target.value))}
            style={{flex:1,background:"#060c17",border:"1px solid #1e3a5f",borderRadius:3,padding:"3px 6px",color:"#60a5fa",fontSize:8,fontFamily:"inherit",cursor:"pointer"}}>
            {FLOOR_OPTIONS.map(f=>{
              const cnt=buildings.filter(b=>(b.floor??0)===f.id).length;
              return<option key={f.id} value={f.id}>{f.name}{cnt>0?` (${cnt})`:""}</option>;
            })}
          </select>
          <div style={{display:"flex",gap:2}}>
            <button onClick={()=>{const i=FLOOR_OPTIONS.findIndex(f=>f.id===activeFloor);if(i>0)setActiveFloor(FLOOR_OPTIONS[i-1].id);}} style={{...btnStyle,padding:"2px 5px",fontSize:10}}>▼</button>
            <button onClick={()=>{const i=FLOOR_OPTIONS.findIndex(f=>f.id===activeFloor);if(i<FLOOR_OPTIONS.length-1)setActiveFloor(FLOOR_OPTIONS[i+1].id);}} style={{...btnStyle,padding:"2px 5px",fontSize:10}}>▲</button>
          </div>
        </div>

        {/* Palette tabs */}
        <div style={{display:"flex",borderBottom:"1px solid #0f2040"}}>
          {[["buildings","BLDG"],["zones","ZONES"],["stats","STATS"],["production","PROD"],["diagnostics","DIAG"]].map(([id,label])=>(
            <button key={id} className="ctab" onClick={()=>setPalTab(id)}
              style={{flex:1,padding:"5px 2px",background:palTab===id?"#0f2040":"transparent",
                border:"none",borderBottom:palTab===id?"2px solid #f97316":"2px solid transparent",
                color:palTab===id?"#f97316":"#334155",fontSize:7,fontWeight:700,letterSpacing:.5}}>
              {label}
            </button>
          ))}
        </div>

        {/* ── BUILDINGS TAB ── */}
        {palTab==="buildings"&&<>
          <div style={{padding:"5px 8px 3px",display:"flex",gap:4}}>
            <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search..."
              style={{flex:1,background:"#060c17",border:"1px solid #0f2040",borderRadius:3,padding:"3px 8px",color:"#e2e8f0",fontSize:8,fontFamily:"inherit",outline:"none"}}/>
          </div>
          <div style={{display:"flex",flexWrap:"wrap",gap:2,padding:"2px 8px 3px"}}>
            {CATS.map(c=>(
              <button key={c} className="ctab" onClick={()=>setFilterCat(c)}
                style={{padding:"2px 5px",border:`1px solid ${filterCat===c?"#f97316":"#0f2040"}`,
                  borderRadius:2,background:filterCat===c?"#f9731618":"transparent",
                  color:filterCat===c?"#f97316":"#334155",fontSize:7,fontFamily:"inherit"}}>{c}</button>
            ))}
          </div>
          <div style={{flex:1,overflowY:"auto",padding:"0 6px 6px"}}>
            {filteredDefs.map(def=>(
              <div key={def.id} draggable onDragStart={e=>onDragStart(e,def.id)} className="bitem"
                style={{display:"flex",alignItems:"center",gap:5,padding:"4px 6px",marginBottom:2,borderRadius:3,background:"rgba(255,255,255,0.015)"}}>
                <div style={{width:26,height:26,borderRadius:2,background:def.color+"28",border:`1px solid ${def.color}44`,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,fontSize:11}}>{CAT_ICON[def.cat]||"🏭"}</div>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{fontSize:8,fontWeight:700,color:"#cbd5e1",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{def.name}</div>
                  <div style={{fontSize:6.5,color:"#334155",display:"flex",gap:4,marginTop:1}}>
                    <span>{def.w}×{def.h}fd</span>
                    <span style={{color:"#1e3a5f"}}>|</span>
                    <span>{def.mw}×{def.mh}m</span>
                    {def.power!==0&&<span style={{color:def.power>0?"#22c55e":"#ef4444"}}>{def.power>0?"+":""}{def.power}MW</span>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>}

        {/* ── ZONES TAB ── */}
        {palTab==="zones"&&(
          <div style={{flex:1,overflowY:"auto",padding:"6px"}}>
            {zones.length===0&&<div style={{fontSize:8,color:"#1e3a5f",padding:"12px 8px",textAlign:"center"}}>No zones yet.<br/>[1] Zone tool to draw.</div>}
            {zones.map(z=>{
              const stat=zoneStats.find(s=>s.zone.id===z.id);
              return(
                <div key={z.id} onClick={()=>{setSelZone(z.id);setSelBuilding(null);setSelConn(null);}}
                  style={{display:"flex",alignItems:"center",gap:7,padding:"6px 8px",marginBottom:3,borderRadius:4,
                    background:selZone===z.id?z.color+"20":"rgba(255,255,255,.02)",
                    border:`1px solid ${selZone===z.id?z.color:"rgba(255,255,255,.05)"}`,cursor:"pointer",transition:".12s"}}>
                  <div style={{width:9,height:9,borderRadius:2,background:z.color,flexShrink:0}}/>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{fontSize:8,fontWeight:700,color:"#cbd5e1",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{z.name}</div>
                    <div style={{fontSize:6.5,color:"#334155"}}>{z.w}×{z.h} fd · {stat?.count||0} bldgs
                      {stat?.power!==0&&<span style={{color:stat?.power>0?"#22c55e":"#ef4444",marginLeft:4}}>{stat?.power>0?"+":""}{parseFloat(stat?.power.toFixed(1))||0}MW</span>}
                    </div>
                  </div>
                  <button onClick={e=>{e.stopPropagation();deleteZone(z.id);}} style={{background:"transparent",border:"none",color:"#334155",cursor:"pointer",fontSize:10,padding:2}}>×</button>
                </div>
              );
            })}
          </div>
        )}

        {/* ── STATS TAB ── */}
        {palTab==="stats"&&(
          <div style={{flex:1,overflowY:"auto",padding:"8px"}}>
            <div style={{marginBottom:10}}>
              <div style={{fontSize:7,color:"#334155",letterSpacing:1,marginBottom:5}}>PLATFORM OVERVIEW</div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:4}}>
                {[
                  ["Total Bldgs",buildings.length],
                  ["This Floor",activeFloorBuildings.length],
                  ["Zones",zones.length],
                  ["Connections",connections.length],
                  ["Over Capacity",overCapConns.length,overCapConns.length>0?"#ef4444":undefined],
                  ["No Recipe",missingRecipes.length,missingRecipes.length>0?"#f59e0b":undefined],
                  ["Bad Recipe",invalidAssignments.length,invalidAssignments.length>0?"#ef4444":undefined],
                  ["Net Power (all)",formatPower(totalPower),totalPower>=0?"#22c55e":"#ef4444"],
                  ["Net Power (floor)",formatPower(floorPower),floorPower>=0?"#22c55e":"#ef4444"],
                ].map(([lbl,val,col])=>(
                  <div key={lbl} style={{background:"#060c17",borderRadius:3,padding:"5px 7px",border:"1px solid #0f2040"}}>
                    <div style={{fontSize:6.5,color:"#334155"}}>{lbl}</div>
                    <div style={{fontSize:10,fontWeight:700,color:col||"#cbd5e1",marginTop:1}}>{val}</div>
                  </div>
                ))}
              </div>
            </div>
            <div style={{fontSize:7,color:"#334155",letterSpacing:1,marginBottom:5}}>PER-ZONE</div>
            {zoneStats.map(({zone:z,count,power,area,used})=>(
              <div key={z.id} style={{marginBottom:7,borderRadius:4,border:`1px solid ${z.color}33`,overflow:"hidden"}}>
                <div style={{padding:"4px 8px",background:z.color+"20",display:"flex",justifyContent:"space-between"}}>
                  <span style={{fontSize:8,fontWeight:700,color:z.color}}>{z.name}</span>
                  <span style={{fontSize:6.5,color:"#334155"}}>{z.w}×{z.h}fd</span>
                </div>
                <div style={{padding:"4px 8px",display:"grid",gridTemplateColumns:"1fr 1fr",gap:3}}>
                  <div style={{fontSize:6.5,color:"#475569"}}>Buildings<br/><span style={{color:"#cbd5e1",fontSize:9}}>{count}</span></div>
                  <div style={{fontSize:6.5,color:"#475569"}}>Power<br/><span style={{color:power>=0?"#22c55e":"#ef4444",fontSize:9}}>{power>=0?"+":""}{parseFloat(power.toFixed(1))}MW</span></div>
                  <div style={{fontSize:6.5,color:"#475569"}}>Used<br/><span style={{color:"#cbd5e1",fontSize:9}}>{used}/{area}fd²</span></div>
                  <div style={{fontSize:6.5,color:"#475569"}}>Fill<br/><span style={{color:"#cbd5e1",fontSize:9}}>{area>0?Math.round(used/area*100):0}%</span></div>
                </div>
                <div style={{margin:"0 8px 5px",height:2,background:"#0f2040",borderRadius:2}}>
                  <div style={{height:"100%",borderRadius:2,background:z.color,width:`${area>0?Math.min(100,used/area*100):0}%`,transition:".3s"}}/>
                </div>
              </div>
            ))}
            {zones.length===0&&<div style={{fontSize:8,color:"#1e3a5f",textAlign:"center",padding:10}}>Draw zones to see stats.</div>}
          </div>
        )}

        {/* ── PRODUCTION TAB ── */}
        {palTab==="production"&&(
          <div style={{flex:1,overflowY:"auto",padding:"8px"}}>
            <div style={{fontSize:7,color:"#334155",letterSpacing:1,marginBottom:6}}>GROSS PRODUCTION SUMMARY</div>
            {!recipeData&&<div style={{fontSize:8,color:"#ef4444",padding:"8px"}}>Recipe data not loaded.</div>}
            {recipeData&&Object.keys(productionSummary).length===0&&<div style={{fontSize:8,color:"#334155",padding:"8px",textAlign:"center"}}>No active machines with recipes.</div>}
            {Object.entries(productionSummary).sort((a,b)=>{
              const netA=a[1].produced-a[1].consumed;
              const netB=b[1].produced-b[1].consumed;
              return Math.abs(netB)-Math.abs(netA);
            }).map(([itemId,{produced,consumed}])=>{
              const net=produced-consumed;
              const name=itemMap[itemId]?.name||itemId;
              return(
                <div key={itemId} style={{marginBottom:6,padding:"5px 8px",background:"#060c17",borderRadius:4,border:`1px solid ${net>0?"#22c55e33":net<0?"#ef444433":"#0f2040"}`}}>
                  <div style={{fontSize:8,fontWeight:700,color:"#cbd5e1",marginBottom:3}}>{name}</div>
                  <div style={{display:"flex",gap:8,fontSize:7}}>
                    {produced>0&&<span style={{color:"#22c55e"}}>↑ {formatRate(produced)}/m</span>}
                    {consumed>0&&<span style={{color:"#ef4444"}}>↓ {formatRate(consumed)}/m</span>}
                    <span style={{color:net>0?"#86efac":net<0?"#fca5a5":"#64748b",fontWeight:700}}>net {net>=0?"+":""}{formatRate(net)}/m</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ── DIAGNOSTICS TAB ── */}
        {palTab==="diagnostics"&&(
          <div style={{flex:1,overflowY:"auto",padding:"8px"}}>
            <div style={{fontSize:7,color:"#334155",letterSpacing:1,marginBottom:6}}>RECIPE DATA</div>
            {recipeLoadError&&<div style={{padding:"6px 8px",background:"#ef444415",border:"1px solid #ef444433",borderRadius:3,color:"#fca5a5",fontSize:7.5,marginBottom:8}}>Error: {recipeLoadError}</div>}
            {!recipeData&&!recipeLoadError&&<div style={{fontSize:8,color:"#475569"}}>Loading...</div>}
            {recipeData&&<>
              {[
                ["Source Recipes",   recipeData.diagnostics.sourceCount],
                ["Normalized",       recipeData.diagnostics.normalizedCount],
                ["Production",       recipeData.diagnostics.productionCount],
                ["Standard",         recipeData.diagnostics.standardCount],
                ["Alternate",        recipeData.diagnostics.alternateCount],
                ["Generator",        recipeData.diagnostics.generatorCount],
                ["Manual/Bench",     recipeData.diagnostics.manualCount],
                ["Build Gun",        recipeData.diagnostics.buildCount],
                ["Unique Items",     recipeData.diagnostics.itemCount],
              ].map(([lbl,val])=>(
                <div key={lbl} style={{display:"flex",justifyContent:"space-between",fontSize:7.5,padding:"3px 0",borderBottom:"1px solid #0f2040"}}>
                  <span style={{color:"#475569"}}>{lbl}</span>
                  <span style={{color:"#cbd5e1"}}>{val}</span>
                </div>
              ))}
              {recipeData.unknownProducedInClasses.length>0&&<>
                <div style={{fontSize:7,color:"#f59e0b",marginTop:8,marginBottom:4}}>UNKNOWN producedIn CLASSES</div>
                {recipeData.unknownProducedInClasses.map(c=><div key={c} style={{fontSize:7,color:"#92400e",padding:"2px 0"}}>{c}</div>)}
              </>}
              {recipeData.diagnostics.invalidDurations.length>0&&<>
                <div style={{fontSize:7,color:"#ef4444",marginTop:8,marginBottom:4}}>INVALID DURATIONS ({recipeData.diagnostics.invalidDurations.length})</div>
                {recipeData.diagnostics.invalidDurations.slice(0,5).map(c=><div key={c} style={{fontSize:7,color:"#7f1d1d",padding:"2px 0"}}>{c}</div>)}
              </>}
              <div style={{fontSize:7,color:"#334155",marginTop:8,marginBottom:4}}>LAYOUT CHECKS</div>
              {[
                ["Over-capacity belts", overCapConns.length, "#ef4444"],
                ["Production machines missing recipe", missingRecipes.length, "#f59e0b"],
                ["Invalid machine/recipe assignments", invalidAssignments.length, "#ef4444"],
              ].map(([lbl,cnt,col])=>(
                <div key={lbl} style={{display:"flex",justifyContent:"space-between",fontSize:7.5,padding:"3px 0",borderBottom:"1px solid #0f2040"}}>
                  <span style={{color:"#475569"}}>{lbl}</span>
                  <span style={{color:cnt>0?col:"#334155"}}>{cnt}</span>
                </div>
              ))}
              <button onClick={()=>downloadNormalizedRecipes(recipeData)}
                style={{marginTop:12,width:"100%",padding:"5px",background:"#1e3a5f22",border:"1px solid #1e3a5f",borderRadius:3,color:"#60a5fa",fontSize:8,cursor:"pointer",fontFamily:"inherit"}}>
                ↓ EXPORT NORMALIZED RECIPES
              </button>
            </>}
          </div>
        )}

        {/* Power footer */}
        <div style={{padding:"5px 10px",borderTop:"1px solid #0f2040",background:"#060c17"}}>
          <div style={{display:"flex",justifyContent:"space-between",fontSize:7.5,marginBottom:2}}>
            <span style={{color:"#22c55e"}}>+{buildings.reduce((s,b)=>{const p=getEffectivePower(b);return s+(p>0?p:0);},0).toFixed(0)}MW</span>
            <span style={{color:"#ef4444"}}>{buildings.reduce((s,b)=>{const p=getEffectivePower(b);return s+(p<0?p:0);},0).toFixed(0)}MW</span>
            <span style={{color:totalPower>=0?"#22c55e":"#ef4444",fontWeight:700}}>{totalPower>=0?"+":""}{totalPower.toFixed(0)}MW net</span>
          </div>
          <div style={{fontSize:6.5,color:"#334155",textAlign:"center"}}>Floor {activeFloor}: {floorPower>=0?"+":""}{floorPower.toFixed(0)}MW · {activeFloorBuildings.length} bldg</div>
        </div>
      </div>

      {/* ═══ CANVAS ═══ */}
      <div style={{flex:1,position:"relative",overflow:"hidden"}}>
        {/* Topbar */}
        <div style={{position:"absolute",top:0,left:0,right:0,height:TOPBAR,background:"rgba(6,10,20,0.96)",borderBottom:"1px solid #0f2040",display:"flex",alignItems:"center",gap:8,padding:"0 12px",zIndex:20,backdropFilter:"blur(6px)"}}>
          {/* Floor badge */}
          <div style={{background:"#1e3a5f",borderRadius:4,padding:"2px 8px",fontSize:8,color:"#60a5fa",fontWeight:700,whiteSpace:"nowrap"}}>
            {FLOOR_OPTIONS.find(f=>f.id===activeFloor)?.name||`F${activeFloor}`}
          </div>
          <span style={{fontSize:8,color:tool==="connect"&&connectSrc?"#fde68a":"#1e3a5f",flex:1}}>
            {tool==="connect"&&connectSrc&&<span style={{display:"inline-block",width:6,height:6,borderRadius:"50%",background:"#f59e0b",marginRight:5,animation:"blink 1s infinite"}}/>}
            {toolHints[tool]}
          </span>
          <div style={{display:"flex",gap:4,alignItems:"center"}}>
            <span style={{fontSize:7.5,color:"#1e3a5f"}}>75×75fd</span>
            <button onClick={()=>exportLayout(zones,buildings,connections,activeFloor)}
              style={{background:"#064e3b22",border:"1px solid #064e3b",borderRadius:3,color:"#34d399",fontSize:7.5,padding:"2px 8px",cursor:"pointer",fontFamily:"inherit",fontWeight:700}}>↓ SAVE</button>
            <button onClick={()=>fileInputRef.current?.click()}
              style={{background:"#1e3a5f22",border:"1px solid #1e3a5f",borderRadius:3,color:"#60a5fa",fontSize:7.5,padding:"2px 8px",cursor:"pointer",fontFamily:"inherit",fontWeight:700}}>↑ LOAD</button>
            <button onClick={()=>{if(fileInputRef.current){fileInputRef.current.dataset.mode="merge";fileInputRef.current.click();}}}
              style={{background:"#312e8122",border:"1px solid #312e81",borderRadius:3,color:"#a78bfa",fontSize:7.5,padding:"2px 8px",cursor:"pointer",fontFamily:"inherit",fontWeight:700}}>⊕ MERGE</button>
            <input ref={fileInputRef} type="file" accept=".json" style={{display:"none"}}
              onChange={e=>{
                const file=e.target.files?.[0]; if(!file) return;
                const mode=e.target.dataset.mode||"load";
                importLayoutFile(file,data=>{
                  if(mode==="merge"){
                    const merged=mergeLayouts({zones,buildings,connections},data);
                    setZones(merged.zones); setBuildings(merged.buildings); setConnections(merged.connections);
                  }else{
                    setZones(data.zones||[]); setBuildings(data.buildings||[]); setConnections(data.connections||[]);
                    setActiveFloor(data.activeFloor??0);
                    seedIdCounters(data.zones||[],data.buildings||[],data.connections||[]);
                    setSelZone(null); setSelBuilding(null); setSelConn(null);
                  }
                });
                e.target.value=""; e.target.dataset.mode="load";
              }}/>
            <div style={{width:1,height:14,background:"#0f2040"}}/>
            <button onClick={()=>setViewport({x:8,y:8,zoom:1})} style={{background:"transparent",border:"1px solid #0f2040",borderRadius:3,color:"#334155",fontSize:7.5,padding:"2px 7px",cursor:"pointer",fontFamily:"inherit"}}>RESET</button>
            <button onClick={()=>{if(confirm("Clear everything?")){setZones([]);setBuildings([]);setConnections([]);setSelZone(null);setSelBuilding(null);setSelConn(null);setRotateWarning(null);}}}
              style={{background:"transparent",border:"1px solid #ef444430",borderRadius:3,color:"#ef4444",fontSize:7.5,padding:"2px 7px",cursor:"pointer",fontFamily:"inherit"}}>CLEAR</button>
            <span style={{fontSize:7.5,color:"#1e3a5f",minWidth:28,textAlign:"right"}}>{Math.round(viewport.zoom*100)}%</span>
          </div>
        </div>

        {/* SVG canvas */}
        <svg ref={svgRef}
          style={{width:"100%",height:"100%",display:"block",
            cursor:panning?.moved?"grabbing":resizeZ?"crosshair":tool==="zone"?"crosshair":tool==="delete"?"crosshair":tool==="connect"?"crosshair":"grab"}}
          onMouseDown={onSVGDown} onMouseMove={onSVGMove} onMouseUp={onSVGUp} onMouseLeave={onSVGUp}
          onDragOver={onCanvasDragOver} onDrop={onCanvasDrop}>
          <defs>
            <pattern id="grid10" patternUnits="userSpaceOnUse" width={CELL*10} height={CELL*10}>
              <path d={`M ${CELL*10} 0 L 0 0 0 ${CELL*10}`} fill="none" stroke="#0c1f35" strokeWidth={.5}/>
            </pattern>
            <pattern id="grid1" patternUnits="userSpaceOnUse" width={CELL} height={CELL}>
              <path d={`M ${CELL} 0 L 0 0 0 ${CELL}`} fill="none" stroke="#0a1828" strokeWidth={.25}/>
            </pattern>
            <marker id="arrow" markerWidth={7} markerHeight={7} refX={6} refY={3.5} orient="auto">
              <path d="M0,0 L0,7 L7,3.5 z" fill="#f59e0b"/>
            </marker>
            <marker id="arrowRed" markerWidth={7} markerHeight={7} refX={6} refY={3.5} orient="auto">
              <path d="M0,0 L0,7 L7,3.5 z" fill="#ef4444"/>
            </marker>
          </defs>
          <g transform={`translate(${viewport.x},${viewport.y+TOPBAR}) scale(${viewport.zoom})`}>
            <rect width={GRID*CELL} height={GRID*CELL} fill="#070d1a"/>
            <rect width={GRID*CELL} height={GRID*CELL} fill="url(#grid1)"/>
            <rect width={GRID*CELL} height={GRID*CELL} fill="url(#grid10)"/>
            <rect width={GRID*CELL} height={GRID*CELL} fill="none" stroke="#1e3a5f" strokeWidth={2} rx={1}/>
            {["0,0","75,0","0,75","75,75"].map(label=>{
              const[lx,ly]=label.split(",").map(Number);
              return<text key={label} x={lx*CELL+(lx>0?-2:2)} y={ly*CELL+(ly>0?-2:10)} fill="#1e3a5f" fontSize={7} textAnchor={lx>0?"end":"start"} fontFamily="'Share Tech Mono',monospace">{label}</text>;
            })}

            {/* Zones */}
            {zones.map(z=>(
              <ZoneRect key={z.id} zone={z} selected={selZone} tool={tool}
                onClick={id=>{
                  if(tool==="delete"){deleteZone(id);}
                  else{setSelZone(id);setSelBuilding(null);setSelConn(null);}
                }}
                onMouseDown={onZoneDown} onResizeHandleDown={onResizeHandleDown}/>
            ))}

            {/* Zone paint preview */}
            <PaintPreview paint={paint} color={paintColor}/>

            {/* Belt connections (same-floor only) */}
            {connections.map(conn=>{
              const fromB=buildings.find(b=>b.id===conn.from);
              const toB  =buildings.find(b=>b.id===conn.to);
              if(!fromB||!toB) return null;
              if((fromB.floor??0)!==activeFloor||(toB.floor??0)!==activeFloor) return null;
              const beltDef=BELT_TIERS.find(b=>b.id===conn.beltId);
              return<BeltLine key={conn.id} conn={conn} fromB={fromB} toB={toB}
                beltDef={beltDef} selected={selConn===conn.id} itemMap={itemMap}
                onClick={()=>{setSelConn(s=>s===conn.id?null:conn.id);setSelBuilding(null);setSelZone(null);}}/>;
            })}

            {/* Buildings on active floor */}
            {buildings.filter(b=>(b.floor??0)===activeFloor).map(b=>{
              const def=BUILDING_MAP[b.defId]; if(!def) return null;
              return<BuildingRect key={b.id} placed={b} def={def} selected={selBuilding}
                connectingFrom={connectSrc} tool={tool} recipeMap={recipeMap} itemMap={itemMap}
                onMouseDown={onBuildingDown} onContextMenu={onBuildingCtx}/>;
            })}

            {/* Cross-floor markers */}
            {crossFloorMarkers.map((m,i)=><CrossFloorMarker key={i} b={m.b} direction={m.direction}/>)}

            {/* Connect source pulse */}
            {connectSrc&&(()=>{
              const b=buildings.find(x=>x.id===connectSrc);
              const d=b?BUILDING_MAP[b.defId]:null;
              if(!b||!d||(b.floor??0)!==activeFloor) return null;
              const sz=getRotatedSize(b);
              return<circle cx={(b.x+sz.w/2)*CELL} cy={(b.y+sz.h/2)*CELL} r={9} fill="#f59e0b" opacity={.45}/>;
            })()}

            {/* Ghost drop — green=valid, red=blocked */}
            {ghostDrop&&(()=>{
              const gw=(ghostDrop.w||1)*CELL, gh=(ghostDrop.h||1)*CELL;
              const col=ghostDrop.valid?"#22c55e":"#ef4444";
              const def=ghostDrop.defId?BUILDING_MAP[ghostDrop.defId]:null;
              return<g style={{pointerEvents:"none"}}>
                <rect x={ghostDrop.gx*CELL} y={ghostDrop.gy*CELL} width={gw} height={gh}
                  fill={col} opacity={.15} stroke={col} strokeWidth={1.5} strokeDasharray="3 2" rx={2}/>
                {def&&gw>14&&gh>10&&<text x={ghostDrop.gx*CELL+gw/2} y={ghostDrop.gy*CELL+gh/2+3}
                  textAnchor="middle" fill={col} fontSize={7} opacity={.8}
                  fontFamily="'Share Tech Mono',monospace">{def.name}</text>}
              </g>;
            })()}
          </g>
        </svg>

        {/* ── Selected building panel ── */}
        {selBDef&&selBData&&(
          <BuildingPanel
            building={selBData} def={selBDef} recipeData={recipeData}
            zones={zones} buildings={buildings}
            rotateWarning={rotateWarning}
            onUpdate={patch=>updateBuilding(selBuilding,patch)}
            onDelete={()=>{setBuildings(p=>p.filter(b=>b.id!==selBuilding));setConnections(p=>p.filter(c=>c.from!==selBuilding&&c.to!==selBuilding));setSelBuilding(null);}}
            onRotate={()=>rotateBuilding(selBuilding)}/>
        )}

        {/* ── Selected zone panel ── */}
        {selZData&&selZStat&&!selBuilding&&(
          <div style={{position:"absolute",bottom:12,right:12,width:210,background:"#09101fee",border:`1px solid ${selZData.color}44`,borderRadius:6,padding:12,backdropFilter:"blur(8px)"}}>
            <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:8}}>
              <div style={{width:12,height:12,borderRadius:2,background:selZData.color,flexShrink:0}}/>
              <div style={{fontSize:11,fontWeight:700,color:selZData.color}}>{selZData.name}</div>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:5,fontSize:8.5}}>
              <div><div style={{color:"#1e3a5f",fontSize:7}}>SIZE</div><div style={{color:"#cbd5e1"}}>{selZData.w}×{selZData.h} fd</div></div>
              <div><div style={{color:"#1e3a5f",fontSize:7}}>AREA</div><div style={{color:"#cbd5e1"}}>{selZData.w*selZData.h} fd²</div></div>
              <div><div style={{color:"#1e3a5f",fontSize:7}}>BUILDINGS</div><div style={{color:"#cbd5e1"}}>{selZStat.count}</div></div>
              <div><div style={{color:"#1e3a5f",fontSize:7}}>POWER</div><div style={{color:selZStat.power>=0?"#22c55e":"#ef4444"}}>{selZStat.power>=0?"+":""}{parseFloat(selZStat.power.toFixed(1))}MW</div></div>
              <div><div style={{color:"#1e3a5f",fontSize:7}}>USED</div><div style={{color:"#cbd5e1"}}>{selZStat.used}/{selZStat.area} fd²</div></div>
              <div><div style={{color:"#1e3a5f",fontSize:7}}>FILL</div><div style={{color:"#cbd5e1"}}>{selZStat.area>0?Math.round(selZStat.used/selZStat.area*100):0}%</div></div>
            </div>
            <div style={{marginTop:6,height:3,background:"#0f2040",borderRadius:2,overflow:"hidden"}}>
              <div style={{height:"100%",borderRadius:2,background:selZData.color,width:`${selZStat.area>0?Math.min(100,selZStat.used/selZStat.area*100):0}%`,transition:".3s"}}/>
            </div>
            <button onClick={()=>deleteZone(selZone)} style={{marginTop:8,width:"100%",padding:"4px",background:"#ef444418",border:"1px solid #ef444433",borderRadius:3,color:"#ef4444",fontSize:8,cursor:"pointer",fontFamily:"inherit"}}>DELETE ZONE</button>
          </div>
        )}

        {/* ── Selected connection panel ── */}
        {selCData&&!selBuilding&&!selZone&&(
          <ConnectionPanel conn={selCData} buildings={buildings} recipeData={recipeData}
            onUpdate={patch=>updateConnection(selConn,patch)}
            onDelete={()=>{setConnections(p=>p.filter(c=>c.id!==selConn));setSelConn(null);}}/>
        )}
      </div>

      {/* ═══ MODALS ═══ */}
      {zoneDraft&&<ZoneModal draft={zoneDraft} onConfirm={confirmZone} onCancel={()=>setZoneDraft(null)}/>}
      {pendingConn&&<ConnectionPicker onPick={pickConn} onCancel={()=>setPendingConn(null)}/>}
      <Analytics />
    </div>
  );
}
