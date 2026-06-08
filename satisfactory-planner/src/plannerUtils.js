// ─── BUILDINGS ────────────────────────────────────────────────────────────────
export const GRID = 75;
export const CELL = 11;
export const TOPBAR = 48;

export const BUILDINGS = [
  // Production
  { id:"Constructor",    name:"Constructor",          cat:"Production", color:"#22c55e", w:1, h:2, mw:8,  mh:10, power:-4   },
  { id:"Smelter",        name:"Smelter",              cat:"Production", color:"#22c55e", w:1, h:2, mw:6,  mh:9,  power:-4   },
  { id:"Foundry",        name:"Foundry",              cat:"Production", color:"#22c55e", w:2, h:2, mw:10, mh:9,  power:-16  },
  { id:"Assembler",      name:"Assembler",            cat:"Production", color:"#22c55e", w:2, h:2, mw:10, mh:15, power:-15  },
  { id:"Manufacturer",   name:"Manufacturer",         cat:"Production", color:"#22c55e", w:3, h:3, mw:18, mh:19, power:-55  },
  { id:"Packager",       name:"Packager",             cat:"Production", color:"#22c55e", w:1, h:1, mw:8,  mh:8,  power:-10  },
  { id:"Refinery",       name:"Refinery",             cat:"Production", color:"#22c55e", w:2, h:3, mw:10, mh:20, power:-30  },
  { id:"Blender",        name:"Blender",              cat:"Production", color:"#22c55e", w:3, h:2, mw:18, mh:16, power:-75  },
  { id:"Accelerator",    name:"Particle Accelerator", cat:"Production", color:"#86efac", w:3, h:5, mw:24, mh:38, power:-500 },
  { id:"Converter",      name:"Converter",            cat:"Production", color:"#86efac", w:2, h:2, mw:10, mh:10, power:-400 },
  { id:"QuantumEnc",     name:"Quantum Encoder",      cat:"Production", color:"#86efac", w:3, h:3, mw:20, mh:20, power:-400 },
  // Extractors
  { id:"MinerMk1",       name:"Miner Mk.1",           cat:"Extractor",  color:"#f97316", w:1, h:2, mw:6,  mh:14, power:-5   },
  { id:"MinerMk2",       name:"Miner Mk.2",           cat:"Extractor",  color:"#f97316", w:1, h:2, mw:6,  mh:14, power:-15  },
  { id:"MinerMk3",       name:"Miner Mk.3",           cat:"Extractor",  color:"#f97316", w:1, h:2, mw:6,  mh:14, power:-45  },
  { id:"OilExtractor",   name:"Oil Extractor",        cat:"Extractor",  color:"#f97316", w:2, h:3, mw:12, mh:20, power:-40  },
  { id:"WaterExtractor", name:"Water Extractor",      cat:"Extractor",  color:"#06b6d4", w:3, h:3, mw:20, mh:20, power:-20  },
  { id:"WellPressurizer",name:"Well Pressurizer",     cat:"Extractor",  color:"#ea580c", w:3, h:3, mw:20, mh:20, power:-150 },
  { id:"WellExtractor",  name:"Well Extractor",       cat:"Extractor",  color:"#c2410c", w:1, h:1, mw:4,  mh:4,  power:0    },
  // Power
  { id:"BiomassBurner",  name:"Biomass Burner",       cat:"Power",      color:"#ef4444", w:1, h:1, mw:8,  mh:8,  power:30   },
  { id:"CoalGen",        name:"Coal Generator",       cat:"Power",      color:"#ef4444", w:2, h:4, mw:10, mh:26, power:75   },
  { id:"FuelGen",        name:"Fuel Generator",       cat:"Power",      color:"#ef4444", w:3, h:3, mw:20, mh:20, power:250  },
  { id:"GeoThermal",     name:"Geothermal Gen.",      cat:"Power",      color:"#ec4899", w:3, h:3, mw:19, mh:20, power:200  },
  { id:"NuclearPlant",   name:"Nuclear Power Plant",  cat:"Power",      color:"#a855f7", w:5, h:6, mw:38, mh:43, power:2500 },
  { id:"PowerStorage",   name:"Power Storage",        cat:"Power",      color:"#fbbf24", w:1, h:1, mw:6,  mh:6,  power:0    },
  { id:"PowerSwitch",    name:"Power Switch",         cat:"Power",      color:"#fde047", w:1, h:1, mw:2,  mh:2,  power:0    },
  // Storage
  { id:"StorageMk1",     name:"Storage Container",    cat:"Storage",    color:"#3b82f6", w:1, h:2, mw:5,  mh:10, power:0    },
  { id:"StorageMk2",     name:"Indust. Storage",      cat:"Storage",    color:"#3b82f6", w:1, h:2, mw:5,  mh:10, power:0    },
  { id:"FluidBuffer",    name:"Fluid Buffer",         cat:"Storage",    color:"#0284c7", w:1, h:1, mw:6,  mh:6,  power:0    },
  { id:"IndustrialTank", name:"Industrial Tank",      cat:"Storage",    color:"#0284c7", w:2, h:2, mw:14, mh:14, power:0    },
  { id:"DimensionalDepot",name:"Dimensional Depot",   cat:"Storage",    color:"#38bdf8", w:1, h:1, mw:8,  mh:8,  power:0    },
  // Logistics
  { id:"Splitter",       name:"Splitter",             cat:"Logistics",  color:"#f59e0b", w:1, h:1, mw:2,  mh:2,  power:0    },
  { id:"SmartSplitter",  name:"Smart Splitter",       cat:"Logistics",  color:"#d97706", w:1, h:1, mw:2,  mh:2,  power:0    },
  { id:"Merger",         name:"Merger",               cat:"Logistics",  color:"#f59e0b", w:1, h:1, mw:2,  mh:2,  power:0    },
  { id:"PriorityMerger", name:"Priority Merger",      cat:"Logistics",  color:"#d97706", w:1, h:1, mw:2,  mh:2,  power:0    },
  { id:"ConveyorLift",   name:"Conveyor Lift",        cat:"Logistics",  color:"#f59e0b", w:1, h:1, mw:2,  mh:2,  power:0    },
  { id:"AwesomeSink",    name:"AWESOME Sink",         cat:"Logistics",  color:"#a78bfa", w:2, h:2, mw:16, mh:16, power:-30  },
  { id:"DronePort",      name:"Drone Port",           cat:"Logistics",  color:"#60a5fa", w:3, h:3, mw:19, mh:24, power:-30  },
  { id:"TrainStation",   name:"Train Station",        cat:"Logistics",  color:"#818cf8", w:5, h:2, mw:34, mh:16, power:0    },
  { id:"CargoPlatform",  name:"Cargo Platform",       cat:"Logistics",  color:"#818cf8", w:5, h:2, mw:34, mh:16, power:0    },
  { id:"FluidPlatform",  name:"Fluid Freight Platform",cat:"Logistics", color:"#38bdf8", w:5, h:2, mw:34, mh:16, power:0    },
  { id:"EmptyPlatform",  name:"Empty Platform",       cat:"Logistics",  color:"#64748b", w:5, h:2, mw:34, mh:16, power:0    },
  // Special
  { id:"SpaceElevator",  name:"Space Elevator",       cat:"Special",    color:"#e2e8f0", w:7, h:7, mw:54, mh:54, power:0    },
  { id:"HUB",            name:"The HUB",              cat:"Special",    color:"#94a3b8", w:2, h:4, mw:14, mh:26, power:0    },
  { id:"MAM",            name:"M.A.M.",               cat:"Special",    color:"#94a3b8", w:1, h:2, mw:5,  mh:9,  power:0    },
];

