// Rebuild from the library snapshot. Preserve completed measurement logs separately.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output=path.join(root,'outputs/stud-library/标准积木尺寸.xlsx');
const work=path.join(root,'.cache/xlsx');
await fs.mkdir(work,{recursive:true});
await fs.mkdir(path.dirname(output),{recursive:true});
const require=createRequire(path.join(work,'entry.mjs'));
const {Workbook,SpreadsheetFile}=await import(require.resolve('@oai/artifact-tool'));
const read=async file=>fs.readFile(path.join(root,'data',file),'utf8');
const records=JSON.parse(await read('standard.json'));
const params=JSON.parse(await read('dimensions.json'));
const manifest=JSON.parse(await read('manifest.json'));
const all=new Map((await read('ldraw.jsonl')).trim().split('\n').map(line=>{const row=JSON.parse(line);return [row.id,row]}));
const ids=new Set(records.map(p=>p.id));
assert.equal(ids.size,records.length);
const families={Brick:'砖',Plate:'薄板',Tile:'光面板',Baseplate:'底板'};
// Keep both independently documented examples visible at the top.
records.sort((a,b)=>Number(!params.reference_parts[a.id])-Number(!params.reference_parts[b.id]));
const wb=Workbook.create();
const [catalog,measures,rules]=['尺寸库','实测记录','尺寸依据'].map(n=>wb.worksheets.add(n));
const navy='#163550',accent='#27568E',ochre='#894717',muted='#465E77';
const font=(color=navy,bold=false,size=10,italic=false)=>({name:'Arial',color,bold,size,italic});
const col=i=>String.fromCharCode(i+65);
const rg=(s,a)=>s.getRange(a);
const write=(s,a,v)=>{rg(s,a).values=[[v]]};
const formula=(s,a,f)=>{rg(s,a).formulas=[[f]]};
function setup(s,widths,end,title,note,tab){
  s.showGridLines=false;
  s.tabColor=tab;
  const last=col(widths.length-1);
  const range=rg(s,'A1:'+last+end);
  range.format.font=font();
  range.format.verticalAlignment='center';
  range.format.rowHeightPx=26;
  widths.forEach((w,i)=>{rg(s,col(i)+'1').format.columnWidthPx=w});
  rg(s,'A1').format.rowHeightPx=12;
  rg(s,'B2').format.rowHeightPx=35;
  const titleRange=rg(s,'B2:'+last+'2');
  titleRange.format.font=font(navy,true,15);
  titleRange.format.borders={bottom:{color:'#6E8EB2',style:'thin'}};
  write(s,'B2',title);
  rg(s,'B3').format.rowHeightPx=30;
  rg(s,'B3').format.font=font(muted,false,10,true);
  write(s,'B3',note);
}
function head(s,addr,fill=navy){
  const r=rg(s,addr);
  r.format.fill=fill;
  r.format.font=font('#FFFFFF',true);
  r.format.horizontalAlignment='center';
  r.format.rowHeightPx=32;
  r.format.borders={insideVertical:{style:'thin',color:'#FFFFFF'}};
}
function table(s,headers,stop,name){
  const last=col(headers.length);
  rg(s,'B5:'+last+'5').values=[headers];
  const t=s.tables.add('B5:'+last+stop,true,name);
  t.style='TableStyleLight1';
  t.showFilterButton=true;
  rg(s,'B6:'+last+stop).format.font=font();
  rg(s,'B6:'+last+stop).format.fill='#FFFFFF';
  for(let n=7;n<=stop;n+=2)rg(s,'B'+n+':'+last+n).format.fill='#F0F5FA';
  head(s,'B5:'+last+'5');
  s.freezePanes.freezeRows(5);
  s.freezePanes.freezeColumns(3);
}
const last=5+records.length,stop=205;
const p=params,src=p.sources;
setup(catalog,[15,98,90,86,86,90,106,106,107,108,109,99,105,100,490,275,200,443],last,
      '标准矩形积木尺寸（mm）','宽为短边，长为长边。本体高不含凸点，总高包含凸点。底板只列数字模型尺寸。',navy);
