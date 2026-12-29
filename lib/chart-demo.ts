export const FRAMES = ["1m","5m","15m","1h"] as const;
export type Frame = typeof FRAMES[number];
export type Point = { index: number; price: number };
export type Kind = "support" | "resistance" | "trend" | "buy" | "sell";
export type Annotation = { id: string; kind: Kind; frame: Frame; a: Point; b?: Point };
export type ChartState = {
 team_id: string; is_live: boolean; timeframe: Frame; visible_count: number; bar_index: number;
 bar_offset: number; annotations: Annotation[]; revision: number; updated_at: string;
};
export type ChartPatch = Partial<Pick<ChartState,"is_live"|"timeframe"|"visible_count"|"bar_index"|"bar_offset"|"annotations">>;
export const ROOM_COLUMNS = "team_id,is_live,timeframe,visible_count,bar_index,bar_offset,annotations,revision,updated_at";
export const demoInitial: ChartState = {
 team_id: "preview", is_live:false,timeframe:"5m",visible_count:60,bar_index:135,bar_offset:0,annotations:[],revision:0,updated_at:""
};
export function validAnnotations(value:unknown): Annotation[] {
 if (!Array.isArray(value)) return [];
 const validPoint = (p: unknown): p is Point => {
   if (!p || typeof p !== "object") return false;
   const v=p as Point;
   return Number.isInteger(v.index)&&v.index>=0&&v.index<240&&Number.isFinite(v.price)&&v.price>0&&v.price<100000;
 };
 return value.filter((a): a is Annotation => !!a&&typeof a==="object"&&typeof a.id==="string"&&
   ["support","resistance","trend","buy","sell"].includes(a.kind)&&FRAMES.includes(a.frame)&&validPoint(a.a)&&
   (a.kind!=="trend"||validPoint(a.b))).slice(0,40);
}
export function normalizeRoom(row:ChartState):ChartState {
 return {...row, revision:Number(row.revision), annotations:validAnnotations(row.annotations)};
}
export type Candle={open:number;high:number;low:number;close:number};
const candles:Record<Frame,Candle[]> = Object.fromEntries(FRAMES.map((frame,f)=>{
 let seed=(978631+f*82711)>>>0;
 const random=()=>{ seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296; };
 let last=100+f*8;
 const values:Candle[]=[];
 for(let i=0;i<240;i++){
   const open=last; const drift=Math.sin(i/15)*.33+Math.sin(i/43)*.2;
   const close=Math.max(15,open+(random()-.485)*3.4+drift);
   const high=Math.max(open,close)+.25+random()*1.9, low=Math.min(open,close)-.25-random()*1.9;
   values.push({open,high,low,close}); last=close;
 }
 return [frame,values];
})) as Record<Frame,Candle[]>;
export function demoCandles(frame:Frame):Candle[]{return candles[frame];}