export const BUILDING_MAP = Object.fromEntries(BUILDINGS.map(b => [b.id, b]));
export const CATS = ["All", ...new Set(BUILDINGS.map(b => b.cat))];
export const CAT_ICON = { Production:"⚙", Extractor:"⛏", Power:"⚡", Storage:"📦", Logistics:"↔", Special:"★" };

export const BELT_TIERS = [
  { id:"mk1", name:"Mk.1", speed:60,   color:"#78350f" },
  { id:"mk2", name:"Mk.2", speed:120,  color:"#92400e" },
  { id:"mk3", name:"Mk.3", speed:270,  color:"#b45309" },
  { id:"mk4", name:"Mk.4", speed:480,  color:"#d97706" },
  { id:"mk5", name:"Mk.5", speed:780,  color:"#f59e0b" },
  { id:"mk6", name:"Mk.6", speed:1200, color:"#fcd34d" },
];

export const ZONE_PRESETS = [
  { name:"Iron",         color:"#b45309" },
  { name:"Copper",       color:"#c2410c" },
  { name:"Steel",        color:"#475569" },
  { name:"Caterium",     color:"#a16207" },
  { name:"Coal Power",   color:"#1e293b" },
  { name:"Oil",          color:"#1e1b4b" },
  { name:"Train Station",color:"#312e81" },
  { name:"Logistics",    color:"#064e3b" },
  { name:"Nuclear",      color:"#4c1d95" },
  { name:"Quartz",       color:"#be185d" },
  { name:"Bauxite",      color:"#7c2d12" },
];