write(catalog,'B4','可见款数');
formula(catalog,'C4','=SUBTOTAL(103,B6:B'+last+')');
write(catalog,'E4','参考尺寸用于估算。实物读数请分批填入「实测记录」。');
rg(catalog,'B4:C4').format.font=font(accent,true);
rg(catalog,'E4').format.font=font(ochre);
write(catalog,'L4','LDraw 模型包围盒（mm）');
rg(catalog,'L4').format.font=font(muted,true);
write(catalog,'O4','相同外廓可能对应不同模具，采购前请核对原名与版本。');
rg(catalog,'O4').format.font=font(muted);
const grid=records.map(d=>{
  const m=all.get(d.id);
  return [d.id,families[d.family],d.w,d.l,d.plates,null,null,null,null,d.source,...d.cad,d.name,m.author,m.license,'https://library.ldraw.org/library/official/parts/'+d.id+'.dat'];
});
rg(catalog,'B6:R'+last).values=grid;
table(catalog,['LDraw 号','类别','宽（格）','长（格）','高（板）','参考宽','参考长','本体高','总高','尺寸依据','CAD X','CAD Y 高','CAD Z','LDraw 原名','模型作者','许可','模型来源'],last,'RectangularParts');
head(catalog,'G5:K5',accent);head(catalog,'L5:R5','#526781');
rg(catalog,'B6:B'+last).setNumberFormat('@');
rg(catalog,'B6:C'+last).format.horizontalAlignment='left';
rg(catalog,'B6:B'+last).format.font=font(navy,true);
rg(catalog,'D6:J'+last).format.horizontalAlignment='right';
rg(catalog,'K6:K'+last).format.horizontalAlignment='center';
rg(catalog,'G6:J'+last).setNumberFormat('0.0');
rg(catalog,'L6:N'+last).setNumberFormat('0.0');
rg(catalog,'G6:J'+last).format.font=font(accent,true);
rg(catalog,'L6:R'+last).format.font=font(muted);
for(let i=0;i<records.length;i++){
  const row=i+6,reference=records[i].source;
  if(reference==='图纸参考'){
    rg(catalog,'B'+row+':K'+row).format.fill='#E0F2ED';
    rg(catalog,'K'+row).format.font=font('#13584E',true);
  }
  if(reference==='仅 CAD'){
    rg(catalog,'K'+row).format.font=font(ochre,true);
    rg(catalog,'F'+row+':K'+row).format.fill='#F9F2E7';
  }
}
setup(rules,[15,177,99,109,518,20,763],28,'尺寸依据与换算',
      '适用于直立的规则矩形件。公差、材料收缩和夹具偏置需要另行测定。','#527EA7');