export const FLOOR_OPTIONS = [
  { id:-1, name:"Logistics Basement" },
  { id:0,  name:"Ground Floor"       },
  { id:1,  name:"Floor 1"            },
  { id:2,  name:"Floor 2"            },
  { id:3,  name:"Floor 3"            },
  { id:4,  name:"Floor 4"            },
];

export const TRANSPORT_TYPES = ["belt","lift","pipe","rail","manual"];

export const BUILDING_ROLES = [
  "production","input-buffer","output-buffer","train-buffer",
  "dimensional-depot-buffer","overflow-buffer","logistics",
];

// ─── PRODUCED_IN → BUILDING mapping ──────────────────────────────────────────
export const PRODUCED_IN_TO_BUILDING = {
  Desc_ConstructorMk1_C:  "Constructor",
  Desc_SmelterMk1_C:      "Smelter",
  Desc_FoundryMk1_C:      "Foundry",
  Desc_AssemblerMk1_C:    "Assembler",
  Desc_ManufacturerMk1_C: "Manufacturer",
  Desc_Packager_C:        "Packager",
  Desc_OilRefinery_C:     "Refinery",
  Desc_Blender_C:         "Blender",
  Desc_HadronCollider_C:  "Accelerator",
  Desc_Converter_C:       "Converter",
  Desc_QuantumEncoder_C:  "QuantumEnc",
  Desc_GeneratorNuclear_C:"NuclearPlant",
};

// Item display name overrides (Satisfactory uses non-obvious class names)
export const ITEM_NAME_OVERRIDES = {
  Desc_Stone_C:       "Limestone",
  Desc_Cement_C:      "Concrete",
  Desc_IronScrew_C:   "Screw",
  Desc_SteelPlate_C:  "Steel Beam",
  Desc_OreIron_C:     "Iron Ore",
  Desc_OreCopper_C:   "Copper Ore",
  Desc_OreGold_C:     "Caterium Ore",
  Desc_GoldIngot_C:   "Caterium Ingot",
  Desc_Coal_C:        "Coal",
  Desc_RawQuartz_C:   "Raw Quartz",
};

// ─── HELPERS ─────────────────────────────────────────────────────────────────
export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

export function rectsOverlap(a, b) {
  return !(a.x+a.w<=b.x || b.x+b.w<=a.x || a.y+a.h<=b.y || b.y+b.h<=a.y);
}

export function normalizeRotation(rot) {
  const r = (((rot||0) % 360) + 360) % 360;
  return [0,90,180,270].includes(r) ? r : 0;
}

export function getRotatedSize(building) {
  const def = BUILDING_MAP[building.defId];
  if (!def) return { w:1, h:1 };
  const rot = normalizeRotation(building.rotation);
  return (rot===90||rot===270) ? { w:def.h, h:def.w } : { w:def.w, h:def.h };
}