write(rules,'B4','资料核对日期');
write(rules,'C4',new Date(p.checked_on+'T00:00:00Z'));
rg(rules,'C4').setNumberFormat('yyyy-mm-dd');
write(rules,'E4','采用 LDraw '+manifest.release+' 版，数字模型的 Y 轴负方向朝上。');
const settings=[
 ['相邻凸点中心距',p.pitch_mm,'mm','横向、纵向的占格步长均取此值。',src.lego_pitch],
 ['外廓扣减量',p.clearance_mm,'mm','宽、长方向各扣一次，左右两边合计为表中数值。',src.bartneck_notes],
 ['一板本体高',p.plate_height_mm,'mm','叠放按本体高度累加。一块常规砖高三板。',src.bartneck_plate],
 ['顶部凸点高',p.stud_height_mm,'mm','带凸点件的总高加一次凸点高，光面板不加。',src.bartneck_brick],
 ['凸点直径',p.stud_diameter_mm,'mm','常用圆形凸点的名义尺寸。',src.lego_size],
 ['标准砖本体高',null,'mm','用三板高度复算，与常规砖图纸核对。',src.bartneck_brick],
 ['首个凸点距边缘',null,'mm','从估算外缘到首个凸点中心。',src.bartneck_plate],
 ['模型长度换算',p.ldraw.mm_per_ldu_approx,'mm/LDU','模型包围盒按各轴最大坐标减最小坐标，乘此近似换算值。',src.ldraw_spec],
 ['模型凸点高',p.ldraw.stud_height_ldu,'LDU','LDraw 采用简化几何。模型高度和参考外廓可能有差异。',src.ldraw_spec],
 ['模型凸点换算高',null,'mm','仅限 CAD，不能直接作为批次实测。',src.ldraw_spec]
];
rg(rules,'B5:E5').values=[['尺寸参数','取值','单位','计算说明']];
head(rules,'B5:E5');
write(rules,'G5','依据与原始资料');head(rules,'G5',accent);
rg(rules,'B6:E15').values=settings.map(x=>x.slice(0,4));
rg(rules,'G6:G15').values=settings.map(x=>[x[4]]);
formula(rules,'C11','=C8*3');formula(rules,'C12','=(C6-C7)/2');formula(rules,'C15','=C13*C14');
rg(rules,'C6:C15').setNumberFormat('0.0');rg(rules,'C14').setNumberFormat('0');
rg(rules,'C6:C15').format.font=font(accent,true);
const notes=[
 ['图纸参考','3001 的 2×4 砖和 3020 的 2×4 薄板有独立工程图，编号可查 LEGO 零件表。',src.lego_list],
 ['公式估算','宽、长均为格数乘中心距再减外廓扣减量。高砖及厚板按实际板数计算。',src.bartneck_notes],
 ['光面板','本体高与总高相同。示例为 3068b 的模型。',src.ldraw_3068b],
 ['仅 CAD','底板的实物长宽高尚未确定。示例为 3811 的模型。',src.ldraw_3811],
 ['不同参考取值','Brick Owl 采用 1.7 mm 凸点高度，常规砖含凸点高 11.3 mm。',src.brick_owl],
 ['实物样本差异','Brighton 博物馆曾测得两格约 15.9 mm、四格约 31.9 mm，未按批次分组。',src.brighton],
 ['原始模型库','摘录零件名及作者，按模型表面顶点计算包围盒，未改动原模型。',manifest.source],
 ['模型许可 2.0','署名及适用版本见「尺寸库」右侧，具体修订历史见模型原文件。','https://creativecommons.org/licenses/by/2.0/'],
 ['模型许可 4.0','同一模型可能包含按不同许可发布的修订。','https://creativecommons.org/licenses/by/4.0/']
];
write(rules,'B17','外廓与来源');head(rules,'B17:E17');
rg(rules,'B17:E17').format.borders={preset:'none'};
write(rules,'G17','原始资料与许可');head(rules,'G17',accent);
for(const [i,[label,txt,url]] of notes.entries()){
  const n=i+18;
  write(rules,'B'+n,label);write(rules,'C'+n,txt);write(rules,'G'+n,url);
}
for(let i=6;i<=26;i++){
  if(i===16||i===17)continue;
  if(i%2===0)for(const ref of ['B'+i+':E'+i,'G'+i])rg(rules,ref).format.fill='#F0F5FA';
  rg(rules,'G'+i).format.font=font(accent);
  rg(rules,'B'+i).format.font=font(navy,true);
  rg(rules,'B'+i).format.rowHeightPx=28;
}
const dimFormulas=records.map((item,i)=>{
  const n=i+6;
  if(item.family==='Baseplate')return [null,null,null,null];
  const param=c=>"'尺寸依据'!$C$"+c;
  return ['D'+n+'*'+param(6)+'-'+param(7),'E'+n+'*'+param(6)+'-'+param(7),
          'F'+n+'*'+param(8),'I'+n+'+IF(C'+n+'="光面板",0,'+param(9)+')'].map(expression=>'=ROUND('+expression+',3)');
});
rg(catalog,'G6:J'+last).formulas=dimFormulas;
setup(measures,[15,98,122,116,113,106,101,102,107,100,105,114,124,151,199,114,113],stop,
  '实物测量记录','浅黄色区域每行填一次测量。重复测量沿用样品号。尺寸单位为 mm，重量单位为 g。','#BA7027');