export function formatRate(value) {
  if (value===null||value===undefined||!isFinite(value)) return "—";
  return String(parseFloat(value.toFixed(3)));
}

export function formatPower(value) {
  if (value===null||value===undefined||!isFinite(value)) return "—";
  const v = parseFloat(value.toFixed(2));
  return (v>=0?"+":"")+v+" MW";
}

// ─── RECIPE NORMALIZATION ─────────────────────────────────────────────────────

export function prettifyClassName(className) {
  let s = className
    .replace(/^(Desc_|BP_|FG_)/,"")
    .replace(/_C$/,"")
    .replace(/_/g," ");
  s = s.replace(/([a-z])([A-Z])/g,"$1 $2")
       .replace(/([A-Z]+)([A-Z][a-z])/g,"$1 $2");
  return s.replace(/\s+/g," ").trim();
}

export function classifyRecipe(r) {
  if (r.producedInRaw.includes("Desc_GeneratorNuclear_C")) return "generator-consumption";
  if (r.machineDefIds.length > 0) return "production";
  if (r.inBuildGun)    return "build";
  if (r.inWorkshop)    return "workshop";
  if (r.inCustomizer)  return "customizer";
  if (r.inCraftBench)  return "manual";
  return "unknown";
}

export function normalizeRecipeDataset(rawData) {
  const sourceRecipes = Object.values(rawData).flat().filter(Boolean);

  // Deduplicate by className
  const seen = new Set();
  const unique = [];
  for (const r of sourceRecipes) {
    if (r.className && !seen.has(r.className)) { seen.add(r.className); unique.push(r); }
  }

  const unknownProducedInClasses = [];
  const invalidDurations = [];
  const noProducts = [];
  const noIngredients = [];

  const recipes = unique.map(r => {
    const dur = r.duration;
    const valid = typeof dur === "number" && isFinite(dur) && dur > 0;
    if (!valid) invalidDurations.push(r.className);

    const producedInRaw = Array.isArray(r.producedIn) ? r.producedIn : [];
    const machineDefIds = [];
    for (const pid of producedInRaw) {
      const mapped = PRODUCED_IN_TO_BUILDING[pid];
      if (mapped) { if (!machineDefIds.includes(mapped)) machineDefIds.push(mapped); }
      else if (!unknownProducedInClasses.includes(pid)) unknownProducedInClasses.push(pid);
    }

    const ingredients = (r.ingredients||[]).map(ing => ({
      itemId: ing.item,
      amountPerCycle: ing.amount,
      ratePerMinute: valid ? ing.amount*60/dur : null,
    }));
    const products = (r.products||[]).map(p => ({
      itemId: p.item,
      amountPerCycle: p.amount,
      ratePerMinute: valid ? p.amount*60/dur : null,
    }));

    if (products.length===0)     noProducts.push(r.className);
    if (ingredients.length===0)  noIngredients.push(r.className);

    const normalized = {
      id:           r.className,
      className:    r.className,
      name:         r.name || prettifyClassName(r.className),
      unlockedBy:   r.unlockedBy || null,
      durationSeconds: valid ? dur : null,
      ingredients,
      products,
      producedInRaw,
      machineDefIds,
      recipeType:   "unknown",
      alternate:    r.alternate || false,
      stable:       r.stable !== false,
      experimental: r.experimental !== false,
      inCraftBench: r.inCraftBench || false,
      inWorkshop:   r.inWorkshop  || false,
      inBuildGun:   r.inBuildGun  || false,
      inCustomizer: r.inCustomizer|| false,
      manualCraftingMultiplier: r.manualCraftingMultiplier ?? 1,
      minPower: r.minPower ?? null,
      maxPower: r.maxPower ?? null,
      seasons:  r.seasons  || [],
    };
    normalized.recipeType = classifyRecipe(normalized);
    return normalized;
  });

  const recipeMap = Object.fromEntries(recipes.map(r=>[r.id,r]));

  // Build item registry from ingredients + products
  const itemSet = {};
  for (const r of recipes) {
    for (const x of [...r.ingredients, ...r.products]) {
      if (!itemSet[x.itemId]) {
        itemSet[x.itemId] = {
          id:        x.itemId,
          className: x.itemId,
          name: ITEM_NAME_OVERRIDES[x.itemId] || prettifyClassName(x.itemId),
        };
      }
    }
  }
  const items = Object.values(itemSet);
  const itemMap = itemSet;

  // recipesByMachine index
  const recipesByMachine = {};
  for (const r of recipes) {
    for (const mid of r.machineDefIds) {
      if (!recipesByMachine[mid]) recipesByMachine[mid] = [];
      recipesByMachine[mid].push(r);
    }
  }

  const diagnostics = {
    sourceCount:      sourceRecipes.length,
    normalizedCount:  recipes.length,
    productionCount:  recipes.filter(r=>r.recipeType==="production").length,
    alternateCount:   recipes.filter(r=>r.alternate).length,
    standardCount:    recipes.filter(r=>r.recipeType==="production"&&!r.alternate).length,
    generatorCount:   recipes.filter(r=>r.recipeType==="generator-consumption").length,
    manualCount:      recipes.filter(r=>r.recipeType==="manual").length,
    buildCount:       recipes.filter(r=>r.recipeType==="build").length,
    itemCount:        items.length,
    unknownProducedInClasses,
    invalidDurations,
    noProducts,
    noIngredients,
  };

  return { recipes, recipeMap, items, itemMap, recipesByMachine, unknownProducedInClasses, diagnostics };
}

// ─── ID GENERATORS ───────────────────────────────────────────────────────────
const _cnt = { z:0, b:0, c:0 };

export function seedIdCounters(zones, buildings, connections) {
  for (const z of zones)       { const n=parseInt(z.id?.replace(/\D/g,"")||"0"); if(n>_cnt.z) _cnt.z=n; }
  for (const b of buildings)   { const n=parseInt(b.id?.replace(/\D/g,"")||"0"); if(n>_cnt.b) _cnt.b=n; }
  for (const c of connections) { const n=parseInt(c.id?.replace(/\D/g,"")||"0"); if(n>_cnt.c) _cnt.c=n; }
}

export function nextZoneId()       { return "z"+(++_cnt.z); }
export function nextBuildingId()   { return "b"+(++_cnt.b); }
export function nextConnectionId() { return "c"+(++_cnt.c); }

// ─── LAYOUT NORMALIZATION ─────────────────────────────────────────────────────

export function normalizeBuilding(b) {
  return {
    id:         b.id,
    defId:      b.defId,
    x:          b.x  ?? 0,
    y:          b.y  ?? 0,
    floor:      b.floor ?? 0,
    rotation:   normalizeRotation(b.rotation),
    recipeId:   b.recipeId   ?? null,
    clockSpeed: b.clockSpeed ?? 100,
    enabled:    b.enabled !== false,
    label:      b.label     ?? null,
    zoneId:     b.zoneId    ?? null,
    moduleId:   b.moduleId  ?? null,
    role:       b.role      ?? null,
    itemId:     b.itemId    ?? null,
    powerShards:b.powerShards ?? 0,
    config:     b.config    ?? null,
  };
}

export function normalizeConnection(c) {
  return {
    id:            c.id,
    from:          c.from,
    to:            c.to,
    fromPort:      c.fromPort      ?? null,
    toPort:        c.toPort        ?? null,
    transportType: c.transportType ?? "belt",
    beltId:        c.beltId        ?? "mk1",
    itemId:        c.itemId        ?? null,
    rate:          c.rate          ?? null,
  };
}

export function normalizeLayout(data) {
  return {
    version:          2,
    activeFloor:      data.activeFloor      ?? 0,
    recipeDataSource: data.recipeDataSource ?? { fileName:"Recipes.json" },
    zones:       (data.zones       || []).map(z=>({...z})),
    buildings:   (data.buildings   || []).map(normalizeBuilding),
    connections: (data.connections || []).map(normalizeConnection),
  };
}