write(measures,'B4','记录短边为宽、长边为长。总高差为实测减参考，留空表示缺少可比值。');
rg(measures,'B4').format.font=font(muted);
const msHeaders=['LDraw 号','样品号','批次','带色件号','实测宽','实测长','本体高','总高','凸点直径','重量（g）','测量日期','仪器','测量位置','备注','参考总高','总高差'];
table(measures,msHeaders,stop,'SampleReadings');
head(measures,'B5:O5','#86521E');head(measures,'P5:Q5',accent);
rg(measures,'B6:O'+stop).format.fill='#FFF5D9';
rg(measures,'B6:O'+stop).format.borders={insideHorizontal:{style:'thin',color:'#E8DFC7'}};
rg(measures,'B6:E'+stop).setNumberFormat('@');
rg(measures,'F6:J'+stop).setNumberFormat('0.00');
rg(measures,'K6:K'+stop).setNumberFormat('0.000');
rg(measures,'L6:L'+stop).setNumberFormat('yyyy-mm-dd');
rg(measures,'P6:P'+stop).setNumberFormat('0.0');
rg(measures,'Q6:Q'+stop).setNumberFormat('+0.00;-0.00;0.00');
rg(measures,'P6:Q'+stop).format.horizontalAlignment='right';
measures.dataValidations.add({range:'F6:K'+stop,rule:{type:'decimal',operator:'greaterThan',formula1:0}});
const lookup="'尺寸库'!$B$6:$J$"+last;
rg(measures,'P6:Q'+stop).formulas=Array.from({length:stop-5},(_,i)=>{
  const n=i+6,find='VLOOKUP(B'+n+'&"",'+lookup+',';
  return ['=IF(B'+n+'="","",IF(ISNA('+find+'2,FALSE)),"编号未收录",IF('+find+'2,FALSE)="底板","仅 CAD",'+find+'9,FALSE))))',
          '=IF(AND(ISNUMBER(P'+n+'),ISNUMBER(I'+n+')),ROUND(I'+n+'-P'+n+',4),"")'];
});
rg(measures,'P6:P'+stop).conditionalFormats.add('containsText',{text:'编号未收录',format:{fill:'#FBE2D4',font:{bold:true,color:'#A13012'}}});
rg(measures,'F6:K'+stop).conditionalFormats.addCustom('AND(F6<>"",OR(NOT(ISNUMBER(F6)),F6<=0))',{fill:'#FDE4DA',font:{color:'#9B2F13',bold:true}});
rg(measures,'B6:B'+stop).conditionalFormats.addCustom('AND(B6="",COUNTA(C6:O6)>0)',{fill:'#F6CEBC'});
// Run a disposable test before exporting the blank template.
for(const [n,id,measured] of [[6,'3001',11.54],[7,'3020',4.9],[8,'3811',3.2],[9,'abc',1],[10,'3068b',3.2]]){
  write(measures,'B'+n,id);write(measures,'I'+n,measured);
}
wb.recalculate();
const checks=rg(measures,'P6:Q10').values;
console.log('Measurement tests',checks);
assert.deepEqual(checks,[[11.4,.14],[5,-.1],['仅 CAD',''],['编号未收录',''],[3.2,0]]);
for(const a of ['B6:B10','I6:I10'])rg(measures,a).clear({applyTo:'contents'});
wb.recalculate();
assert.equal(rg(catalog,'C4').values[0][0],records.length);
for(const [i,d] of records.entries()){
  const actual=rg(catalog,'G'+(i+6)+':J'+(i+6)).values[0];
  [d.width,d.length,d.body,d.total].forEach((v,j)=>assert(v===null?actual[j]==null:Math.abs(actual[j]-v)<1e-7,'Dimension mismatch for '+d.id));
}
assert(rg(measures,'B6:Q'+stop).values.every(r=>r.every(x=>x==null||x==='')));
const inspect=await wb.inspect({kind:'table',range:'尺寸库!B5:N7',include:'values,formulas',tableMaxRows:3,tableMaxCols:13,maxChars:1200});
console.log(inspect.ndjson);
const errs=await wb.inspect({kind:'match',searchTerm:'#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A|#NUM!|#NULL!|#SPILL!|#CALC!',options:{useRegex:true,maxResults:40},summary:'Formula checks'});
console.log(errs.ndjson);
if(/#(REF!|DIV\/0!|VALUE!|NAME\?|N\/A|NUM!|NULL!|SPILL!|CALC!)/.test(errs.ndjson))throw new Error('Spreadsheet contains formula errors');
for(const [sheetName,range,base] of [['尺寸库','A1:N13','catalog'],['尺寸库','O55:R60','credits'],['实测记录','A1:Q9','samples'],['尺寸依据','A1:G26','rules']]){
  const png=await wb.render({sheetName,range,scale:1,format:'png'});
  await fs.writeFile(path.join(work,base+'.png'),new Uint8Array(await png.arrayBuffer()));
}
const saved=await SpreadsheetFile.exportXlsx(wb);
const temp=path.join(work,'standard.xlsx');
await saved.save(temp);
await fs.rename(temp,output);
console.log(output);