// ─── CALCULATIONS ────────────────────────────────────────────────────────────

export function getEffectiveRecipeRates(building, recipeMap) {
  if (!building?.recipeId || !recipeMap) return null;
  const recipe = recipeMap[building.recipeId];
  if (!recipe) return null;
  const cs     = (building.clockSpeed ?? 100) / 100;
  const active = building.enabled !== false;
  const mult   = active ? cs : 0;
  return {
    durationSecondsAt100:   recipe.durationSeconds,
    effectiveDurationSeconds: recipe.durationSeconds ? recipe.durationSeconds / cs : null,
    ingredients: recipe.ingredients.map(ing => ({
      itemId:               ing.itemId,
      amountPerCycle:       ing.amountPerCycle,
      baseRatePerMinute:    ing.ratePerMinute,
      effectiveRatePerMinute: ing.ratePerMinute !== null ? ing.ratePerMinute * mult : null,
    })),
    products: recipe.products.map(p => ({
      itemId:               p.itemId,
      amountPerCycle:       p.amountPerCycle,
      baseRatePerMinute:    p.ratePerMinute,
      effectiveRatePerMinute: p.ratePerMinute !== null ? p.ratePerMinute * mult : null,
    })),
  };
}

export function getEffectivePower(building) {
  const def = BUILDING_MAP[building.defId];
  if (!def || !building.enabled) return 0;
  const base = def.power || 0;
  if (base === 0) return 0;
  if (base > 0)   return base; // generators: static
  const cs = (building.clockSpeed ?? 100) / 100;
  return -(Math.abs(base) * Math.pow(cs, 1.321928));
}

// ─── COLLISION ───────────────────────────────────────────────────────────────

export function buildingsCollide(buildings, excludeId, floor, x, y, w, h) {
  return buildings.some(b => {
    if (b.id === excludeId)          return false;
    if ((b.floor??0) !== floor)      return false;
    const sz = getRotatedSize(b);
    return rectsOverlap({x,y,w,h},{x:b.x,y:b.y,w:sz.w,h:sz.h});
  });
}

// ─── CONNECTION VALIDATION ───────────────────────────────────────────────────

export function isConnectionOverCapacity(conn) {
  if (conn.rate===null||conn.rate===undefined) return false;
  if (conn.transportType!=="belt"&&conn.transportType!=="lift") return false;
  const belt = BELT_TIERS.find(b=>b.id===conn.beltId);
  return belt ? conn.rate > belt.speed : false;
}

export function getConnectionWarnings(conn, buildings, itemMap) {
  const warns = [];
  const src = buildings.find(b=>b.id===conn.from);
  const tgt = buildings.find(b=>b.id===conn.to);
  if (!src) warns.push("Missing source building");
  if (!tgt) warns.push("Missing target building");
  if (isConnectionOverCapacity(conn)) {
    const belt = BELT_TIERS.find(b=>b.id===conn.beltId);
    warns.push(`OVER CAPACITY: ${conn.rate}/min on ${belt?.name||conn.beltId} (max ${belt?.speed||"?"})`);
  }
  if (conn.itemId && itemMap && !itemMap[conn.itemId]) warns.push("Unknown item ID");
  if (src && tgt && (src.floor??0)!==(tgt.floor??0) && conn.transportType==="belt") {
    warns.push("Cross-floor: use 'lift' transport type");
  }
  return warns;
}

export function getBuildingWarnings(building, recipeMap) {
  const warns = [];
  const def = BUILDING_MAP[building.defId];
  if (!def) { warns.push("Unknown building type"); return warns; }
  const isProd = def.cat === "Production";
  if (isProd && !building.recipeId) warns.push("No recipe assigned");
  if (building.recipeId && recipeMap) {
    const recipe = recipeMap[building.recipeId];
    if (!recipe) warns.push("Unknown recipe ID: "+building.recipeId);
    else if (!recipe.machineDefIds.includes(building.defId))
      warns.push("Recipe cannot run in this machine");
  }
  const cs = building.clockSpeed??100;
  if (cs<1||cs>250) warns.push("Invalid clock speed (1–250%)");
  return warns;
}

// ─── SAVE / LOAD / MERGE ─────────────────────────────────────────────────────

export function exportLayout(zones, buildings, connections, activeFloor) {
  const data = {
    version:2, activeFloor,
    recipeDataSource:{ fileName:"Recipes.json" },
    zones, buildings, connections,
  };
  const url = URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));
  const a   = document.createElement("a");
  a.href = url; a.download = "factory-layout.json"; a.click();
  URL.revokeObjectURL(url);
}

export function importLayoutFile(file, onLoad) {
  const reader = new FileReader();
  reader.onload = e => {
    try {
      const data = JSON.parse(e.target.result);
      if (!data.version) throw new Error("Not a valid layout file");
      onLoad(normalizeLayout(data));
    } catch(err) { alert("Failed to load layout: "+err.message); }
  };
  reader.readAsText(file);
}

export function mergeLayouts(existing, imported) {
  const { zones:ez, buildings:eb, connections:ec } = existing;
  const { zones:iz=[], buildings:ib=[], connections:ic=[] } = imported;

  seedIdCounters(ez,eb,ec);
  seedIdCounters(iz,ib,ic);

  const existingZIds = new Set(ez.map(z=>z.id));
  const existingBIds = new Set(eb.map(b=>b.id));
  const existingCIds = new Set(ec.map(c=>c.id));

  const zIdMap={}, bIdMap={};
  const newZones     = iz.map(z => { const nid=existingZIds.has(z.id)?nextZoneId():z.id; zIdMap[z.id]=nid; return {...z,id:nid}; });
  const newBuildings = ib.map(b => {
    const nid = existingBIds.has(b.id) ? nextBuildingId() : b.id;
    bIdMap[b.id] = nid;
    const nb = normalizeBuilding({...b, id:nid});
    if (nb.zoneId && zIdMap[nb.zoneId]) nb.zoneId = zIdMap[nb.zoneId];
    if (nb.config?.stationId && bIdMap[nb.config.stationId]) nb.config={...nb.config,stationId:bIdMap[nb.config.stationId]};
    return nb;
  });
  const newConns = ic.map(c => {
    const nid = existingCIds.has(c.id) ? nextConnectionId() : c.id;
    return normalizeConnection({...c, id:nid, from:bIdMap[c.from]||c.from, to:bIdMap[c.to]||c.to});
  });

  return {
    zones:       [...ez, ...newZones],
    buildings:   [...eb, ...newBuildings],
    connections: [...ec, ...newConns],
  };
}

// ─── PRODUCTION SUMMARY ──────────────────────────────────────────────────────
// Returns { itemId -> { produced, consumed } } for the given subset of buildings
export function buildProductionSummary(buildings, recipeMap) {
  const map = {};
  for (const b of buildings) {
    const rates = getEffectiveRecipeRates(b, recipeMap);
    if (!rates) continue;
    for (const p of rates.products) {
      if (!map[p.itemId]) map[p.itemId]={ produced:0, consumed:0 };
      map[p.itemId].produced += p.effectiveRatePerMinute||0;
    }
    for (const ing of rates.ingredients) {
      if (!map[ing.itemId]) map[ing.itemId]={ produced:0, consumed:0 };
      map[ing.itemId].consumed += ing.effectiveRatePerMinute||0;
    }
  }
  return map;
}

// ─── EXPORT NORMALIZED RECIPES (diagnostics) ─────────────────────────────────
export function downloadNormalizedRecipes(recipeData) {
  if (!recipeData) return;
  const url = URL.createObjectURL(new Blob([JSON.stringify(recipeData.recipes,null,2)],{type:"application/json"}));
  const a   = document.createElement("a");
  a.href = url; a.download = "normalized-recipes.json"; a.click();
  URL.revokeObjectURL(url);
}
